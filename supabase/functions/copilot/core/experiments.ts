// Pure evaluation of the deck's experiment decision rules. No database, no network.
// Statuses: scale | change | stop | awaiting_data. A missing required input is NEVER treated as a pass or a fail.
export type Status = "scale" | "change" | "stop" | "awaiting_data";

export interface Observation {
  eligible_test_sample?: number | null; eligible_control_sample?: number | null;
  relative_lift_pct?: number | null; cost_per_incremental_unit_inr?: number | null;
  teams?: number | null; finalist_confirmation_pct?: number | null;
  rsvp_uplift_pct?: number | null; sponsor_approved?: boolean | null; external_entry_approved?: boolean | null;
  teacher_seats?: number | null; consent_approved?: boolean | null; transport_approved?: boolean | null;
  safeguarding_approved?: boolean | null; confirmed_rsvps?: number | null;
  data_class?: string; observed_at?: string;
}
export interface Evaluation { experiment_id: string; status: Status; reasons: string[]; missing: string[]; checks: { name: string; value: unknown; required: string; pass: boolean | null }[]; data_class?: string }

const has = (v: unknown) => v !== null && v !== undefined;
const chk = (name: string, value: unknown, required: string, pass: boolean | null) => ({ name, value: has(value) ? value : null, required, pass });

export function evaluateExperiment(experimentId: string, o: Observation | null | undefined): Evaluation {
  const out = (status: Status, reasons: string[], missing: string[], checks: Evaluation["checks"]): Evaluation =>
    ({ experiment_id: experimentId, status, reasons, missing, checks, ...(o?.data_class ? { data_class: o.data_class } : {}) });
  if (!o) return out("awaiting_data", ["No observation has been recorded yet."], ["any observation"], []);

  switch (experimentId) {
    case "exp_group": { // scale: lift >= 15% AND cost per extra paid seat <= 40 AND >=200 eligible per arm
      const missing: string[] = [];
      if (!has(o.eligible_test_sample)) missing.push("eligible_test_sample");
      if (!has(o.eligible_control_sample)) missing.push("eligible_control_sample");
      if (!has(o.relative_lift_pct)) missing.push("relative_lift_pct");
      const sampleOk = has(o.eligible_test_sample) && has(o.eligible_control_sample) ? (o.eligible_test_sample! >= 200 && o.eligible_control_sample! >= 200) : null;
      const checks = [
        chk("sample per arm", `${o.eligible_test_sample ?? "?"} test / ${o.eligible_control_sample ?? "?"} control`, ">= 200 each", sampleOk),
        chk("relative booking lift %", o.relative_lift_pct, ">= 15", has(o.relative_lift_pct) ? o.relative_lift_pct! >= 15 : null),
        chk("cost per extra paid seat INR", o.cost_per_incremental_unit_inr, "<= 40", has(o.cost_per_incremental_unit_inr) ? o.cost_per_incremental_unit_inr! <= 40 : null),
      ];
      if (missing.length) return out("awaiting_data", ["Required inputs are missing."], missing, checks);
      if (sampleOk === false) return out("awaiting_data", ["Sample is below 200 eligible visitors in at least one arm: the lift cannot be trusted yet."], ["more eligible visitors per arm"], checks);
      if (o.relative_lift_pct! <= 0) return out("stop", ["Lift is zero or negative."], [], checks);
      if (!has(o.cost_per_incremental_unit_inr)) return out("awaiting_data", ["Lift is positive but cost per extra paid seat is not recorded."], ["cost_per_incremental_unit_inr"], checks);
      if (o.relative_lift_pct! >= 15 && o.cost_per_incremental_unit_inr! <= 40) return out("scale", ["Both the lift gate and the cost gate pass on an adequate sample."], [], checks);
      return out("change", ["Lift is positive but at least one scale gate is missed."], [], checks);
    }
    case "exp_showdown": { // scale >=30 teams; change 15-29; stop <15; retained formats need >=75% finalist confirmation at W6
      if (!has(o.teams)) return out("awaiting_data", ["Eligible team entries not recorded."], ["teams"], [chk("eligible teams", null, ">= 30", null)]);
      const checks = [chk("eligible team entries", o.teams, ">= 30 scale, 15-29 change, < 15 stop", o.teams! >= 30),
                      chk("finalist confirmation % (W6)", o.finalist_confirmation_pct, ">= 75 for retained formats", has(o.finalist_confirmation_pct) ? o.finalist_confirmation_pct! >= 75 : null)];
      if (o.teams! < 15) return out("stop", ["Fewer than 15 eligible teams."], [], checks);
      if (o.teams! < 30) return out("change", ["15-29 eligible teams: revise the format."], [], checks);
      return out("scale", ["30 or more eligible teams." + (has(o.finalist_confirmation_pct) ? "" : " Finalist confirmation (needed at W6) is not yet recorded.")], has(o.finalist_confirmation_pct) ? [] : ["finalist_confirmation_pct (by W6)"], checks);
    }
    case "exp_star": { // scale: uplift >=25 AND sponsor signed AND external entry approved; change 10-<25 with both; stop <10 or either approval refused
      const missing: string[] = [];
      if (!has(o.rsvp_uplift_pct)) missing.push("rsvp_uplift_pct");
      if (!has(o.sponsor_approved)) missing.push("sponsor_approved");
      if (!has(o.external_entry_approved)) missing.push("external_entry_approved");
      const checks = [chk("RSVP uplift %", o.rsvp_uplift_pct, ">= 25 scale, 10-<25 change, < 10 stop", has(o.rsvp_uplift_pct) ? o.rsvp_uplift_pct! >= 25 : null),
                      chk("sponsor coverage signed", o.sponsor_approved, "true", has(o.sponsor_approved) ? !!o.sponsor_approved : null),
                      chk("external entry approved", o.external_entry_approved, "true", has(o.external_entry_approved) ? !!o.external_entry_approved : null)];
      if (o.sponsor_approved === false || o.external_entry_approved === false) return out("stop", ["A required approval was refused: do not book."], missing, checks);
      if (has(o.rsvp_uplift_pct) && o.rsvp_uplift_pct! < 10) return out("stop", ["RSVP uplift is below 10%."], missing, checks);
      if (missing.length) return out("awaiting_data", ["Required inputs or approvals are not yet recorded; do not book until they are."], missing, checks);
      if (o.rsvp_uplift_pct! >= 25) return out("scale", ["Uplift gate passes and both approvals are in place."], [], checks);
      return out("change", ["Uplift is 10-<25% with both approvals: revise the offer."], [], checks);
    }
    case "exp_school": { // scale: >=100 teacher-confirmed seats AND consent+transport+safeguarding; change 50-99; stop <50 or safeguarding unresolved
      const missing: string[] = [];
      if (!has(o.teacher_seats)) missing.push("teacher_seats");
      for (const k of ["consent_approved", "transport_approved", "safeguarding_approved"] as const) if (!has(o[k])) missing.push(k);
      const checks = [chk("teacher-confirmed seats", o.teacher_seats, ">= 100 scale, 50-99 change, < 50 stop", has(o.teacher_seats) ? o.teacher_seats! >= 100 : null),
                      chk("consent approved", o.consent_approved, "true", has(o.consent_approved) ? !!o.consent_approved : null),
                      chk("transport approved", o.transport_approved, "true", has(o.transport_approved) ? !!o.transport_approved : null),
                      chk("safeguarding approved", o.safeguarding_approved, "true", has(o.safeguarding_approved) ? !!o.safeguarding_approved : null)];
      if (o.safeguarding_approved === false) return out("stop", ["Safeguarding is unresolved: do not run this with students."], missing, checks);
      if (has(o.teacher_seats) && o.teacher_seats! < 50) return out("stop", ["Fewer than 50 teacher-confirmed seats."], missing, checks);
      if (missing.length) return out("awaiting_data", ["Seats or approvals are not yet recorded."], missing, checks);
      if (o.teacher_seats! >= 100 && o.consent_approved && o.transport_approved && o.safeguarding_approved) return out("scale", ["100+ seats with consent, transport and safeguarding all approved."], [], checks);
      return out("change", ["Seats are 50-99, or consent/transport is not yet approved: revise before scaling."], [], checks);
    }
    case "exp_comedy": { // scale: >=120 confirmed RSVPs AND <= INR 35 each; change >=60 with a missed gate; stop paid promotion <60
      const missing: string[] = [];
      if (!has(o.confirmed_rsvps)) missing.push("confirmed_rsvps");
      const checks = [chk("confirmed RSVPs", o.confirmed_rsvps, ">= 120 scale, 60-119 change, < 60 stop paid promotion", has(o.confirmed_rsvps) ? o.confirmed_rsvps! >= 120 : null),
                      chk("cost per confirmed RSVP INR", o.cost_per_incremental_unit_inr, "<= 35", has(o.cost_per_incremental_unit_inr) ? o.cost_per_incremental_unit_inr! <= 35 : null)];
      if (missing.length) return out("awaiting_data", ["Confirmed RSVPs not recorded."], missing, checks);
      if (o.confirmed_rsvps! < 60) return out("stop", ["Fewer than 60 confirmed RSVPs: stop paid promotion."], [], checks);
      if (!has(o.cost_per_incremental_unit_inr)) return out("awaiting_data", ["Cost per confirmed RSVP is not recorded."], ["cost_per_incremental_unit_inr"], checks);
      if (o.confirmed_rsvps! >= 120 && o.cost_per_incremental_unit_inr! <= 35) return out("scale", ["Both gates pass: scale modestly."], [], checks);
      return out("change", ["At least 60 RSVPs but a scale gate is missed."], [], checks);
    }
    default:
      return out("awaiting_data", [`No evaluation logic exists for ${experimentId}.`], ["rule definition"], []);
  }
}
