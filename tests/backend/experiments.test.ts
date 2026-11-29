import { test } from "node:test"; import assert from "node:assert/strict";
import { evaluateExperiment as ev } from "../../supabase/functions/copilot/core/experiments.ts";

test("no observation => awaiting_data for every experiment", () => {
  for (const id of ["exp_group", "exp_showdown", "exp_star", "exp_school", "exp_comedy"]) assert.equal(ev(id, null).status, "awaiting_data");
});
test("group pass: compound gate needs lift AND cost AND sample", () => {
  assert.equal(ev("exp_group", { eligible_test_sample: 250, eligible_control_sample: 250, relative_lift_pct: 18, cost_per_incremental_unit_inr: 38 }).status, "scale");
  assert.equal(ev("exp_group", { eligible_test_sample: 250, eligible_control_sample: 250, relative_lift_pct: 18, cost_per_incremental_unit_inr: 41 }).status, "change"); // cost gate missed
  assert.equal(ev("exp_group", { eligible_test_sample: 250, eligible_control_sample: 250, relative_lift_pct: 12, cost_per_incremental_unit_inr: 20 }).status, "change"); // lift gate missed
  assert.equal(ev("exp_group", { eligible_test_sample: 250, eligible_control_sample: 250, relative_lift_pct: 0, cost_per_incremental_unit_inr: 20 }).status, "stop");
  assert.equal(ev("exp_group", { eligible_test_sample: 250, eligible_control_sample: 250, relative_lift_pct: -3, cost_per_incremental_unit_inr: 20 }).status, "stop");
  const small = ev("exp_group", { eligible_test_sample: 199, eligible_control_sample: 250, relative_lift_pct: 30, cost_per_incremental_unit_inr: 10 });
  assert.equal(small.status, "awaiting_data"); assert.match(small.reasons[0], /200/);
  assert.equal(ev("exp_group", { eligible_test_sample: 200, eligible_control_sample: 200, relative_lift_pct: 15, cost_per_incremental_unit_inr: 40 }).status, "scale"); // boundaries inclusive
  const missing = ev("exp_group", { eligible_test_sample: 250, eligible_control_sample: 250 });
  assert.equal(missing.status, "awaiting_data"); assert.deepEqual(missing.missing, ["relative_lift_pct"]);
});
test("showdown thresholds 30 / 15", () => {
  assert.equal(ev("exp_showdown", { teams: 30 }).status, "scale"); assert.equal(ev("exp_showdown", { teams: 29 }).status, "change");
  assert.equal(ev("exp_showdown", { teams: 15 }).status, "change"); assert.equal(ev("exp_showdown", { teams: 14 }).status, "stop");
  assert.equal(ev("exp_showdown", {}).status, "awaiting_data");
  assert.ok(ev("exp_showdown", { teams: 40 }).missing.includes("finalist_confirmation_pct (by W6)"));
});
test("star: approvals are required, a missing approval is never a pass", () => {
  assert.equal(ev("exp_star", { rsvp_uplift_pct: 30, sponsor_approved: true, external_entry_approved: true }).status, "scale");
  assert.equal(ev("exp_star", { rsvp_uplift_pct: 30, sponsor_approved: true }).status, "awaiting_data");
  assert.equal(ev("exp_star", { rsvp_uplift_pct: 30, sponsor_approved: false, external_entry_approved: true }).status, "stop");
  assert.equal(ev("exp_star", { rsvp_uplift_pct: 18, sponsor_approved: true, external_entry_approved: true }).status, "change");
  assert.equal(ev("exp_star", { rsvp_uplift_pct: 9, sponsor_approved: true, external_entry_approved: true }).status, "stop");
  assert.equal(ev("exp_star", { rsvp_uplift_pct: 9 }).status, "stop"); // below 10 stops regardless of approvals
});
test("school: seats plus consent, transport, safeguarding", () => {
  const ok = { teacher_seats: 120, consent_approved: true, transport_approved: true, safeguarding_approved: true };
  assert.equal(ev("exp_school", ok).status, "scale");
  assert.equal(ev("exp_school", { ...ok, safeguarding_approved: false }).status, "stop");
  assert.equal(ev("exp_school", { ...ok, transport_approved: false }).status, "change");
  assert.equal(ev("exp_school", { ...ok, teacher_seats: 75 }).status, "change");
  assert.equal(ev("exp_school", { ...ok, teacher_seats: 49 }).status, "stop");
  assert.equal(ev("exp_school", { teacher_seats: 120 }).status, "awaiting_data");
});
test("comedy: RSVPs and cost", () => {
  assert.equal(ev("exp_comedy", { confirmed_rsvps: 130, cost_per_incremental_unit_inr: 30 }).status, "scale");
  assert.equal(ev("exp_comedy", { confirmed_rsvps: 130, cost_per_incremental_unit_inr: 36 }).status, "change");
  assert.equal(ev("exp_comedy", { confirmed_rsvps: 60, cost_per_incremental_unit_inr: 10 }).status, "change");
  assert.equal(ev("exp_comedy", { confirmed_rsvps: 59 }).status, "stop");
  assert.equal(ev("exp_comedy", { confirmed_rsvps: 130 }).status, "awaiting_data");
});
