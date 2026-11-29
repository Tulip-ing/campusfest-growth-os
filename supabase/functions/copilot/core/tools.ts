import type { ToolDef, ToolContext, Db } from "./types.ts";
import { evaluateExperiment, type Observation } from "./experiments.ts";
import { historicalReallocation, planBudgetChange, DEFAULT_BETAS, type FunnelRow } from "./whatif.ts";
import { LIMITS, matchLimits } from "./limits.ts";

export const DATA_END = "2025-04-20";
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const CAMPAIGN_STATUSES = ["planned", "testing", "scaling", "changed", "stopped", "done"] as const;
export const CAMPAIGN_FIELDS = ["budget_inr", "status", "owner_name"] as const;

const asOf = (args: Record<string, any>, ctx: ToolContext) => {
  const v = args.as_of ?? ctx.defaultAsOf ?? DATA_END;
  if (!ISO.test(v) || Number.isNaN(Date.parse(v))) throw new Error(`as_of must be a date like ${DATA_END}`);
  if (v < "2025-01-01") throw new Error("as_of is before the data begins (records start 2025-01-15).");
  if (v > DATA_END) return DATA_END; // records end 2025-04-20; later dates add nothing
  return v;
};
const must = <T>(r: { data: T; error: { message: string } | null }, what: string): T => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };
const hist = (as_of: string, extra: Record<string, unknown> = {}) => ({ environment: "historical_2025", data_class: "SOURCE (fictional CampusFest 2025, de-duplicated; first-touch attribution)", as_of: `end of ${as_of} (Asia/Kolkata)`, ...extra });
const plan = (extra: Record<string, unknown> = {}) => ({ environment: "planning_delhi", data_class: "ASSUMPTION / FORECAST unless a row says observed", ...extra });
const num = (x: any) => (x === null || x === undefined ? 0 : Number(x));

export function validateTask(a: Record<string, any>) {
  const name = String(a.task_name ?? "").trim();
  if (!name || name.length > 160) throw new Error("task_name is required (max 160 characters).");
  const owner = a.owner == null ? null : String(a.owner).trim().slice(0, 80) || null;
  const due_week = a.due_week == null ? null : Number(a.due_week);
  if (due_week !== null && (!Number.isInteger(due_week) || due_week < 0 || due_week > 12)) throw new Error("due_week must be a whole number from 0 to 12.");
  const due_date = a.due_date == null ? null : String(a.due_date);
  if (due_date !== null && (!ISO.test(due_date) || Number.isNaN(Date.parse(due_date)))) throw new Error("due_date must be YYYY-MM-DD.");
  const campaign_id = a.campaign_id == null ? null : String(a.campaign_id);
  return { task_name: name, owner, due_week, due_date, campaign_id };
}
export function validateCampaignUpdate(a: Record<string, any>) {
  const field = String(a.field ?? "");
  if (!(CAMPAIGN_FIELDS as readonly string[]).includes(field)) throw new Error(`field must be one of ${CAMPAIGN_FIELDS.join(", ")}.`);
  const campaign_id = String(a.campaign_id ?? ""); if (!campaign_id) throw new Error("campaign_id is required.");
  let value: string | number = a.value;
  if (field === "budget_inr") { value = Number(a.value); if (!Number.isFinite(value) || value < 0 || value > 1_000_000) throw new Error("budget_inr must be a number between 0 and 1,000,000."); }
  else if (field === "status") { if (!(CAMPAIGN_STATUSES as readonly string[]).includes(String(a.value))) throw new Error(`status must be one of ${CAMPAIGN_STATUSES.join(", ")}.`); value = String(a.value); }
  else { value = String(a.value ?? "").trim().slice(0, 80); if (!value) throw new Error("owner_name cannot be empty."); }
  return { campaign_id, field, value };
}

async function latestObservations(db: Db) {
  const obs = must(await db.select("plan_experiment_observations", { order: { column: "observed_at", ascending: false } }), "observations");
  const latest: Record<string, any> = {}; for (const o of obs) if (!latest[o.experiment_id]) latest[o.experiment_id] = o;
  return { latest, count: obs.length };
}
async function createProposal(ctx: ToolContext, tool: string, args: Record<string, unknown>, summary: string, evidence: Record<string, unknown>) {
  const row = must(await ctx.db.insert("copilot_proposals", { created_by: ctx.userId, mode: ctx.mode, tool, args, summary, evidence, status: "pending" }), "proposal");
  return { proposal_id: row.proposal_id, status: "pending", summary, note: "NOT executed. Nothing changes until the user clicks Confirm. Do not say it has been done." };
}

const asOfProp = { as_of: { type: "string", description: `Date YYYY-MM-DD (Asia/Kolkata). Means the END of that day. Default and maximum: ${DATA_END}.` } };

export const TOOLS: ToolDef[] = [
  { name: "get_historical_summary", modes: ["historical", "compare"], parameters: { type: "object", properties: { ...asOfProp } },
    description: "CampusFest 2025 headline actuals as of a date: external people identified, registrants, distinct verified attendees (campaign-attributed vs walk-in), spend and spend per verified attendee. SOURCE data.",
    run: async (a, ctx) => { const d = asOf(a, ctx); return hist(d, { row: must(await ctx.db.rpc("api_historical_summary", { p_asof: d }), "summary")?.[0] ?? null }); } },
  { name: "get_funnel_by_campaign", modes: ["historical", "compare"], parameters: { type: "object", properties: { ...asOfProp } },
    description: "2025 funnel per campaign as of a date: spend, identified, registered, confirmed/interested/cancelled/waitlisted (latest status), attended, show-up rate (attended/registered) and spend per attendee. Includes totals.",
    run: async (a, ctx) => { const d = asOf(a, ctx); const rows = must(await ctx.db.rpc("api_funnel_by_campaign", { p_asof: d }), "funnel") as any[];
      const sum = (k: string) => rows.reduce((s, r) => s + num(r[k]), 0);
      const totals = { spend_inr: sum("spend_inr"), identified: sum("identified"), registered: sum("registered"), attended: sum("attended") };
      return hist(d, { rows, totals_campaign_attributed: { ...totals, show_up_rate: totals.registered ? Math.round((totals.attended / totals.registered) * 10000) / 10000 : null, spend_per_attendee_inr: totals.attended ? Math.round((totals.spend_inr / totals.attended) * 100) / 100 : null }, note: "Campaign totals exclude walk-ins (no campaign). Attribution is first-touch, not causal." }); } },
  { name: "get_targets", modes: ["historical", "compare"], parameters: { type: "object", properties: { ...asOfProp } },
    description: "Historical targets and approved marketing budget in force on a date (targets changed on 15 Mar 2025: launch plan vs revised plan).",
    run: async (a, ctx) => { const d = asOf(a, ctx); return hist(d, { row: must(await ctx.db.rpc("api_targets_as_of", { p_asof: d }), "targets")?.[0] ?? null }); } },
  { name: "get_daily_series", modes: ["historical", "compare"], parameters: { type: "object", properties: { ...asOfProp, last_n_days: { type: "integer", description: "How many most-recent days to return (default 14, max 120)." } } },
    description: "Daily and cumulative identified people, registrations and spend up to a date.",
    run: async (a, ctx) => { const d = asOf(a, ctx); const n = Math.min(Math.max(Number(a.last_n_days ?? 14) || 14, 1), 120);
      const rows = must(await ctx.db.rpc("api_daily_series", { p_asof: d }), "series") as any[]; return hist(d, { total_days: rows.length, rows: rows.slice(-n), note: "Spend is posted on only some days per campaign, so day-to-day spend is not a reliable run-rate." }); } },
  { name: "get_event_day_attendance", modes: ["historical", "compare"], parameters: { type: "object", properties: { ...asOfProp, include_hourly: { type: "boolean", description: "Include arrivals per hour (arrivals, NOT occupancy)." } } },
    description: "Distinct verified external attendees per event day, how many attended one vs both days, optionally arrivals per hour. There are no exit events, so occupancy is not available.",
    run: async (a, ctx) => { const d = asOf(a, ctx); const by = must(await ctx.db.rpc("api_attendance_by_day", { p_asof: d }), "attendance");
      const ov = must(await ctx.db.rpc("api_attendance_overlap", { p_asof: d }), "overlap")?.[0] ?? null;
      const hourly = a.include_hourly ? must(await ctx.db.rpc("api_arrivals_by_hour", { p_asof: d }), "hourly") : undefined;
      return hist(d, { by_day: by, overlap: ov, arrivals_by_hour: hourly, note: "Arrivals only. Concurrent occupancy cannot be derived because the data has no exit events." }); } },
  { name: "get_data_quality", modes: ["historical", "compare"], parameters: { type: "object", properties: {} },
    description: "Raw vs de-duplicated row counts for the three tables with import-retry duplicates.",
    run: async (_a, ctx) => hist(DATA_END, { rows: must(await ctx.db.rpc("api_data_quality"), "quality") }) },
  { name: "get_plan_overview", modes: ["planning", "compare"], parameters: { type: "object", properties: {} },
    description: "New Delhi PLAN: base/stretch funnel scenarios, the five campaigns (budget, planned lift, confidence, status, owner), and key config values. All plan values are assumptions or forecasts.",
    run: async (_a, ctx) => { const sc = must(await ctx.db.select("plan_funnel_scenarios"), "scenarios"); const cp = must(await ctx.db.select("plan_campaigns", { order: { column: "rank", ascending: true } }), "campaigns"); const cfg = must(await ctx.db.select("plan_config"), "config");
      return plan({ scenarios: sc, campaigns: cp, config: cfg, derived: { ideas_budget_inr: cp.reduce((s: number, c: any) => s + num(c.budget_inr), 0), planned_net_lift: cp.reduce((s: number, c: any) => s + num(c.net_attendee_lift), 0) }, note: "Planned lift is a conditional forecast, not an observed result." }); } },
  { name: "get_plan_vs_history", modes: ["planning", "compare", "historical"], parameters: { type: "object", properties: {} },
    description: "Computed consistency checks comparing the plan with the 2025 actuals (registrations, cost per attendee, budget additivity, group-pass gate vs planned cost, capacity turnover). severity warn = plan is optimistic or inconsistent versus history.",
    run: async (_a, ctx) => plan({ comparison: "plan vs historical_2025", rows: must(await ctx.db.rpc("api_plan_vs_history"), "plan_vs_history") }) },
  { name: "list_tasks", modes: ["planning", "compare"], parameters: { type: "object", properties: { status: { type: "string", enum: ["todo", "in_progress", "blocked", "done"] }, campaign_id: { type: "string" } } },
    description: "Tasks in the execution tracker (user-entered or copilot-approved), optionally filtered.",
    run: async (a, ctx) => { const filters: Record<string, unknown> = {}; if (a.status) filters.status = a.status; if (a.campaign_id) filters.campaign_id = a.campaign_id;
      const rows = must(await ctx.db.select("plan_tasks", { filters, order: { column: "created_at", ascending: false }, limit: 100 }), "tasks");
      const by: Record<string, number> = {}; rows.forEach((r: any) => { by[r.status] = (by[r.status] ?? 0) + 1; });
      return { environment: "app_state", data_class: "WORKING (user-entered or approved)", count: rows.length, by_status: by, rows }; } },
  { name: "list_experiments", modes: ["planning", "compare"], parameters: { type: "object", properties: {} },
    description: "Each planned experiment with its gate, the latest recorded observation (if any) and the evaluated decision: scale, change, stop or awaiting_data.",
    run: async (_a, ctx) => { const rules = must(await ctx.db.select("plan_experiment_rules"), "rules"); const { latest, count } = await latestObservations(ctx.db);
      return plan({ observation_rows_total: count, experiments: rules.map((r: any) => ({ experiment_id: r.experiment_id, campaign_id: r.campaign_id, checkpoint: r.checkpoint, gate: `${r.metric_key} ${r.operator} ${r.threshold_value} ${r.unit}; ${r.other_required_condition}`, latest_observation_date: latest[r.experiment_id]?.observed_at ?? null, evaluation: evaluateExperiment(r.experiment_id, latest[r.experiment_id] as Observation | undefined) })) }); } },
  { name: "evaluate_experiment", modes: ["planning", "compare"], parameters: { type: "object", properties: { experiment_id: { type: "string", enum: ["exp_group", "exp_showdown", "exp_star", "exp_school", "exp_comedy"] } }, required: ["experiment_id"] },
    description: "Evaluate one experiment against its compound gate using the latest recorded observation. Returns awaiting_data (with what is missing) rather than guessing.",
    run: async (a, ctx) => { const { latest } = await latestObservations(ctx.db); return plan({ evaluation: evaluateExperiment(String(a.experiment_id), latest[String(a.experiment_id)] as Observation | undefined) }); } },
  { name: "what_if_budget_shift", modes: ["historical", "planning", "compare"],
    parameters: { type: "object", properties: { environment: { type: "string", enum: ["historical", "planning"], description: "historical = re-run 2025 channels; planning = shift budget between the five planned campaigns." }, from_campaign_id: { type: "string" }, to_campaign_id: { type: "string" }, amount_inr: { type: "number" } }, required: ["environment", "from_campaign_id", "to_campaign_id", "amount_inr"] },
    description: "Compute (never guess) the effect of moving budget between campaigns, using diminishing-returns exponents that are explicit ASSUMPTIONS. Returns before/after per campaign and warnings.",
    run: async (a, ctx) => {
      if (a.environment === "historical") { const rows = must(await ctx.db.rpc("api_funnel_by_campaign", { p_asof: DATA_END }), "funnel") as any[];
        const res = historicalReallocation(rows.map(r => ({ campaign_id: r.campaign_id, campaign_name: r.campaign_name, spend_inr: num(r.spend_inr), attended: num(r.attended) } as FunnelRow)), [{ from: a.from_campaign_id, to: a.to_campaign_id, amount_inr: Number(a.amount_inr) }], DEFAULT_BETAS);
        return hist(DATA_END, { kind: "what-if on 2025 channels (DERIVED + ASSUMPTION)", ...res, betas_used: DEFAULT_BETAS }); }
      const cps = must(await ctx.db.select("plan_campaigns"), "campaigns") as any[]; const from = cps.find(c => c.campaign_id === a.from_campaign_id), to = cps.find(c => c.campaign_id === a.to_campaign_id);
      if (!from || !to) throw new Error("Unknown plan campaign id."); const amt = Number(a.amount_inr); if (!(amt > 0) || amt > num(from.budget_inr)) throw new Error("amount_inr must be positive and not exceed the source budget.");
      const f = planBudgetChange({ campaign_id: from.campaign_id, campaign: from.campaign, budget_inr: num(from.budget_inr), net_attendee_lift: num(from.net_attendee_lift) }, num(from.budget_inr) - amt);
      const t = planBudgetChange({ campaign_id: to.campaign_id, campaign: to.campaign, budget_inr: num(to.budget_inr), net_attendee_lift: num(to.net_attendee_lift) }, num(to.budget_inr) + amt);
      const strip = ({ lift_after_exact, ...rest }: any) => rest;
      return plan({ kind: "what-if on planned campaigns (FORECAST + ASSUMPTION)", from: strip(f), to: strip(t), net_lift_change: Math.round(((f.lift_after_exact - f.lift_before) + (t.lift_after_exact - t.lift_before)) * 10) / 10, warning: "Planned lifts are conditional forecasts; experiment gates are not considered." }); } },
  { name: "check_data_limits", modes: ["historical", "planning", "compare"], parameters: { type: "object", properties: { question: { type: "string", description: "The user's question or topic." } }, required: ["question"] },
    description: "Check whether a topic is something the data cannot answer (occupancy, ages, causality, unique reach, revenue, geography, individuals, sponsor cash). Call this for any topic you are unsure the data supports.",
    run: async (a) => { const m = matchLimits(String(a.question ?? "")); return { matched: m.map(l => ({ topic: l.topic, why: l.why, can_say_instead: l.can_say_instead })), full_registry: m.length ? undefined : LIMITS.map(l => l.topic) }; } },
  // ---- write tools: PROPOSE only. They create a pending proposal; the user must confirm in the UI.
  { name: "propose_task", modes: ["planning", "compare"], isWrite: true,
    parameters: { type: "object", properties: { task_name: { type: "string" }, owner: { type: "string" }, campaign_id: { type: "string", description: "Plan campaign id, e.g. cmp_group" }, due_week: { type: "integer", description: "Campaign week 0-12" }, due_date: { type: "string" }, rationale: { type: "string", description: "Why, citing the tool evidence." } }, required: ["task_name", "rationale"] },
    description: "Propose a task for the execution tracker. This only creates a pending proposal shown to the user as a confirmation card; nothing is saved until they confirm.",
    run: async (a, ctx) => { const v = validateTask(a); if (v.campaign_id) { const c = must(await ctx.db.select("plan_campaigns", { filters: { campaign_id: v.campaign_id } }), "campaign"); if (!c.length) throw new Error(`Unknown campaign_id ${v.campaign_id}.`); }
      return createProposal(ctx, "propose_task", v, `Create task: "${v.task_name}"${v.owner ? ` (owner ${v.owner})` : ""}${v.due_week != null ? `, due week ${v.due_week}` : ""}`, { rationale: String(a.rationale ?? "").slice(0, 800) }); } },
  { name: "propose_campaign_update", modes: ["planning", "compare"], isWrite: true,
    parameters: { type: "object", properties: { campaign_id: { type: "string" }, field: { type: "string", enum: [...CAMPAIGN_FIELDS] }, value: { type: "string", description: "New value (number for budget_inr)." }, rationale: { type: "string" } }, required: ["campaign_id", "field", "value", "rationale"] },
    description: "Propose changing a planned campaign's budget, status or owner. Creates a pending proposal only; the user must confirm.",
    run: async (a, ctx) => { const v = validateCampaignUpdate(a); const c = must(await ctx.db.select("plan_campaigns", { filters: { campaign_id: v.campaign_id } }), "campaign"); if (!c.length) throw new Error(`Unknown campaign_id ${v.campaign_id}.`);
      return createProposal(ctx, "propose_campaign_update", v, `Change ${c[0].campaign}: ${v.field} ${c[0][v.field] ?? "(none)"} -> ${v.value}`, { rationale: String(a.rationale ?? "").slice(0, 800), previous_value: c[0][v.field] ?? null }); } },
];
export const toolsForMode = (mode: string) => TOOLS.filter(t => t.modes.includes(mode as any));
export const declarations = (mode: string) => [{ functionDeclarations: toolsForMode(mode).map(t => ({ name: t.name, description: t.description, parameters: t.parameters })) }];
