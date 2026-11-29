-- Run in the Supabase SQL Editor AFTER migrations + CSV import. Every row must say PASS.
-- Expected values come from the original workbook (de-duplicated, external, admitted + verified).
with checks as (
  select 'raw rows: people' as check_name, (select count(*) from hist.people)::numeric as actual, 3685::numeric as expected
  union all select 'raw rows: daily_marketing', (select count(*) from hist.daily_marketing), 483
  union all select 'raw rows: registrations', (select count(*) from hist.registrations), 2840
  union all select 'raw rows: registration_history', (select count(*) from hist.registration_history), 5911
  union all select 'raw rows: check_ins', (select count(*) from hist.check_ins), 3390
  union all select 'raw rows: interest_engagement', (select count(*) from hist.interest_engagement), 11650
  union all select 'duplicates removed: daily_marketing', (select duplicate_rows from public.api_data_quality() where table_name='daily_marketing'), 2
  union all select 'duplicates removed: registration_history', (select duplicate_rows from public.api_data_quality() where table_name='registration_history'), 4
  union all select 'duplicates removed: check_ins', (select duplicate_rows from public.api_data_quality() where table_name='check_ins'), 20
  union all select 'external people identified', (select external_identified from public.api_historical_summary()), 3625
  union all select 'campaign-attributed identified', (select campaign_attributed_identified from public.api_historical_summary()), 3500
  union all select 'unique external registrants', (select unique_external_registrants from public.api_historical_summary()), 2800
  union all select 'distinct verified external attendees', (select verified_external_attendees from public.api_historical_summary()), 2050
  union all select 'campaign-attributed attendees', (select campaign_attributed_attendees from public.api_historical_summary()), 1925
  union all select 'walk-in attendees', (select walk_in_attendees from public.api_historical_summary()), 125
  union all select 'historical spend (INR)', (select historical_spend_inr from public.api_historical_summary()), 274000
  union all select 'spend per verified attendee (INR)', (select spend_per_verified_attendee_inr from public.api_historical_summary()), 133.66
  union all select 'campaign spend sums to total', (select sum(spend_inr) from public.api_funnel_by_campaign()), 274000
  union all select 'campaign attendees sum', (select sum(attended) from public.api_funnel_by_campaign()), 1925
  union all select 'Paid Social attended', (select attended from public.api_funnel_by_campaign() where campaign_id='C02'), 340
  union all select 'Campus Ambassadors attended', (select attended from public.api_funnel_by_campaign() where campaign_id='C01'), 390
  union all select 'revised target (visitors) on 2025-04-20', (select visitors_goal from public.api_targets_as_of(date '2025-04-20')), 2200
  union all select 'launch target (visitors) on 2025-01-31', (select visitors_goal from public.api_targets_as_of(date '2025-01-31')), 1800
  union all select 'Day 1 distinct attendees', (select distinct_verified_external from public.api_attendance_by_day() where day = date '2025-04-12'), 1430
  union all select 'Day 2 distinct attendees', (select distinct_verified_external from public.api_attendance_by_day() where day = date '2025-04-13'), 1345
  union all select 'attended both days', (select attended_both_days from public.api_attendance_overlap()), 725
  union all select 'no attendance leaks before event (as of 2025-04-11)', (select coalesce(sum(distinct_verified_external),0) from public.api_attendance_by_day(date '2025-04-11')), 0
)
select check_name, actual, expected, case when actual = expected then 'PASS' else 'FAIL' end as result from checks;

-- Security checks: run these as the anon role. They MUST error with "permission denied" / "does not exist".
-- set role anon;  select count(*) from hist.people;          -- expect: permission denied for schema hist
-- set role anon;  select * from analytics.people limit 1;     -- expect: permission denied for schema analytics
-- set role anon;  select * from public.api_historical_summary(); -- expect: one row of aggregates (allowed)
-- reset role;
