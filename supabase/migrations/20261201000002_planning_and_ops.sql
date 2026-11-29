-- 0002: planning environment (New Delhi next edition) + operations tables.
-- PLAN ROWS ARE ASSUMPTIONS / FORECASTS, never historical actuals. data_class says which.
-- Observation, task, decision, weekly-metric and venue tables start EMPTY by design.

create table if not exists public.plan_config (
  parameter text primary key, value text not null, value_num numeric, unit text, evidence_class text not null);
create table if not exists public.plan_segments (
  segment_id text primary key, age_band text, segment text, priority_rank int, priority text,
  estimated_total_population bigint, planned_attendance_share_pct numeric, motivation text, data_class text not null);
create table if not exists public.plan_funnel_scenarios (
  scenario text primary key, unique_reach bigint, registration_rate numeric, registrations bigint, showup_rate numeric,
  attendees bigint, budget_inr numeric, cost_per_registration_inr numeric, cost_per_attendee_inr numeric,
  reach_to_attendance_rate numeric, data_class text not null);
create table if not exists public.plan_funnel_by_segment (
  segment_id text primary key references public.plan_segments(segment_id), planned_unique_reach bigint,
  registration_rate numeric, planned_registrations bigint, showup_rate numeric, planned_attendees bigint, data_class text not null);
create table if not exists public.plan_campaigns (
  campaign_id text primary key, rank int not null, campaign text not null, concept text, target_segment text,
  budget_inr numeric not null, eligible_reach bigint, estimated_incremental_rate numeric, net_attendee_lift numeric,
  confidence numeric, effort_person_weeks numeric, rice_score numeric, owner_role text, execution_window text,
  checkpoint_week text, dependency text, data_class text not null,
  status text not null default 'planned' check (status in ('planned','testing','scaling','changed','stopped','done')),
  owner_name text, notes text, updated_at timestamptz not null default now());
create table if not exists public.plan_experiment_rules (
  experiment_id text primary key, campaign_id text not null references public.plan_campaigns(campaign_id),
  checkpoint text, metric_key text, operator text, threshold_value numeric, unit text,
  other_required_condition text, change_or_stop_rule text, data_class text not null);

-- Observations: must be explicitly labelled observed or simulated_demo. Columns beyond the CSV template
-- (safeguarding_approved, finalist_confirmation_pct) exist because the deck's gates need them.
create table if not exists public.plan_experiment_observations (
  obs_id uuid primary key default gen_random_uuid(),
  experiment_id text not null references public.plan_experiment_rules(experiment_id),
  observed_at date not null,
  eligible_test_sample int, eligible_control_sample int, relative_lift_pct numeric,
  cost_per_incremental_unit_inr numeric, teams int, rsvp_uplift_pct numeric,
  sponsor_approved boolean, external_entry_approved boolean, teacher_seats int,
  consent_approved boolean, transport_approved boolean, safeguarding_approved boolean,
  finalist_confirmation_pct numeric, confirmed_rsvps int, notes text,
  data_class text not null check (data_class in ('observed','simulated_demo')),
  created_by uuid default auth.uid(), created_at timestamptz not null default now());
create table if not exists public.plan_weekly_metrics (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.plan_campaigns(campaign_id), week int not null,
  reach bigint, clicks bigint, registrations bigint, confirmed_rsvps bigint, marketing_spend_inr numeric,
  verified_unique_attendees bigint,
  data_class text not null check (data_class in ('observed','simulated_demo')),
  created_by uuid default auth.uid(), created_at timestamptz not null default now(),
  unique (campaign_id, week, data_class));
create table if not exists public.plan_venue_ops (
  id uuid primary key default gen_random_uuid(), day int, timeslot text, admissions int, exits int,
  current_occupancy int, unique_external_persons int,
  data_class text not null check (data_class in ('observed','simulated_demo')),
  created_at timestamptz not null default now());
create table if not exists public.plan_decisions (
  decision_id uuid primary key default gen_random_uuid(),
  campaign_id text references public.plan_campaigns(campaign_id), experiment_id text references public.plan_experiment_rules(experiment_id),
  recommendation text not null, supporting_metric_snapshot jsonb, confidence text,
  human_approval text not null default 'proposed' check (human_approval in ('proposed','approved','rejected')),
  approved_by uuid, approved_at timestamptz, task_id uuid, data_class text not null default 'user_entered',
  created_at timestamptz not null default now());
create table if not exists public.plan_tasks (
  task_id uuid primary key default gen_random_uuid(),
  campaign_id text references public.plan_campaigns(campaign_id), task_name text not null, owner text,
  due_week int, due_date date,
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done')),
  source_decision_id uuid references public.plan_decisions(decision_id),
  data_class text not null default 'user_entered' check (data_class in ('user_entered','copilot_approved','simulated_demo')),
  created_by uuid default auth.uid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now());

-- Copilot write proposals: created server-side only; executed only after the user confirms.
create table if not exists public.copilot_proposals (
  proposal_id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  created_by uuid, mode text, tool text not null, args jsonb not null, summary text, evidence jsonb,
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired')),
  resolved_at timestamptz, resolved_by uuid, result jsonb);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  actor uuid, action text, table_name text, row_pk text, old_row jsonb, new_row jsonb);

-- ---- triggers: updated_at + audit trail on every editable table
create or replace function public.tg_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create or replace function public.tg_audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare pk text := tg_argv[0];
begin
  if tg_op = 'DELETE' then
    insert into public.audit_log(actor, action, table_name, row_pk, old_row) values (auth.uid(), tg_op, tg_table_name, to_jsonb(old)->>pk, to_jsonb(old));
    return old;
  elsif tg_op = 'UPDATE' then
    insert into public.audit_log(actor, action, table_name, row_pk, old_row, new_row) values (auth.uid(), tg_op, tg_table_name, to_jsonb(new)->>pk, to_jsonb(old), to_jsonb(new));
    return new;
  else
    insert into public.audit_log(actor, action, table_name, row_pk, new_row) values (auth.uid(), tg_op, tg_table_name, to_jsonb(new)->>pk, to_jsonb(new));
    return new;
  end if;
end $$;
revoke execute on function public.tg_audit() from public, anon, authenticated;
revoke execute on function public.tg_touch() from public, anon, authenticated;

drop trigger if exists touch_tasks on public.plan_tasks;
create trigger touch_tasks before update on public.plan_tasks for each row execute function public.tg_touch();
drop trigger if exists touch_campaigns on public.plan_campaigns;
create trigger touch_campaigns before update on public.plan_campaigns for each row execute function public.tg_touch();
drop trigger if exists audit_tasks on public.plan_tasks;
create trigger audit_tasks after insert or update or delete on public.plan_tasks for each row execute function public.tg_audit('task_id');
drop trigger if exists audit_campaigns on public.plan_campaigns;
create trigger audit_campaigns after update on public.plan_campaigns for each row execute function public.tg_audit('campaign_id');
drop trigger if exists audit_config on public.plan_config;
create trigger audit_config after update on public.plan_config for each row execute function public.tg_audit('parameter');
drop trigger if exists audit_obs on public.plan_experiment_observations;
create trigger audit_obs after insert or update or delete on public.plan_experiment_observations for each row execute function public.tg_audit('obs_id');
drop trigger if exists audit_decisions on public.plan_decisions;
create trigger audit_decisions after insert or update on public.plan_decisions for each row execute function public.tg_audit('decision_id');

-- ---- Row level security + explicit grants (do not rely on project defaults)
do $$
declare t text;
begin
  foreach t in array array['plan_config','plan_segments','plan_funnel_scenarios','plan_funnel_by_segment','plan_campaigns',
    'plan_experiment_rules','plan_experiment_observations','plan_weekly_metrics','plan_venue_ops','plan_decisions','plan_tasks',
    'copilot_proposals','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Planning tables hold assumptions and aggregates only (no person records): readable by everyone.
do $$
declare t text;
begin
  foreach t in array array['plan_config','plan_segments','plan_funnel_scenarios','plan_funnel_by_segment','plan_campaigns',
    'plan_experiment_rules','plan_experiment_observations','plan_weekly_metrics','plan_venue_ops','plan_decisions','plan_tasks','audit_log'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('drop policy if exists %I on public.%I', t||'_read', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t||'_read', t);
  end loop;
end $$;

-- Writes need a signed-in session (enable Anonymous sign-ins so reviewers need no account).
do $$
declare t text;
begin
  foreach t in array array['plan_experiment_observations','plan_weekly_metrics','plan_venue_ops','plan_decisions','plan_tasks'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t||'_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (true) with check (true)', t||'_write', t);
  end loop;
end $$;
-- Config and campaigns: editable (budgets, status, owner) but never insertable/deletable from the client.
grant update on public.plan_campaigns to authenticated;
drop policy if exists plan_campaigns_update on public.plan_campaigns;
create policy plan_campaigns_update on public.plan_campaigns for update to authenticated using (true) with check (true);
grant update (value, value_num) on public.plan_config to authenticated;
drop policy if exists plan_config_update on public.plan_config;
create policy plan_config_update on public.plan_config for update to authenticated using (true) with check (true);
-- copilot_proposals: owner can read their own; only the Edge Function (service role) writes.
grant select on public.copilot_proposals to authenticated;
drop policy if exists proposals_read_own on public.copilot_proposals;
create policy proposals_read_own on public.copilot_proposals for select to authenticated using (created_by = auth.uid());

-- ---- SEED: configuration and assumptions only (generated from the planning CSV package)
insert into public.plan_config (parameter, value, value_num, unit, evidence_class) values
('Location', 'New Delhi / DU North Campus', null, 'area', 'Proposed'),
('Total population', '30000000', 30000000, 'people', 'Assumption'),
('TAM eligible age share', '0.62', 0.62, 'fraction', 'Assumption'),
('TAM', '18600000', 18600000, 'people', 'Calculated assumption'),
('SAM reachable interested share', '0.2', 0.2, 'fraction', 'Assumption'),
('SAM', '3720000', 3720000, 'people', 'Calculated assumption'),
('Base attendance target', '4000', 4000, 'unique people', 'Forecast'),
('Stretch attendance target', '6000', 6000, 'unique people', 'Forecast'),
('Marketing budget', '300000', 300000, 'INR', 'Planning constraint'),
('Reserve', '40000', 40000, 'INR', 'Planning constraint'),
('Marketing duration', '8', 8, 'weeks', 'Planning constraint'),
('Festival duration', '2', 2, 'days', 'Planning constraint'),
('Peak venue occupancy limit', '3500', 3500, 'people', 'Unverified assumption'),
('Estimated 2-day attendance ceiling', '7000', 7000, 'unique people', 'Unverified assumption'),
('Core marketing team', '20', 20, 'people', 'Planning assumption'),
('Campus ambassadors', '100', 100, 'people', 'Planning assumption'),
('Target institutions', '50+', null, 'institutions', 'Planning assumption')
on conflict do nothing;
insert into public.plan_segments (segment_id, age_band, segment, priority_rank, priority, estimated_total_population, planned_attendance_share_pct, motivation, data_class) values
('seg_school', '15-19', 'School students', 2, 'High', 2700000, 25, 'Campus excitement; consent and travel barriers', 'Assumption'),
('seg_college', '20-24', 'College students', 1, 'Highest', 3000000, 45, 'Peers, competitions, concerts', 'Assumption'),
('seg_young_prof', '25-29', 'Young professionals', 2, 'High', 3000000, 20, 'Weekend escape and social experiences', 'Assumption'),
('seg_adults', '30-39', 'Working adults', 4, 'Medium', 4800000, 7, 'Leisure and culture', 'Assumption'),
('seg_mature', '40-55', 'Mature adults', 5, 'Low', 5100000, 3, 'Performances and family outings', 'Assumption')
on conflict do nothing;
insert into public.plan_funnel_scenarios (scenario, unique_reach, registration_rate, registrations, showup_rate, attendees, budget_inr, cost_per_registration_inr, cost_per_attendee_inr, reach_to_attendance_rate, data_class) values
('Base', 140000, 0.0532857142857142, 7460, 0.5361930294906166, 4000, 300000, 40.21447721179624, 75, 0.0285714285714285, 'Forecast assumption'),
('Stretch', 180000, 0.0625, 11250, 0.5333333333333333, 6000, 300000, 26.666666666666668, 50, 0.0333333333333333, 'Conditional forecast')
on conflict do nothing;
insert into public.plan_funnel_by_segment (segment_id, planned_unique_reach, registration_rate, planned_registrations, showup_rate, planned_attendees, data_class) values
('seg_school', 25000, 0.08, 2000, 0.5, 1000, 'Base-case forecast'),
('seg_college', 40000, 0.075, 3000, 0.6, 1800, 'Base-case forecast'),
('seg_young_prof', 40000, 0.04, 1600, 0.5, 800, 'Base-case forecast'),
('seg_adults', 20000, 0.028, 560, 0.5, 280, 'Base-case forecast'),
('seg_mature', 15000, 0.02, 300, 0.4, 120, 'Base-case forecast')
on conflict do nothing;
insert into public.plan_campaigns (campaign_id, rank, campaign, concept, target_segment, budget_inr, eligible_reach, estimated_incremental_rate, net_attendee_lift, confidence, effort_person_weeks, rice_score, owner_role, execution_window, checkpoint_week, dependency, data_class) values
('cmp_group', 1, 'Discounted large-group passes', 'Group of 6+ below solo price', 'College', 85000, 4000, 0.175, 700, 0.85, 2, 297.5, 'Growth & Pricing', 'W1-2 test / W3-8 scale', 'W2', 'Discount cost included in allocation', 'Forecast assumption'),
('cmp_showdown', 2, 'Inter-college showdown', 'Online dance and band qualifiers; live finals', 'College', 75000, 2400, 0.2, 480, 0.8, 2, 192, 'Campus Ambassadors', 'W1-2 recruit / W3-6 qualify / W8 finals', 'W2', 'Judges and final stage', 'Forecast assumption'),
('cmp_star', 3, 'Sponsor-backed national star', 'Finale performer with cross-age appeal', 'College and young professionals', 40000, 3800, 0.1, 380, 0.45, 2.5, 68.4, 'Partnerships & Ops', 'W1-3 secure / W4-8 promote', 'W3', 'Signed sponsor coverage and external entry approval', 'Conditional forecast'),
('cmp_school', 4, 'School-to-campus morning', 'Class X-XII quiz/showcase with teachers', 'School', 35000, 1350, 0.2, 270, 0.7, 3, 63, 'Outreach Team', 'W1-3 pilot / W4-7 confirm / W8 host', 'W3', 'Consent, transport and safeguarding', 'Forecast assumption'),
('cmp_comedy', 5, 'Comedy and food trail', 'Comedy set with food trail', 'Young professionals', 25000, 850, 0.2, 170, 0.6, 2, 51, 'Programming', 'W4-6 test / W7 confirm / W8 host', 'W6', 'Shared stage and vendors', 'Forecast assumption')
on conflict do nothing;
insert into public.plan_experiment_rules (experiment_id, campaign_id, checkpoint, metric_key, operator, threshold_value, unit, other_required_condition, change_or_stop_rule, data_class) values
('exp_group', 'cmp_group', 'W2', 'relative_booking_lift_pct', '>=', 15, 'percent', 'cost_per_extra_paid_seat_inr <= 40; >=200 eligible per arm', 'Change if positive but scale gate missed; stop if lift <=0', 'Planned rule'),
('exp_showdown', 'cmp_showdown', 'W2', 'eligible_team_entries', '>=', 30, 'teams', 'At W6 >=75% finalist confirmation', 'Change 15-29; stop below 15', 'Planned rule'),
('exp_star', 'cmp_star', 'W3', 'rsvp_uplift_pct', '>=', 25, 'percent', 'Sponsor coverage signed AND external entry approved', 'Change 10-<25 if both approvals; stop <10 or either missing', 'Planned rule'),
('exp_school', 'cmp_school', 'W3', 'teacher_confirmed_seats', '>=', 100, 'seats', 'Consent, transport and safeguarding approved', 'Change 50-99; stop <50 or safeguarding unresolved', 'Planned rule'),
('exp_comedy', 'cmp_comedy', 'W6', 'confirmed_rsvps', '>=', 120, 'RSVPs', 'cost_per_confirmed_rsvp_inr <=35', 'Change >=60 with a missed scale gate; stop paid promotion <60', 'Planned rule')
on conflict do nothing;
