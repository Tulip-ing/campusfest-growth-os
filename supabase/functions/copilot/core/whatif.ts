// Pure what-if maths. Every response labels its elasticity inputs as ASSUMPTIONS: the 2025 data cannot estimate them.
export const DEFAULT_BETAS: Record<string, number> = { C01: 0.5, C02: 0.7, C03: 0.6, C04: 0.5, C05: 0.5, C06: 0.3, C07: 0.5 };
export const PLAN_DEFAULT_BETA = 0.6;

export interface FunnelRow { campaign_id: string; campaign_name?: string; spend_inr: number; attended: number }
export interface Move { from: string; to: string; amount_inr: number }
export interface HistoricalWhatIf {
  assumption: string; per_campaign: { campaign_id: string; spend_before: number; spend_after: number; attended_before: number; attended_after: number; beta: number }[];
  total_before: number; total_after: number; delta: number; delta_pct: number; warnings: string[];
}
const r1 = (x: number) => Math.round(x * 10) / 10;

export function historicalReallocation(rows: FunnelRow[], moves: Move[], betas: Record<string, number> = DEFAULT_BETAS): HistoricalWhatIf {
  const spend: Record<string, number> = {}; rows.forEach(r => { spend[r.campaign_id] = r.spend_inr; });
  const warnings: string[] = [];
  for (const m of moves) {
    if (!(m.from in spend) || !(m.to in spend)) throw new Error(`Unknown campaign in move: ${m.from} -> ${m.to}`);
    if (!(m.amount_inr > 0)) throw new Error("Move amount must be positive.");
    if (m.from === m.to) throw new Error("Cannot move budget to the same campaign.");
    spend[m.from] -= m.amount_inr; spend[m.to] += m.amount_inr;
    if (spend[m.from] < 0) throw new Error(`Move would make ${m.from} spend negative.`);
  }
  const per = rows.map(r => {
    const beta = betas[r.campaign_id] ?? 0.5;
    const after = r.spend_inr > 0 ? r.attended * Math.pow(spend[r.campaign_id] / r.spend_inr, beta) : r.attended;
    const scaled = spend[r.campaign_id] / (r.spend_inr || 1);
    if (scaled > 2) warnings.push(`${r.campaign_id} spend more than doubles; the diminishing-returns assumption matters a lot here.`);
    if (scaled === 0) warnings.push(`${r.campaign_id} is cut to zero; attendance from it is assumed lost entirely.`);
    const exact = spend[r.campaign_id] === 0 ? 0 : after;
    return { campaign_id: r.campaign_id, spend_before: r.spend_inr, spend_after: spend[r.campaign_id], attended_before: r.attended, attended_after: r1(exact), beta, _exact: exact };
  });
  const before = per.reduce((s, p) => s + p.attended_before, 0), after = per.reduce((s, p) => s + p._exact, 0); // sum EXACT values, round once
  return { assumption: "attended_after = attended_before x (new_spend / old_spend)^beta. Betas are ASSUMPTIONS (the 2025 data cannot estimate diminishing returns); first-touch attribution, not causal.",
           per_campaign: per.map(({ _exact, ...rest }) => rest), total_before: before, total_after: r1(after), delta: r1(after - before), delta_pct: r1(((after - before) / before) * 100), warnings };
}

export interface PlanCampaign { campaign_id: string; campaign: string; budget_inr: number; net_attendee_lift: number }
export function planBudgetChange(c: PlanCampaign, newBudget: number, beta = PLAN_DEFAULT_BETA) {
  if (!(newBudget >= 0)) throw new Error("Budget must be zero or positive.");
  const lift = c.budget_inr > 0 ? c.net_attendee_lift * Math.pow(newBudget / c.budget_inr, beta) : 0;
  return { campaign_id: c.campaign_id, budget_before: c.budget_inr, budget_after: newBudget, lift_before: c.net_attendee_lift, lift_after: r1(lift), lift_after_exact: lift, delta: r1(lift - c.net_attendee_lift),
           assumption: `lift_after = lift_before x (new_budget / old_budget)^${beta}. The exponent is an ASSUMPTION; the planned lift itself is a forecast, not an observed result.` };
}
