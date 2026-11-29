import type { Db } from "./types.ts";
import { validateTask, validateCampaignUpdate } from "./tools.ts";

export interface ResolveResult { ok: boolean; status: "approved" | "rejected" | "expired" | "pending" | "error"; message: string; result?: Record<string, unknown> }
const MAX_AGE_MS = 24 * 3600 * 1000;

/** Executes or rejects a pending proposal. The args come from the stored row, never from the client. */
export async function resolveProposal(db: Db, p: { proposalId: string; userId: string | null; approve: boolean }): Promise<ResolveResult> {
  const found = await db.select("copilot_proposals", { filters: { proposal_id: p.proposalId } });
  const row = found.data?.[0];
  if (!row) return { ok: false, status: "error", message: "Proposal not found." };
  if (p.userId && row.created_by && row.created_by !== p.userId) return { ok: false, status: "error", message: "This proposal belongs to a different session." };
  if (row.status !== "pending") return { ok: false, status: row.status, message: `Proposal is already ${row.status}.` };
  if (Date.now() - new Date(row.created_at).getTime() > MAX_AGE_MS) { await db.update("copilot_proposals", { proposal_id: row.proposal_id }, { status: "expired", resolved_at: new Date().toISOString() }); return { ok: false, status: "expired", message: "Proposal expired (older than 24 hours). Ask the copilot again." }; }
  const now = new Date().toISOString();
  if (!p.approve) { await db.update("copilot_proposals", { proposal_id: row.proposal_id }, { status: "rejected", resolved_at: now, resolved_by: p.userId }); return { ok: true, status: "rejected", message: "Rejected. Nothing was changed." }; }

  // claim first (compare-and-set) so a double click cannot execute twice
  const claim = await db.update("copilot_proposals", { proposal_id: row.proposal_id, status: "pending" }, { status: "approved", resolved_at: now, resolved_by: p.userId });
  if (claim.error || !claim.data?.length) return { ok: false, status: "error", message: "Could not claim the proposal (already handled?)." };
  const revert = async (msg: string, extra: Record<string, unknown> = {}) => { await db.update("copilot_proposals", { proposal_id: row.proposal_id }, { status: "pending", resolved_at: null, resolved_by: null, result: { error: msg, ...extra } }); return { ok: false, status: "error" as const, message: msg }; };
  try {
    if (row.tool === "propose_task") {
      const v = validateTask(row.args);
      const dec = await db.insert("plan_decisions", { campaign_id: v.campaign_id, recommendation: row.summary, supporting_metric_snapshot: row.evidence, confidence: null, human_approval: "approved", approved_by: p.userId, approved_at: now, data_class: "copilot_approved" });
      if (dec.error) return revert(`Could not log the decision: ${dec.error.message}`);
      const task = await db.insert("plan_tasks", { task_name: v.task_name, owner: v.owner, campaign_id: v.campaign_id, due_week: v.due_week, due_date: v.due_date, status: "todo", source_decision_id: dec.data.decision_id, data_class: "copilot_approved", created_by: p.userId });
      if (task.error) return revert(`Could not create the task: ${task.error.message}`);
      await db.update("plan_decisions", { decision_id: dec.data.decision_id }, { task_id: task.data.task_id });
      const result = { task_id: task.data.task_id, decision_id: dec.data.decision_id };
      await db.update("copilot_proposals", { proposal_id: row.proposal_id }, { result });
      return { ok: true, status: "approved", message: "Task created and the decision was logged.", result };
    }
    if (row.tool === "propose_campaign_update") {
      const v = validateCampaignUpdate(row.args);
      if (v.field === "budget_inr") {
        const all = await db.select("plan_campaigns"); const cfg = await db.select("plan_config", { filters: { parameter: "Marketing budget" } });
        const cap = Number(cfg.data?.[0]?.value_num ?? 0); const total = (all.data ?? []).reduce((s: number, c: any) => s + (c.campaign_id === v.campaign_id ? Number(v.value) : Number(c.budget_inr)), 0);
        if (cap && total > cap) return revert(`Rejected by a guard: campaign budgets would total INR ${total}, above the INR ${cap} marketing budget. Reduce another campaign first.`);
      }
      const dec = await db.insert("plan_decisions", { campaign_id: v.campaign_id, recommendation: row.summary, supporting_metric_snapshot: row.evidence, human_approval: "approved", approved_by: p.userId, approved_at: now, data_class: "copilot_approved" });
      if (dec.error) return revert(`Could not log the decision: ${dec.error.message}`);
      const upd = await db.update("plan_campaigns", { campaign_id: v.campaign_id }, { [v.field]: v.value });
      if (upd.error || !upd.data?.length) return revert(`Could not update the campaign: ${upd.error?.message ?? "no matching row"}`);
      const result = { decision_id: dec.data.decision_id, campaign_id: v.campaign_id, field: v.field, new_value: v.value };
      await db.update("copilot_proposals", { proposal_id: row.proposal_id }, { result });
      return { ok: true, status: "approved", message: "Campaign updated and the decision was logged.", result };
    }
    return revert(`Unknown proposal tool ${row.tool}.`);
  } catch (e) { return revert(e instanceof Error ? e.message : String(e)); }
}
