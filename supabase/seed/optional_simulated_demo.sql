-- OPTIONAL. Run only if you want the Experiment Center to show something before real observations exist.
-- Every row is labelled data_class = 'simulated_demo'. These are NOT results: they exist to demonstrate the gate logic.
-- Remove them any time:  delete from public.plan_experiment_observations where data_class = 'simulated_demo';
insert into public.plan_experiment_observations
  (experiment_id, observed_at, eligible_test_sample, eligible_control_sample, relative_lift_pct, cost_per_incremental_unit_inr, teams, finalist_confirmation_pct, notes, data_class)
values
  ('exp_group',    date '2026-03-02', 240, 236, 17, 36, null, null, 'SIMULATED: passes both gates on an adequate sample -> scale', 'simulated_demo'),
  ('exp_showdown', date '2026-03-02', null, null, null, null, 22, null, 'SIMULATED: 22 eligible teams -> change', 'simulated_demo');
insert into public.plan_experiment_observations
  (experiment_id, observed_at, rsvp_uplift_pct, sponsor_approved, external_entry_approved, notes, data_class)
values ('exp_star', date '2026-03-09', 28, true, null, 'SIMULATED: uplift passes but external-entry approval not yet recorded -> awaiting_data', 'simulated_demo');
insert into public.plan_experiment_observations
  (experiment_id, observed_at, teacher_seats, consent_approved, transport_approved, safeguarding_approved, notes, data_class)
values ('exp_school', date '2026-03-09', 80, true, true, true, 'SIMULATED: 80 seats with approvals -> change', 'simulated_demo');
-- exp_comedy is deliberately left without an observation, so the app shows awaiting_data.
