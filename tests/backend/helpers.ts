import type { Db, DbResult } from "../../supabase/functions/copilot/core/types.ts";
import fx from "./fixtures.json" with { type: "json" };

export const FUNNEL = [
  { campaign_id: "C01", campaign_name: "Campus Ambassadors", owner_name: "Meera Iyer", spend_inr: 42000, identified: 600, registered: 520, confirmed: 480, interested: 0, cancelled: 0, waitlisted: 0, attended: 390, show_up_rate: 0.75, spend_per_attendee_inr: 107.69 },
  { campaign_id: "C02", campaign_name: "Paid Social", owner_name: "Arjun Verma", spend_inr: 93000, identified: 960, registered: 680, confirmed: 580, interested: 0, cancelled: 0, waitlisted: 0, attended: 340, show_up_rate: 0.5, spend_per_attendee_inr: 273.53 },
  { campaign_id: "C03", campaign_name: "Creator Partners", owner_name: "Nisha Rao", spend_inr: 59000, identified: 490, registered: 350, confirmed: 290, interested: 0, cancelled: 0, waitlisted: 0, attended: 175, show_up_rate: 0.5, spend_per_attendee_inr: 337.14 },
  { campaign_id: "C04", campaign_name: "College Partnerships", owner_name: "Meera Iyer", spend_inr: 31000, identified: 500, registered: 450, confirmed: 420, interested: 0, cancelled: 0, waitlisted: 0, attended: 385, show_up_rate: 0.8556, spend_per_attendee_inr: 80.52 },
  { campaign_id: "C05", campaign_name: "Student Referrals", owner_name: "Dev Malhotra", spend_inr: 19000, identified: 410, registered: 350, confirmed: 320, interested: 0, cancelled: 0, waitlisted: 0, attended: 275, show_up_rate: 0.7857, spend_per_attendee_inr: 69.09 },
  { campaign_id: "C06", campaign_name: "Organic Search", owner_name: "Arjun Verma", spend_inr: 14000, identified: 290, registered: 250, confirmed: 225, interested: 0, cancelled: 0, waitlisted: 0, attended: 195, show_up_rate: 0.78, spend_per_attendee_inr: 71.79 },
  { campaign_id: "C07", campaign_name: "Community Groups", owner_name: "Nisha Rao", spend_inr: 16000, identified: 250, registered: 200, confirmed: 185, interested: 0, cancelled: 0, waitlisted: 0, attended: 165, show_up_rate: 0.825, spend_per_attendee_inr: 96.97 },
];
export const SUMMARY = [{ external_identified: 3625, campaign_attributed_identified: 3500, unique_external_registrants: 2800, verified_external_attendees: 2050, campaign_attributed_attendees: 1925, walk_in_attendees: 125, historical_spend_inr: 274000, spend_per_verified_attendee_inr: 133.66 }];

export function makeFakeDb(extra: Record<string, any[]> = {}) {
  const tables: Record<string, any[]> = JSON.parse(JSON.stringify({ ...(fx as any), plan_tasks: [], plan_decisions: [], plan_experiment_observations: [], copilot_proposals: [], ...extra }));
  let n = 0; const id = (p: string) => `${p}-${++n}`;
  const calls: string[] = [];
  const db: Db = {
    async rpc(fn, args) { calls.push(`rpc:${fn}`);
      const map: Record<string, any> = { api_funnel_by_campaign: FUNNEL, api_historical_summary: SUMMARY, api_targets_as_of: [{ visitors_goal: 2200, marketing_budget_inr: 300000, target_version: "Attendee revised plan" }], api_plan_vs_history: [{ check_key: "regs_vs_history", severity: "warn", ratio: 2.66 }], api_data_quality: [] };
      return { data: map[fn] ?? [], error: map[fn] === undefined ? { message: `unknown rpc ${fn}` } : null }; },
    async select(table, opts) { calls.push(`select:${table}`); let rows = [...(tables[table] ?? [])];
      for (const [k, v] of Object.entries(opts?.filters ?? {})) rows = rows.filter(r => r[k] === v);
      if (opts?.order) { const { column, ascending = true } = opts.order; rows.sort((a, b) => (a[column] > b[column] ? 1 : a[column] < b[column] ? -1 : 0) * (ascending ? 1 : -1)); }
      if (opts?.limit) rows = rows.slice(0, opts.limit); return { data: rows, error: null }; },
    async insert(table, row) { calls.push(`insert:${table}`); const r: any = { ...row };
      if (table === "copilot_proposals") { r.proposal_id = id("prop"); r.created_at = new Date().toISOString(); }
      if (table === "plan_decisions") r.decision_id = id("dec"); if (table === "plan_tasks") r.task_id = id("task");
      (tables[table] ??= []).push(r); return { data: r, error: null }; },
    async update(table, match, patch) { calls.push(`update:${table}`); const hit = (tables[table] ?? []).filter(r => Object.entries(match).every(([k, v]) => r[k] === v)); hit.forEach(r => Object.assign(r, patch)); return { data: hit, error: null }; },
  };
  return { db, tables, calls };
}
export const ctxOf = (db: Db, mode: "historical" | "planning" | "compare" = "compare", userId = "user-1") => ({ db, userId, mode, defaultAsOf: "2025-04-20" });

/** Scripted stand-in for Gemini: each call returns the next scripted response and records the request body. */
export function scriptedModel(script: any[]) {
  const seen: any[] = []; let i = 0;
  const callModel = async (body: any) => { seen.push(JSON.parse(JSON.stringify(body))); const r = script[i++]; if (!r) throw new Error("script exhausted"); if (r instanceof Error) throw r; return { response: r, modelUsed: "fake-model" }; };
  return { callModel, seen };
}
export const fc = (name: string, args: any, sig?: string) => ({ candidates: [{ content: { role: "model", parts: [{ functionCall: { name, args }, ...(sig ? { thoughtSignature: sig } : {}) }] } }] });
export const say = (text: string) => ({ candidates: [{ content: { role: "model", parts: [{ text }] } }] });
