import { test } from "node:test"; import assert from "node:assert/strict";
import { historicalReallocation, planBudgetChange } from "../../supabase/functions/copilot/core/whatif.ts";
import { matchLimits, limitsHint } from "../../supabase/functions/copilot/core/limits.ts";
import { FUNNEL } from "./helpers.ts";

const rows = FUNNEL.map(r => ({ campaign_id: r.campaign_id, spend_inr: r.spend_inr, attended: r.attended }));
test("historical reallocation matches an independent Python calculation", () => {
  const r = historicalReallocation(rows, [{ from: "C02", to: "C04", amount_inr: 30000 }]);
  const get = (id: string) => r.per_campaign.find(p => p.campaign_id === id)!;
  assert.equal(get("C02").attended_after, 258.9); assert.equal(get("C04").attended_after, 540.1);
  assert.equal(r.total_before, 1925); assert.equal(r.total_after, 1998.9); assert.equal(r.delta, 73.9);
  assert.match(r.assumption, /ASSUMPTIONS/);
});
test("no-op totals and guards", () => {
  assert.equal(historicalReallocation(rows, []).delta, 0);
  assert.throws(() => historicalReallocation(rows, [{ from: "C02", to: "C99", amount_inr: 1 }]), /Unknown campaign/);
  assert.throws(() => historicalReallocation(rows, [{ from: "C06", to: "C01", amount_inr: 14001 }]), /negative/);
  assert.throws(() => historicalReallocation(rows, [{ from: "C01", to: "C01", amount_inr: 1 }]), /same/);
  const big = historicalReallocation(rows, [{ from: "C02", to: "C06", amount_inr: 50000 }]);
  assert.ok(big.warnings.some(w => w.includes("C06")));
});
test("plan budget change matches independent calculation", () => {
  const f = planBudgetChange({ campaign_id: "cmp_group", campaign: "g", budget_inr: 85000, net_attendee_lift: 700 }, 65000);
  const t = planBudgetChange({ campaign_id: "cmp_showdown", campaign: "s", budget_inr: 75000, net_attendee_lift: 480 }, 95000);
  assert.equal(f.lift_after, 595.9); assert.equal(t.lift_after, 553.1); assert.equal(Math.round(((f.lift_after_exact - 700) + (t.lift_after_exact - 480)) * 10) / 10, -30.9); // exact values, rounded once
});
test("data-limit registry catches the adversarial questions", () => {
  const ids = (q: string) => matchLimits(q).map(l => l.id);
  assert.ok(ids("What was the peak concurrent occupancy on day 1?").includes("occupancy"));
  assert.ok(ids("How many attendees were aged 20-24?").includes("demographics"));
  assert.ok(ids("Did Paid Social cause the attendance?").includes("causality"));
  assert.ok(ids("How many unique people did our reach cover?").includes("unique_reach"));
  assert.ok(ids("What was the ticket price and revenue?").includes("revenue"));
  assert.ok(ids("Who is the attendee that registered twice?").includes("individuals"));
  assert.deepEqual(ids("How many people attended on day 2?"), []);
  assert.equal(limitsHint("What was the cost per attendee for Paid Social?"), null);
  assert.match(limitsHint("what was the venue capacity")!, /cannot be derived/);
});
