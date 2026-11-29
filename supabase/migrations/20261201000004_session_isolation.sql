-- Isolate operational data by authenticated session. Anonymous Supabase sign-ins
-- have an authenticated role and their own stable auth.uid().
alter table public.plan_decisions add column created_by uuid default auth.uid();
alter table public.plan_venue_ops add column created_by uuid default auth.uid();
alter table public.plan_weekly_metrics drop constraint if exists plan_weekly_metrics_campaign_id_week_data_class_key;
create unique index plan_weekly_metrics_session_week
  on public.plan_weekly_metrics(created_by, campaign_id, week, data_class);

do $$
declare t text;
begin
  foreach t in array array['plan_tasks','plan_decisions','plan_experiment_observations','plan_weekly_metrics','plan_venue_ops'] loop
    execute format('drop policy if exists %I on public.%I', t||'_read', t);
    execute format('drop policy if exists %I on public.%I', t||'_write', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('create policy session_owner on public.%I to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid())', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

grant insert (task_name, owner, campaign_id, due_week, due_date, status),
  update (task_name, owner, campaign_id, due_week, due_date, status), delete on public.plan_tasks to authenticated;
grant insert (experiment_id, observed_at, eligible_test_sample, eligible_control_sample, relative_lift_pct,
  cost_per_incremental_unit_inr, teams, rsvp_uplift_pct, sponsor_approved, external_entry_approved,
  teacher_seats, consent_approved, transport_approved, safeguarding_approved,
  finalist_confirmation_pct, confirmed_rsvps, notes, data_class), delete
  on public.plan_experiment_observations to authenticated;

drop policy if exists audit_log_read on public.audit_log;
revoke all on public.audit_log from public, anon, authenticated;
grant select on public.audit_log to authenticated;
create policy audit_actor on public.audit_log for select to authenticated using (actor = auth.uid());

drop policy if exists plan_campaigns_update on public.plan_campaigns;
revoke update on public.plan_campaigns from authenticated;
drop policy if exists plan_config_update on public.plan_config;
revoke update (value, value_num) on public.plan_config from authenticated;

create table public.plan_campaign_overrides (
  created_by uuid not null default auth.uid(),
  campaign_id text not null references public.plan_campaigns(campaign_id),
  budget_inr numeric not null check (budget_inr between 0 and 300000 and budget_inr = trunc(budget_inr)),
  status text not null check (status in ('planned','testing','scaling','changed','stopped','done')),
  owner_name text check (length(owner_name) <= 120),
  notes text check (length(notes) <= 2000),
  primary key (created_by, campaign_id)
);
alter table public.plan_campaign_overrides enable row level security;
revoke all on public.plan_campaign_overrides from public, anon, authenticated;
grant select on public.plan_campaign_overrides to authenticated;
create policy campaign_override_owner on public.plan_campaign_overrides for select to authenticated using (created_by = auth.uid());

create function public.api_session_campaigns() returns setof public.plan_campaigns
language sql stable security invoker set search_path = '' as $$
  select c.campaign_id, c.rank, c.campaign, c.concept, c.target_segment,
    coalesce(o.budget_inr,c.budget_inr), c.eligible_reach, c.estimated_incremental_rate,
    c.net_attendee_lift, c.confidence, c.effort_person_weeks, c.rice_score, c.owner_role,
    c.execution_window, c.checkpoint_week, c.dependency,
    case when o.campaign_id is null then c.data_class else 'user_entered' end,
    coalesce(o.status,c.status),
    case when o.campaign_id is null then c.owner_name else o.owner_name end,
    case when o.campaign_id is null then c.notes else o.notes end,
    c.updated_at
  from public.plan_campaigns c
  left join public.plan_campaign_overrides o on o.campaign_id=c.campaign_id and o.created_by=auth.uid()
  order by c.rank
$$;

create function public.api_update_session_campaign(p_campaign_id text, p_patch jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  existing public.plan_campaigns;
  budget numeric;
  total numeric;
begin
  if uid is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  if jsonb_typeof(p_patch) is distinct from 'object'
     or (p_patch - array['budget_inr','status','owner_name','notes']) <> '{}'::jsonb then
    raise exception 'Unsupported campaign update';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  select * into strict existing from public.api_session_campaigns() where campaign_id = p_campaign_id;
  budget := case when p_patch ? 'budget_inr' then (p_patch->>'budget_inr')::numeric else existing.budget_inr end;
  select coalesce(sum(budget_inr),0) into total from public.api_session_campaigns() where campaign_id <> p_campaign_id;
  if budget is null or budget < 0 or total + budget > 300000 then
    raise exception 'Campaign budgets must fit within INR 300,000';
  end if;
  insert into public.plan_campaign_overrides(created_by,campaign_id,budget_inr,status,owner_name,notes)
  values(uid,p_campaign_id,budget,
    case when p_patch ? 'status' then p_patch->>'status' else existing.status end,
    case when p_patch ? 'owner_name' then p_patch->>'owner_name' else existing.owner_name end,
    case when p_patch ? 'notes' then p_patch->>'notes' else existing.notes end)
  on conflict (created_by,campaign_id) do update set budget_inr=excluded.budget_inr,
    status=excluded.status, owner_name=excluded.owner_name, notes=excluded.notes;
end
$$;
revoke all on function public.api_session_campaigns(), public.api_update_session_campaign(text,jsonb)
  from public, anon, authenticated;
grant execute on function public.api_session_campaigns(), public.api_update_session_campaign(text,jsonb)
  to authenticated;

alter table public.plan_tasks add column priority text not null default 'Medium'
  check (priority in ('High','Medium','Low'));
grant insert (priority), update (priority) on public.plan_tasks to authenticated;

create function public.api_reset_session_campaigns() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text, 0));
  delete from public.plan_campaign_overrides where created_by = auth.uid();
end
$$;
revoke all on function public.api_reset_session_campaigns() from public, anon, authenticated;
grant execute on function public.api_reset_session_campaigns() to authenticated;

-- Only the authenticated Edge Function may call this service-role RPC.
-- A row lock and one transaction make repeat confirmations idempotent.
create function public.api_resolve_copilot_proposal(p_id uuid, p_user uuid, p_approve boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare item public.copilot_proposals;
        decision uuid;
        task uuid;
        output jsonb;
begin
  if p_user is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  select * into item from public.copilot_proposals
    where proposal_id=p_id and created_by=p_user for update;
  if not found then return jsonb_build_object('ok',false,'status','error','message','Proposal not found.'); end if;
  if item.status <> 'pending' then
    return jsonb_build_object('ok',true,'status',item.status,'message','Proposal already resolved.','result',item.result);
  end if;
  if item.created_at < now() - interval '24 hours' then
    update public.copilot_proposals set status='expired',resolved_at=now() where proposal_id=p_id;
    return jsonb_build_object('ok',false,'status','expired','message','The proposal expired.');
  end if;
  if not p_approve then
    update public.copilot_proposals set status='rejected',resolved_at=now(),resolved_by=p_user where proposal_id=p_id;
    return jsonb_build_object('ok',true,'status','rejected','message','Proposal rejected.');
  end if;
  perform set_config('request.jwt.claim.sub',p_user::text,true);
  if item.tool = 'propose_campaign_update' then
    perform public.api_update_session_campaign(item.args->>'campaign_id',
      jsonb_build_object(item.args->>'field',item.args->'value'));
  elsif item.tool <> 'propose_task' then
    raise exception 'Unsupported proposal';
  end if;
  insert into public.plan_decisions(campaign_id,recommendation,supporting_metric_snapshot,human_approval,
    approved_by,approved_at,data_class,created_by)
  values(item.args->>'campaign_id',item.summary,item.evidence,'approved',p_user,now(),'copilot_approved',p_user)
  returning decision_id into decision;
  output := jsonb_build_object('decision_id',decision);
  if item.tool = 'propose_task' then
    insert into public.plan_tasks(campaign_id,task_name,owner,due_week,due_date,source_decision_id,data_class,created_by)
      values(item.args->>'campaign_id',item.args->>'task_name',item.args->>'owner',
        (item.args->>'due_week')::int,(item.args->>'due_date')::date,decision,'copilot_approved',p_user)
      returning task_id into task;
    update public.plan_decisions set task_id=task where decision_id=decision;
    output := output || jsonb_build_object('task_id',task);
  end if;
  update public.copilot_proposals set status='approved',resolved_at=now(),resolved_by=p_user,result=output where proposal_id=p_id;
  return jsonb_build_object('ok',true,'status','approved','message','Approved change saved.','result',output);
end
$$;
revoke all on function public.api_resolve_copilot_proposal(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.api_resolve_copilot_proposal(uuid,uuid,boolean) to service_role;

grant select, insert on public.copilot_proposals to service_role;
