-- 0001: private historical staging + typed, de-duplicated views.
-- Everything here lives in schemas that are NOT exposed by the Supabase Data API.
-- Raw tables stay text-first and unmodified; typing/dedup happens in analytics.* views.
create schema if not exists hist;
create schema if not exists analytics;
revoke all on schema hist from public, anon, authenticated;
revoke all on schema analytics from public, anon, authenticated;

create table if not exists hist.read_me (
  "topic" text,
  "description" text
);
alter table hist.read_me enable row level security;

create table if not exists hist.field_guide (
  "source_table" text,
  "field" text,
  "data_type" text,
  "meaning" text
);
alter table hist.field_guide enable row level security;

create table if not exists hist.event (
  "event_name" text,
  "history_start" text,
  "history_end" text,
  "event_starts_at" text,
  "event_ends_at" text,
  "timezone" text,
  "currency" text,
  "fictional" text
);
alter table hist.event enable row level security;

create table if not exists hist.targets (
  "effective_at" text,
  "identified_external_people_goal" text,
  "registration_goal" text,
  "unique_external_visitors_goal" text,
  "marketing_budget_inr" text,
  "target_version" text
);
alter table hist.targets enable row level security;

create table if not exists hist.campaigns (
  "campaign_name" text,
  "channel" text,
  "target_audience" text,
  "objective" text,
  "owner_name" text,
  "created_at" text,
  "planned_start_at" text,
  "planned_end_at" text,
  "campaign_id" text,
  "owner_id" text
);
alter table hist.campaigns enable row level security;

create table if not exists hist.people (
  "person_name" text,
  "person_type" text,
  "first_seen_at" text,
  "first_touch_source" text,
  "first_campaign_name" text,
  "owner_name" text,
  "person_id" text,
  "first_campaign_id" text,
  "owner_id" text
);
alter table hist.people enable row level security;

create table if not exists hist.daily_marketing (
  "campaign_name" text,
  "owner_name" text,
  "activity_date" text,
  "impressions" text,
  "clicks" text,
  "reported_reach" text,
  "landing_page_sessions" text,
  "registration_starts" text,
  "marketing_spend_inr" text,
  "platform" text,
  "activity_id" text,
  "campaign_id" text,
  "owner_id" text
);
alter table hist.daily_marketing enable row level security;

create table if not exists hist.interest_engagement (
  "person_name" text,
  "campaign_name" text,
  "owner_name" text,
  "occurred_at" text,
  "event_type" text,
  "detail" text,
  "interaction_id" text,
  "person_id" text,
  "campaign_id" text,
  "owner_id" text
);
alter table hist.interest_engagement enable row level security;

create table if not exists hist.registrations (
  "person_name" text,
  "campaign_name" text,
  "owner_name" text,
  "registered_at" text,
  "registration_id" text,
  "person_id" text,
  "campaign_id" text,
  "owner_id" text
);
alter table hist.registrations enable row level security;

create table if not exists hist.registration_history (
  "person_name" text,
  "campaign_name" text,
  "owner_name" text,
  "effective_at" text,
  "status" text,
  "history_id" text,
  "registration_id" text,
  "person_id" text,
  "campaign_id" text,
  "owner_id" text
);
alter table hist.registration_history enable row level security;

create table if not exists hist.check_ins (
  "person_name" text,
  "campaign_name" text,
  "owner_name" text,
  "occurred_at" text,
  "result" text,
  "verification" text,
  "source" text,
  "event_id" text,
  "person_id" text,
  "registration_id" text,
  "campaign_id" text,
  "owner_id" text
);
alter table hist.check_ins enable row level security;

revoke all on all tables in schema hist from public, anon, authenticated;

-- Excel serial -> wall-clock timestamp (Asia/Kolkata wall time; source stamps carry +05:30).
-- Rounded to whole seconds to remove floating point fuzz (e.g. 09:59:59.999999).
create or replace function analytics.xl_ts(serial text) returns timestamp
language sql immutable as $$
  select case when nullif(btrim(serial), '') is null then null
              else timestamp '1899-12-30' + make_interval(secs => round(serial::numeric * 86400)::double precision) end
$$;

create or replace view analytics.event as
select event_name, analytics.xl_ts(history_start) as history_start, analytics.xl_ts(history_end) as history_end,
       analytics.xl_ts(event_starts_at) as event_starts_at, analytics.xl_ts(event_ends_at) as event_ends_at,
       timezone, currency, fictional
from hist.event;

create or replace view analytics.targets as
select analytics.xl_ts(effective_at) as effective_at,
       nullif(identified_external_people_goal, '')::numeric as identified_goal,
       nullif(registration_goal, '')::numeric as registration_goal,
       nullif(unique_external_visitors_goal, '')::numeric as visitors_goal,
       nullif(marketing_budget_inr, '')::numeric as marketing_budget_inr,
       target_version
from hist.targets;

create or replace view analytics.campaigns as
select nullif(campaign_id, '') as campaign_id, campaign_name, channel, target_audience, objective,
       owner_name, nullif(owner_id, '') as owner_id,
       analytics.xl_ts(created_at) as created_at, analytics.xl_ts(planned_start_at) as planned_start_at,
       analytics.xl_ts(planned_end_at) as planned_end_at
from hist.campaigns;

create or replace view analytics.people as
select nullif(person_id, '') as person_id, person_name, person_type,
       analytics.xl_ts(first_seen_at) as first_seen_at, first_touch_source,
       nullif(first_campaign_id, '') as first_campaign_id, first_campaign_name,
       nullif(owner_id, '') as owner_id
from hist.people;

-- Exact duplicate rows share the stable ID (verified: no conflicting duplicates), so DISTINCT ON is safe.
create or replace view analytics.daily_marketing as
select distinct on (activity_id)
       activity_id, nullif(campaign_id, '') as campaign_id, campaign_name, owner_name,
       analytics.xl_ts(activity_date) as activity_date,
       nullif(impressions, '')::numeric as impressions, nullif(clicks, '')::numeric as clicks,
       nullif(reported_reach, '')::numeric as reported_reach,
       nullif(landing_page_sessions, '')::numeric as landing_page_sessions,
       nullif(registration_starts, '')::numeric as registration_starts,
       nullif(marketing_spend_inr, '')::numeric as marketing_spend_inr, platform
from hist.daily_marketing
order by activity_id;

create or replace view analytics.registrations as
select registration_id, nullif(person_id, '') as person_id, nullif(campaign_id, '') as campaign_id,
       analytics.xl_ts(registered_at) as registered_at
from hist.registrations;

create or replace view analytics.registration_history as
select distinct on (history_id)
       history_id, registration_id, nullif(person_id, '') as person_id, nullif(campaign_id, '') as campaign_id,
       analytics.xl_ts(effective_at) as effective_at, status
from hist.registration_history
order by history_id;

create or replace view analytics.check_ins as
select distinct on (event_id)
       event_id, nullif(person_id, '') as person_id, nullif(registration_id, '') as registration_id,
       nullif(campaign_id, '') as campaign_id, analytics.xl_ts(occurred_at) as occurred_at,
       result, verification, source
from hist.check_ins
order by event_id;

create or replace view analytics.interactions as
select interaction_id, nullif(person_id, '') as person_id, nullif(campaign_id, '') as campaign_id,
       analytics.xl_ts(occurred_at) as occurred_at, event_type, detail
from hist.interest_engagement;
