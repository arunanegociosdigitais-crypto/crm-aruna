begin;
create table if not exists public.aruna_workflow_connection (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  token_hash text not null unique check(token_hash ~ '^[0-9a-f]{64}$')
);
create table if not exists public.aruna_workflow_events (
  owner_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null check(event_id ~ '^[A-Za-z][A-Za-z0-9_.:-]{0,127}$'),
  event_type text not null check(event_type ~ '^[a-z][a-z0-9_.-]{0,63}$'),
  lead_id text not null check(lead_id ~ '^[A-Za-z][A-Za-z0-9_.:-]{0,127}$'),
  occurred_at timestamptz not null,
  stage text not null check(stage ~ '^[a-z][a-z0-9_.-]{0,63}$'),
  stage_version bigint not null check(stage_version between 0 and 9007199254740991),
  received_at timestamptz not null default clock_timestamp(),
  applied boolean not null default false,
  primary key(owner_id,event_id)
);
create table if not exists public.aruna_workflow_leads (
 owner_id uuid not null references auth.users(id) on delete cascade,
 lead_id text not null,
 stage text not null,
 stage_version bigint not null,
 qualification text not null default 'pending' check(qualification in ('pending','qualified','disqualified')),
 qualification_version bigint not null default -1,
 last_event_id text not null,
 last_event_type text not null,
 occurred_at timestamptz not null,
 received_at timestamptz not null,
 primary key(owner_id,lead_id)
);
create index if not exists aruna_workflow_events_received_idx on public.aruna_workflow_events(owner_id,received_at desc,event_id);
alter table public.aruna_workflow_connection enable row level security;
alter table public.aruna_workflow_events enable row level security;
alter table public.aruna_workflow_leads enable row level security;
revoke all on public.aruna_workflow_connection,public.aruna_workflow_events,public.aruna_workflow_leads from public,anon,authenticated;
grant select on public.aruna_workflow_events,public.aruna_workflow_leads to authenticated;
grant select,insert,update,delete on public.aruna_workflow_connection,public.aruna_workflow_events,public.aruna_workflow_leads to service_role;
drop policy if exists aruna_workflow_events_owner on public.aruna_workflow_events;
create policy aruna_workflow_events_owner on public.aruna_workflow_events for select to authenticated using(owner_id=(select auth.uid()));
drop policy if exists aruna_workflow_leads_owner on public.aruna_workflow_leads;
create policy aruna_workflow_leads_owner on public.aruna_workflow_leads for select to authenticated using(owner_id=(select auth.uid()));
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='aruna_workflow_events') then alter publication supabase_realtime add table public.aruna_workflow_events; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='aruna_workflow_leads') then alter publication supabase_realtime add table public.aruna_workflow_leads; end if;
end $$;
create or replace function public.aruna_ingest_workflow_event(p_token_hash text,p_event_id text,p_event_type text,p_lead_id text,p_occurred_at timestamptz,p_stage text,p_stage_version bigint)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_owner uuid; v_received timestamptz:=clock_timestamp(); v_qual text; v_count integer; v_applied boolean:=false; v_existing public.aruna_workflow_events%rowtype;
begin
 select owner_id into v_owner from public.aruna_workflow_connection where token_hash=p_token_hash;
 if v_owner is null then return jsonb_build_object('ok',false,'status',401); end if;
 insert into public.aruna_workflow_events(owner_id,event_id,event_type,lead_id,occurred_at,stage,stage_version,received_at)
 values(v_owner,p_event_id,p_event_type,p_lead_id,p_occurred_at,p_stage,p_stage_version,v_received)
 on conflict(owner_id,event_id) do nothing;
 get diagnostics v_count=row_count;
 if v_count=0 then
  select * into v_existing from public.aruna_workflow_events where owner_id=v_owner and event_id=p_event_id;
  if (v_existing.event_type,v_existing.lead_id,v_existing.occurred_at,v_existing.stage,v_existing.stage_version) is distinct from (p_event_type,p_lead_id,p_occurred_at,p_stage,p_stage_version) then return jsonb_build_object('ok',false,'status',409,'error','event_id reutilizado com conteúdo diferente'); end if;
  return jsonb_build_object('ok',true,'duplicate',true,'applied',v_existing.applied);
 end if;
 if p_event_type not in ('heartbeat','workflow.heartbeat','connection.heartbeat','signal') then
  v_qual:=case when p_event_type in ('lead.disqualified','qualification.disqualified','qualification.rejected','lead.unqualified') or p_stage in ('disqualified','unqualified','not_qualified','nao_qualificado','desqualificado') then 'disqualified'
  when p_event_type in ('lead.qualified','qualification.qualified','qualification.approved') or p_stage in ('qualified','qualificado','mql','sql','opp','won') then 'qualified'
  when p_event_type='qualification.pending' or p_stage in ('qualifying','qualificacao','qualification_pending') then 'pending' else null end;
  insert into public.aruna_workflow_leads as l(owner_id,lead_id,stage,stage_version,qualification,qualification_version,last_event_id,last_event_type,occurred_at,received_at)
  values(v_owner,p_lead_id,p_stage,p_stage_version,coalesce(v_qual,'pending'),case when v_qual is not null then p_stage_version else -1 end,p_event_id,p_event_type,p_occurred_at,v_received)
  on conflict(owner_id,lead_id) do update set
  stage=case when excluded.stage_version>l.stage_version then excluded.stage else l.stage end,
  stage_version=greatest(l.stage_version,excluded.stage_version),
  qualification=case when excluded.qualification_version>=l.stage_version and excluded.qualification_version>l.qualification_version then excluded.qualification else l.qualification end,
  qualification_version=case when excluded.qualification_version>=l.stage_version and excluded.qualification_version>l.qualification_version then excluded.qualification_version else l.qualification_version end,
  last_event_id=excluded.last_event_id,last_event_type=excluded.last_event_type,occurred_at=excluded.occurred_at,received_at=excluded.received_at
  where excluded.stage_version>l.stage_version or (excluded.qualification_version>=l.stage_version and excluded.qualification_version>l.qualification_version);
  get diagnostics v_count=row_count;v_applied:=v_count>0;
 end if;
 update public.aruna_workflow_events set applied=v_applied where owner_id=v_owner and event_id=p_event_id;
 return jsonb_build_object('ok',true,'duplicate',false,'applied',v_applied);
end $$;
revoke all on function public.aruna_ingest_workflow_event(text,text,text,text,timestamptz,text,bigint) from public,anon,authenticated;
grant execute on function public.aruna_ingest_workflow_event(text,text,text,text,timestamptz,text,bigint) to service_role;
commit;