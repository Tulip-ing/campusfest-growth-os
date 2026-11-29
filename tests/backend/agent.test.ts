import { test } from "node:test"; import assert from "node:assert/strict";
import { runAgent } from "../../supabase/functions/copilot/core/agent.ts";
import { resolveProposal } from "../../supabase/functions/copilot/core/confirm.ts";
import { callGemini, GeminiError } from "../../supabase/functions/copilot/core/gemini.ts";
import { TOOLS } from "../../supabase/functions/copilot/core/tools.ts";
import { makeFakeDb, ctxOf, scriptedModel, fc, say } from "./helpers.ts";

const run = (db: any, mode: any, script: any[], userText: string, history: any[] = []) => {
  const m = scriptedModel(script); return runAgent({ history, userText, ctx: ctxOf(db, mode), callModel: m.callModel }).then(r => ({ r, seen: m.seen }));
};

test("read flow: tool result is returned to the model and the model turn (with thought signature) round-trips unchanged", async () => {
  const { db } = makeFakeDb();
  const { r, seen } = await run(db, "historical", [fc("get_funnel_by_campaign", { as_of: "2025-04-20" }, "SIG-ABC"), say("Paid Social is the most expensive at INR 273.53 per attendee. Evidence: get_funnel_by_campaign.")], "Which campaign is most expensive per attendee?");
  assert.match(r.text, /273\.53/); assert.deepEqual(r.trace.map(t => t.tool), ["get_funnel_by_campaign"]); assert.equal(r.steps, 2);
  const second = seen[1].contents;
  const modelTurn = second.find((c: any) => c.role === "model");
  assert.equal(modelTurn.parts[0].thoughtSignature, "SIG-ABC");
  const respTurn = second[second.length - 1];
  assert.equal(respTurn.role, "user"); const fr = respTurn.parts[0].functionResponse; assert.equal(fr.name, "get_funnel_by_campaign");
  assert.equal(fr.response.result.rows.length, 7); assert.equal(fr.response.result.totals_campaign_attributed.attended, 1925);
  assert.match(fr.response.result.data_class, /SOURCE/);
});
test("parallel calls: all responses in one turn, same order", async () => {
  const { db } = makeFakeDb();
  const two = { candidates: [{ content: { role: "model", parts: [{ functionCall: { name: "get_historical_summary", args: {} }, thoughtSignature: "S1" }, { functionCall: { name: "get_targets", args: {} } }] } }] };
  const { seen } = await run(db, "historical", [two, say("done")], "Summary and targets?");
  const last = seen[1].contents[seen[1].contents.length - 1].parts.map((p: any) => p.functionResponse.name);
  assert.deepEqual(last, ["get_historical_summary", "get_targets"]);
});
test("a write tool is not available in historical mode", async () => {
  const { db, tables } = makeFakeDb();
  const { r } = await run(db, "historical", [fc("propose_task", { task_name: "x", rationale: "y" }), say("I cannot create tasks in historical mode.")], "Create a task");
  assert.equal(r.trace[0].ok, false); assert.equal(tables.copilot_proposals.length, 0); assert.equal(r.proposals.length, 0);
});
test("limits hint is attached for an unanswerable question", async () => {
  const { db } = makeFakeDb();
  const { seen } = await run(db, "historical", [say("The data cannot answer occupancy.")], "What was the peak concurrent occupancy on day 1?");
  const parts = seen[0].contents[0].parts; assert.ok(parts.some((p: any) => /SYSTEM NOTE/.test(p.text) && /exit events/.test(p.text)));
});
test("follow-up uses prior turns as context", async () => {
  const { db } = makeFakeDb();
  const { seen } = await run(db, "historical", [say("ok")], "And for day 2?", [{ role: "user", text: "Attendance on day 1?" }, { role: "model", text: "1,430 distinct attendees." }]);
  assert.equal(seen[0].contents.length, 3); assert.equal(seen[0].contents[1].role, "model");
});
test("as_of is validated and clamped (no future or pre-data dates)", async () => {
  const { db, calls } = makeFakeDb();
  const rpcArgs: any[] = []; const orig = db.rpc.bind(db); db.rpc = async (fn, a) => { rpcArgs.push(a); return orig(fn, a); };
  const { r } = await run(db, "historical", [fc("get_historical_summary", { as_of: "2024-12-01" }), fc("get_historical_summary", { as_of: "2026-06-01" }), say("x")], "x");
  assert.equal(r.trace[0].ok, false); assert.match(r.trace[0].error!, /before the data begins/); assert.equal(r.trace[1].ok, true); // a future date is clamped to the end of the data
});
test("changed data: experiment evaluation moves from awaiting_data to scale after an observation is entered", async () => {
  const { db, tables } = makeFakeDb();
  const before = await TOOLS.find(t => t.name === "evaluate_experiment")!.run({ experiment_id: "exp_group" }, ctxOf(db, "planning")) as any;
  assert.equal(before.evaluation.status, "awaiting_data");
  tables.plan_experiment_observations.push({ experiment_id: "exp_group", observed_at: "2026-03-01", eligible_test_sample: 260, eligible_control_sample: 255, relative_lift_pct: 17, cost_per_incremental_unit_inr: 35, data_class: "simulated_demo" });
  const after = await TOOLS.find(t => t.name === "evaluate_experiment")!.run({ experiment_id: "exp_group" }, ctxOf(db, "planning")) as any;
  assert.equal(after.evaluation.status, "scale"); assert.equal(after.evaluation.data_class, "simulated_demo");
  const list = await TOOLS.find(t => t.name === "list_experiments")!.run({}, ctxOf(db, "planning")) as any;
  assert.equal(list.experiments.filter((e: any) => e.evaluation.status === "awaiting_data").length, 4);
});
test("what-if tool (historical) reproduces the independent numbers", async () => {
  const { db } = makeFakeDb();
  const res = await TOOLS.find(t => t.name === "what_if_budget_shift")!.run({ environment: "historical", from_campaign_id: "C02", to_campaign_id: "C04", amount_inr: 30000 }, ctxOf(db, "historical")) as any;
  assert.equal(res.total_after, 1998.9); assert.equal(res.delta, 73.9); assert.match(res.assumption, /ASSUMPTIONS/);
  const p = await TOOLS.find(t => t.name === "what_if_budget_shift")!.run({ environment: "planning", from_campaign_id: "cmp_group", to_campaign_id: "cmp_showdown", amount_inr: 20000 }, ctxOf(db, "planning")) as any;
  assert.equal(p.net_lift_change, -30.9);
  await assert.rejects(TOOLS.find(t => t.name === "what_if_budget_shift")!.run({ environment: "planning", from_campaign_id: "cmp_group", to_campaign_id: "cmp_showdown", amount_inr: 999999 }, ctxOf(db, "planning")), /not exceed/);
});

// ---------- confirm-before-write ----------
const proposeTask = { task_name: "Pilot group-pass offer vs solo price", owner: "Growth lead", campaign_id: "cmp_group", due_week: 2, rationale: "plan vs history shows gate inconsistency" };
test("propose_task creates ONLY a pending proposal; nothing is written until confirmed", async () => {
  const { db, tables } = makeFakeDb();
  const { r } = await run(db, "planning", [fc("propose_task", proposeTask), say("I have proposed the task; it will not exist until you confirm.")], "Create a task for the group pass test");
  assert.equal(r.proposals.length, 1); assert.equal(tables.copilot_proposals[0].status, "pending");
  assert.equal(tables.plan_tasks.length, 0); assert.equal(tables.plan_decisions.length, 0);
  const id = r.proposals[0].proposal_id;
  const ok = await resolveProposal(db, { proposalId: id, userId: "user-1", approve: true });
  assert.equal(ok.ok, true); assert.equal(tables.plan_tasks.length, 1); assert.equal(tables.plan_tasks[0].data_class, "copilot_approved");
  assert.equal(tables.plan_decisions[0].human_approval, "approved"); assert.equal(tables.plan_decisions[0].approved_by, "user-1");
  assert.equal(tables.plan_tasks[0].source_decision_id, tables.plan_decisions[0].decision_id); assert.equal(tables.plan_decisions[0].task_id, tables.plan_tasks[0].task_id);
  assert.equal(tables.copilot_proposals[0].status, "approved");
  const again = await resolveProposal(db, { proposalId: id, userId: "user-1", approve: true });
  assert.equal(again.ok, false); assert.equal(tables.plan_tasks.length, 1, "a second confirm must not create a second task");
});
test("another user cannot confirm; rejection changes nothing; stale proposals expire", async () => {
  const { db, tables } = makeFakeDb();
  const { r } = await run(db, "planning", [fc("propose_task", proposeTask), say("proposed")], "make a task");
  const id = r.proposals[0].proposal_id;
  assert.equal((await resolveProposal(db, { proposalId: id, userId: "someone-else", approve: true })).ok, false); assert.equal(tables.plan_tasks.length, 0);
  const rej = await resolveProposal(db, { proposalId: id, userId: "user-1", approve: false }); assert.equal(rej.status, "rejected"); assert.equal(tables.plan_tasks.length, 0);
  const { r: r2 } = await run(db, "planning", [fc("propose_task", proposeTask), say("proposed")], "again");
  tables.copilot_proposals.find((p: any) => p.proposal_id === r2.proposals[0].proposal_id).created_at = new Date(Date.now() - 25 * 3600e3).toISOString();
  assert.equal((await resolveProposal(db, { proposalId: r2.proposals[0].proposal_id, userId: "user-1", approve: true })).status, "expired"); assert.equal(tables.plan_tasks.length, 0);
});
test("invalid proposal arguments are rejected before anything is stored", async () => {
  const { db, tables } = makeFakeDb();
  const { r } = await run(db, "planning", [fc("propose_task", { ...proposeTask, due_week: 40 }), fc("propose_task", { ...proposeTask, campaign_id: "cmp_nope" }), fc("propose_campaign_update", { campaign_id: "cmp_group", field: "concept", value: "x", rationale: "y" }), say("could not")], "bad");
  assert.deepEqual(r.trace.map(t => t.ok), [false, false, false]); assert.equal(tables.copilot_proposals.length, 0);
});
test("budget guard: campaign budgets may not exceed the INR 3L marketing budget", async () => {
  const { db, tables } = makeFakeDb();
  const { r } = await run(db, "planning", [fc("propose_campaign_update", { campaign_id: "cmp_group", field: "budget_inr", value: "135000", rationale: "double down" }), say("proposed")], "raise group pass budget");
  const res = await resolveProposal(db, { proposalId: r.proposals[0].proposal_id, userId: "user-1", approve: true });
  assert.equal(res.ok, false); assert.match(res.message, /above the INR 300000/);
  assert.equal(tables.plan_campaigns.find((c: any) => c.campaign_id === "cmp_group").budget_inr, 85000);
  assert.equal(tables.copilot_proposals[0].status, "pending", "guard failure leaves the proposal pending, not approved");
  const { r: ok } = await run(db, "planning", [fc("propose_campaign_update", { campaign_id: "cmp_group", field: "budget_inr", value: "125000", rationale: "uses the reserve" }), say("p")], "x");
  const good = await resolveProposal(db, { proposalId: ok.proposals[0].proposal_id, userId: "user-1", approve: true });
  assert.equal(good.ok, true); assert.equal(tables.plan_campaigns.find((c: any) => c.campaign_id === "cmp_group").budget_inr, 125000);
});

// ---------- Gemini client ----------
const resp = (status: number, body: any) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
test("gemini client: falls back on 429, reports rate limit when both fail, never retries a 400", async () => {
  const urls: string[] = [];
  const mk = (statuses: number[]) => { let i = 0; return async (url: string) => { urls.push(url); return resp(statuses[i++], { candidates: [] }); }; };
  const a = await callGemini({ apiKey: "k", model: "m1", fallbackModel: "m2", body: { contents: [] }, fetchFn: mk([429, 200]) as any });
  assert.equal(a.modelUsed, "m2"); assert.ok(urls[0].includes("/m1:") && urls[1].includes("/m2:"));
  await assert.rejects(callGemini({ apiKey: "k", model: "m1", fallbackModel: "m2", body: { contents: [] }, fetchFn: mk([429, 429]) as any }), (e: any) => e instanceof GeminiError && e.kind === "rate_limit");
  const n = urls.length;
  await assert.rejects(callGemini({ apiKey: "k", model: "m1", fallbackModel: "m2", body: { contents: [] }, fetchFn: mk([400, 200]) as any }), (e: any) => e.kind === "bad_request");
  assert.equal(urls.length, n + 1, "no fallback attempt on 400");
  await assert.rejects(callGemini({ apiKey: "", model: "m1", body: { contents: [] } }), (e: any) => e.kind === "config");
  await assert.rejects(callGemini({ apiKey: "k", model: "", body: { contents: [] } }), /GEMINI_MODEL/);
});
test("agent stops at the step limit instead of looping forever", async () => {
  const { db } = makeFakeDb();
  const { r } = await run(db, "historical", Array.from({ length: 10 }, () => fc("get_targets", {})), "loop");
  assert.equal(r.steps, 6); assert.match(r.text, /step limit/);
});

test("Gemini retries a failed network connection and normalizes model resource IDs", async () => {
  const urls: string[] = [];
  const result = await callGemini({
    apiKey: "private-test-value", model: " models/primary ", fallbackModel: "models/backup",
    body: { contents: [] },
    fetchFn: async (url, request) => {
      urls.push(url);
      assert.ok(request.signal);
      if (urls.length === 1) throw new TypeError("network timeout");
      return { ok: true, status: 200, json: async () => ({}), text: async () => "" };
    },
  });
  assert.equal(result.modelUsed, "backup");
  assert.match(urls[0]!, /\/models\/primary:generateContent$/);
});

test("Gemini configuration failures do not expose provider response details", async () => {
  await assert.rejects(callGemini({
    apiKey: "private-test-value", model: "primary", body: { contents: [] },
    fetchFn: async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => "private provider detail" }),
  }), (error: unknown) => error instanceof GeminiError && error.kind === "config" && !error.message.includes("private"));
});
