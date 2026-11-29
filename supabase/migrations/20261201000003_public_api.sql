-- 0003: the ONLY historical surface the browser and the Copilot can reach.
-- Every function returns aggregates (no names, no person IDs), reads the private hist/analytics schemas
-- through SECURITY DEFINER with a pinned empty search_path, and has execute granted explicitly.
-- "As of" semantics follow the dataset guide: a date means the END of that day (Asia/Kolkata wall time),
-- so cutoff = (date + 1) as a timestamp and every filter is "< cutoff". No later outcome leaks into an earlier snapshot.

-- ---------- 1. Summary (benchmarks) ----------
create or replace function public.api_historical_summary(p_asof date default date '2025-04-20')
returns table (
  external_identified bigint, campaign_attributed_identified bigint, unique_external_registrants bigint,
  verified_external_attendees bigint, campaign_attributed_attendees bigint, walk_in_attendees bigint,
  historical_spend_inr numeric, spend_per_verified_attendee_inr numeric)
language sql stable security definer set search_path = ''
as $$
  with cut as (select (p_asof + 1)::timestamp as t),
  ext as (select p.person_id, p.first_campaign_id from analytics.people p cross join cut
          where p.person_type = 'external' and p.first_seen_at < cut.t),
  att as (select distinct c.person_id from analytics.check_ins c cross join cut
          join ext e on e.person_id = c.person_id
          where c.result = 'admitted' and c.verification = 'verified' and c.occurred_at < cut.t),
  sp as (select coalesce(sum(d.marketing_spend_inr), 0) as s from analytics.daily_marketing d cross join cut
         where d.activity_date < cut.t)
  select
    (select count(*) from ext),
    (select count(*) from ext where first_campaign_id is not null),
    (select count(distinct r.person_id) from analytics.registrations r cross join cut
       join ext e on e.person_id = r.person_id where r.registered_at < cut.t),
    (select count(*) from att),
    (select count(*) from att a join ext e on e.person_id = a.person_id where e.first_campaign_id is not null),
    (select count(*) from att a join ext e on e.person_id = a.person_id where e.first_campaign_id is null),
    (select s from sp),
    round((select s from sp) / nullif((select count(*) from att), 0), 2)
$$;

-- ---------- 2. Data quality (raw vs de-duplicated) ----------
create or replace function public.api_data_quality()
returns table (table_name text, raw_rows bigint, deduped_rows bigint, duplicate_rows bigint)
language sql stable security definer set search_path = ''
as $$
  select 'daily_marketing'::text, (select count(*) from hist.daily_marketing), (select count(*) from analytics.daily_marketing),
         (select count(*) from hist.daily_marketing) - (select count(*) from analytics.daily_marketing)
  union all
  select 'registration_history', (select count(*) from hist.registration_history), (select count(*) from analytics.registration_history),
         (select count(*) from hist.registration_history) - (select count(*) from analytics.registration_history)
  union all
  select 'check_ins', (select count(*) from hist.check_ins), (select count(*) from analytics.check_ins),
         (select count(*) from hist.check_ins) - (select count(*) from analytics.check_ins)
$$;

-- ---------- 3. Targets in force on a date ----------
create or replace function public.api_targets_as_of(p_asof date default date '2025-04-20')
returns table (effective_at timestamp, identified_goal numeric, registration_goal numeric,
               visitors_goal numeric, marketing_budget_inr numeric, target_version text)
language sql stable security definer set search_path = ''
as $$
  select t.effective_at, t.identified_goal, t.registration_goal, t.visitors_goal, t.marketing_budget_inr, t.target_version
  from analytics.targets t
  where t.effective_at < (p_asof + 1)::timestamp
  order by t.effective_at desc
  limit 1
$$;

-- ---------- 4. Funnel by campaign (first-touch attribution) ----------
create or replace function public.api_funnel_by_campaign(p_asof date default date '2025-04-20')
returns table (
  campaign_id text, campaign_name text, owner_name text, spend_inr numeric,
  identified bigint, registered bigint, confirmed bigint, interested bigint, cancelled bigint, waitlisted bigint,
  attended bigint, show_up_rate numeric, spend_per_attendee_inr numeric)
language sql stable security definer set search_path = ''
as $$
  with cut as (select (p_asof + 1)::timestamp as t),
  ppl as (select p.person_id, p.first_campaign_id as cid from analytics.people p cross join cut
          where p.person_type = 'external' and p.first_campaign_id is not null and p.first_seen_at < cut.t),
  regs as (select r.registration_id, r.person_id from analytics.registrations r cross join cut where r.registered_at < cut.t),
  latest as (select distinct on (h.registration_id) h.registration_id, h.status
             from analytics.registration_history h cross join cut where h.effective_at < cut.t
             order by h.registration_id, h.effective_at desc),
  st as (select ppl.cid, ppl.person_id, l.status
         from regs join ppl on ppl.person_id = regs.person_id
         left join latest l on l.registration_id = regs.registration_id),
  att as (select distinct c.person_id from analytics.check_ins c cross join cut
          where c.result = 'admitted' and c.verification = 'verified' and c.occurred_at < cut.t)
  select b.campaign_id, b.campaign_name, b.owner_name, b.spend_inr, b.identified, b.registered, b.confirmed,
         b.interested, b.cancelled, b.waitlisted, b.attended,
         round(b.attended::numeric / nullif(b.registered, 0), 4),
         round(b.spend_inr / nullif(b.attended, 0), 2)
  from (
    select c.campaign_id, c.campaign_name, c.owner_name,
      coalesce((select sum(d.marketing_spend_inr) from analytics.daily_marketing d cross join cut
                where d.campaign_id = c.campaign_id and d.activity_date < cut.t), 0) as spend_inr,
      (select count(*) from ppl where ppl.cid = c.campaign_id) as identified,
      (select count(distinct st.person_id) from st where st.cid = c.campaign_id) as registered,
      (select count(distinct st.person_id) from st where st.cid = c.campaign_id and st.status = 'confirmed') as confirmed,
      (select count(distinct st.person_id) from st where st.cid = c.campaign_id and st.status = 'interested') as interested,
      (select count(distinct st.person_id) from st where st.cid = c.campaign_id and st.status = 'cancelled') as cancelled,
      (select count(distinct st.person_id) from st where st.cid = c.campaign_id and st.status = 'waitlisted') as waitlisted,
      (select count(*) from att join ppl on ppl.person_id = att.person_id where ppl.cid = c.campaign_id) as attended
    from analytics.campaigns c
  ) b
  order by b.campaign_id
$$;

-- ---------- 5. Daily series (cumulative) ----------
create or replace function public.api_daily_series(p_asof date default date '2025-04-20')
returns table (day date, new_identified bigint, new_registered bigint, daily_spend_inr numeric,
               cum_identified bigint, cum_registered bigint, cum_spend_inr numeric)
language sql stable security definer set search_path = ''
as $$
  with cut as (select (p_asof + 1)::timestamp as t),
  days as (select generate_series((select min(p.first_seen_at)::date from analytics.people p), p_asof, interval '1 day')::date as day),
  ident as (select p.first_seen_at::date as day, count(*) as n from analytics.people p cross join cut
            where p.person_type = 'external' and p.first_seen_at < cut.t group by 1),
  reg1 as (select r.person_id, min(r.registered_at)::date as day from analytics.registrations r cross join cut
           join analytics.people p on p.person_id = r.person_id
           where p.person_type = 'external' and r.registered_at < cut.t group by r.person_id),
  regd as (select day, count(*) as n from reg1 group by day),
  sp as (select d.activity_date::date as day, sum(d.marketing_spend_inr) as s from analytics.daily_marketing d cross join cut
         where d.activity_date < cut.t group by 1)
  select d.day, coalesce(i.n, 0)::bigint, coalesce(r.n, 0)::bigint, coalesce(s.s, 0),
         (sum(coalesce(i.n, 0)) over (order by d.day))::bigint,
         (sum(coalesce(r.n, 0)) over (order by d.day))::bigint,
         sum(coalesce(s.s, 0)) over (order by d.day)
  from days d
  left join ident i on i.day = d.day
  left join regd r on r.day = d.day
  left join sp s on s.day = d.day
  order by d.day
$$;

-- ---------- 6. Event-day attendance ----------
create or replace function public.api_attendance_by_day(p_asof date default date '2025-04-20')
returns table (day date, distinct_verified_external bigint, admission_events bigint)
language sql stable security definer set search_path = ''
as $$
  select c.occurred_at::date, count(distinct c.person_id), count(*)
  from analytics.check_ins c join analytics.people p on p.person_id = c.person_id
  where p.person_type = 'external' and c.result = 'admitted' and c.verification = 'verified'
    and c.occurred_at < (p_asof + 1)::timestamp
  group by 1 order by 1
$$;

create or replace function public.api_attendance_overlap(p_asof date default date '2025-04-20')
returns table (attended_one_day bigint, attended_both_days bigint, distinct_attendees bigint)
language sql stable security definer set search_path = ''
as $$
  with per as (
    select c.person_id, count(distinct c.occurred_at::date) as n_days
    from analytics.check_ins c join analytics.people p on p.person_id = c.person_id
    where p.person_type = 'external' and c.result = 'admitted' and c.verification = 'verified'
      and c.occurred_at < (p_asof + 1)::timestamp
    group by c.person_id)
  select count(*) filter (where n_days = 1), count(*) filter (where n_days >= 2), count(*) from per
$$;

-- Arrivals only: the historical data has admissions but NO exit events, so occupancy cannot be derived.
create or replace function public.api_arrivals_by_hour(p_asof date default date '2025-04-20')
returns table (day date, hour_of_day int, distinct_arrivals bigint)
language sql stable security definer set search_path = ''
as $$
  select c.occurred_at::date, extract(hour from c.occurred_at)::int, count(distinct c.person_id)
  from analytics.check_ins c join analytics.people p on p.person_id = c.person_id
  where p.person_type = 'external' and c.result = 'admitted' and c.verification = 'verified'
    and c.occurred_at < (p_asof + 1)::timestamp
  group by 1, 2 order by 1, 2
$$;

-- ---------- 7. Plan vs history: surfaces discrepancies WITHOUT changing the strategy ----------
create or replace function public.api_plan_vs_history()
returns table (check_key text, label text, plan_value numeric, history_value numeric, ratio numeric, severity text, note text)
language sql stable security definer set search_path = ''
as $$
  with h as (select * from public.api_historical_summary(date '2025-04-20')),
  att as (select max(distinct_verified_external) as busiest from public.api_attendance_by_day(date '2025-04-20')),
  ov as (select distinct_attendees from public.api_attendance_overlap(date '2025-04-20')),
  b as (select * from public.plan_funnel_scenarios where scenario = 'Base'),
  s as (select * from public.plan_funnel_scenarios where scenario = 'Stretch'),
  cmp as (select coalesce(sum(budget_inr), 0) as ideas_budget, coalesce(sum(net_attendee_lift), 0) as lift from public.plan_campaigns),
  cfg as (select (select value_num from public.plan_config where parameter = 'Marketing budget') as budget,
                 (select value_num from public.plan_config where parameter = 'Peak venue occupancy limit') as cap),
  grp as (select c.budget_inr / nullif(c.net_attendee_lift, 0) as plan_cost_per_seat,
                 (regexp_match(r.other_required_condition, 'cost_per_extra_paid_seat_inr <= ([0-9.]+)'))[1]::numeric as gate
          from public.plan_campaigns c join public.plan_experiment_rules r on r.campaign_id = c.campaign_id
          where c.campaign_id = 'cmp_group'),
  rice as (select coalesce(max(abs(rice_score - (eligible_reach * estimated_incremental_rate * confidence / nullif(effort_person_weeks, 0)))), 0) as max_diff
           from public.plan_campaigns)
  select 'regs_vs_history', 'Registrations: plan base vs 2025 actual',
         b.registrations::numeric, h.unique_external_registrants::numeric,
         round(b.registrations::numeric / nullif(h.unique_external_registrants, 0), 2),
         case when b.registrations::numeric / nullif(h.unique_external_registrants, 0) > 1.5 then 'warn' else 'ok' end,
         'Plan assumes the same INR 3L budget produces far more registrations than 2025 did.'
  from b, h
  union all
  select 'cost_per_reg_vs_history', 'Cost per registration (INR): plan base vs 2025',
         round(b.cost_per_registration_inr, 2), round(h.historical_spend_inr / nullif(h.unique_external_registrants, 0), 2),
         round(b.cost_per_registration_inr / nullif(h.historical_spend_inr / nullif(h.unique_external_registrants, 0), 0), 2),
         case when b.cost_per_registration_inr < 0.8 * (h.historical_spend_inr / nullif(h.unique_external_registrants, 0)) then 'warn' else 'ok' end,
         'Base is more than 20% cheaper per registration than history before any improvement.'
  from b, h
  union all
  select 'cost_per_attendee_vs_history', 'Cost per attendee (INR): plan base vs 2025',
         b.cost_per_attendee_inr, h.spend_per_verified_attendee_inr,
         round(b.cost_per_attendee_inr / nullif(h.spend_per_verified_attendee_inr, 0), 2),
         case when b.cost_per_attendee_inr < 0.8 * h.spend_per_verified_attendee_inr then 'warn' else 'ok' end,
         'Historical figure is spend / distinct verified external attendees.'
  from b, h
  union all
  select 'stretch_cost_per_attendee', 'Cost per attendee (INR): plan stretch vs 2025',
         s.cost_per_attendee_inr, h.spend_per_verified_attendee_inr,
         round(s.cost_per_attendee_inr / nullif(h.spend_per_verified_attendee_inr, 0), 2),
         case when s.cost_per_attendee_inr < 0.8 * h.spend_per_verified_attendee_inr then 'warn' else 'ok' end,
         'Stretch is conditional on the ideas succeeding.'
  from s, h
  union all
  select 'showup_vs_history', 'Registered-to-attended rate: plan base vs 2025 campaign-attributed',
         round(b.showup_rate, 4), round(h.campaign_attributed_attendees::numeric / nullif(h.unique_external_registrants, 0), 4),
         round(b.showup_rate / nullif(h.campaign_attributed_attendees::numeric / nullif(h.unique_external_registrants, 0), 0), 2),
         'info', 'Plan show-up is lower than 2025 (conservative on this one input).'
  from b, h
  union all
  select 'budget_additivity', 'INR committed if base spend AND idea spend are both real',
         cfg.budget + cmp.ideas_budget, cfg.budget,
         round((cfg.budget + cmp.ideas_budget) / nullif(cfg.budget, 0), 2),
         case when cfg.budget + cmp.ideas_budget > cfg.budget then 'warn' else 'ok' end,
         'Base funnel already uses the full cap and the five ideas allocate INR 260k of it. Attribution is unresolved: do not present +2,000 as additive or guaranteed.'
  from cfg, cmp
  union all
  select 'group_gate_vs_plan', 'Group pass: planned cost per extra seat vs scale gate (INR)',
         round(grp.plan_cost_per_seat, 2), grp.gate, round(grp.plan_cost_per_seat / nullif(grp.gate, 0), 2),
         case when grp.plan_cost_per_seat > grp.gate then 'warn' else 'ok' end,
         'Budget / planned lift exceeds the gate, so hitting plan exactly would not pass the cost condition.'
  from grp
  union all
  select 'capacity_turnover', 'Busiest-day load implied by stretch (people) vs peak occupancy limit',
         round(s.attendees / nullif(h2.ratio, 0), 0), cfg.cap, round((s.attendees / nullif(h2.ratio, 0)) / nullif(cfg.cap, 0), 2),
         case when s.attendees / nullif(h2.ratio, 0) > cfg.cap then 'warn' else 'ok' end,
         '2025 distinct attendees were this many times the busiest single day; applying that ratio to the stretch gives the implied busiest-day load. Concurrent occupancy itself cannot be derived (no exit events).'
  from s, cfg, (select ov.distinct_attendees::numeric / nullif(att.busiest, 0) as ratio from ov, att) h2
  union all
  select 'segment_shares_sum', 'Planned attendance shares sum to 100%',
         (select sum(planned_attendance_share_pct) from public.plan_segments), 100,
         round((select sum(planned_attendance_share_pct) from public.plan_segments) / 100, 2),
         case when (select sum(planned_attendance_share_pct) from public.plan_segments) = 100 then 'ok' else 'warn' end, null
  union all
  select 'rice_recompute', 'RICE scores recompute from their inputs (max absolute difference)',
         round(rice.max_diff, 4), 0, null, case when rice.max_diff < 0.05 then 'ok' else 'warn' end, null
  from rice
  union all
  select 'star_funding', 'National star: artist and production cost is outside the INR 40k allocation',
         null, null, null, 'info', 'Requires separate sponsor funding and approvals; cost per attendee excludes it.'
$$;

-- ---------- grants (explicit; never rely on project defaults) ----------
do $$
declare f text;
begin
  foreach f in array array[
    'api_historical_summary(date)', 'api_data_quality()', 'api_targets_as_of(date)', 'api_funnel_by_campaign(date)',
    'api_daily_series(date)', 'api_attendance_by_day(date)', 'api_attendance_overlap(date)', 'api_arrivals_by_hour(date)',
    'api_plan_vs_history()'] loop
    execute format('revoke execute on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated, service_role', f);
  end loop;
end $$;
