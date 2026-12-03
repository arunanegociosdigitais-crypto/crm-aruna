begin;
alter table public.aruna_bot_training add column if not exists preferences jsonb not null default '{}'::jsonb;
create table if not exists public.aruna_attendance_queue (
 org_id uuid not null references public.organizations(id) on delete cascade,
 conversation_id text not null, contact_name text, phone text,
 last_message_at timestamptz not null, ready_at timestamptz not null,
 message_count integer not null default 1, paused_until timestamptz,
 primary key(org_id,conversation_id)
);
alter table public.aruna_attendance_queue enable row level security;
revoke all on public.aruna_attendance_queue from public,anon,authenticated;
grant select on public.aruna_attendance_queue to authenticated;
grant select,insert,update on public.aruna_attendance_queue to service_role;
drop policy if exists aruna_attendance_read on public.aruna_attendance_queue;
create policy aruna_attendance_read on public.aruna_attendance_queue for select to authenticated using (public.has_org_role(org_id,'owner') or public.has_org_role(org_id,'admin'));
create or replace function public.aruna_queue_event() returns trigger language plpgsql security invoker set search_path = '' as $$
declare prefs jsonb; delay_minutes integer := 2; cid text; silence integer := 30;
begin
 if new.kind not in ('message.received','message.sent') then return new; end if;
 cid := coalesce(nullif(new.conversation_id,''),nullif(new.phone,''));
 if cid is null then return new; end if;
 select preferences into prefs from public.aruna_bot_training where org_id=new.org_id;
 if coalesce(prefs->>'waitMinutes','') ~ '^[0-9]{1,2}$' then delay_minutes := greatest(1,least(60,(prefs->>'waitMinutes')::integer)); end if;
 if coalesce(prefs->>'silenceMinutes','') ~ '^[0-9]{1,2}$' then silence := greatest(5,least(60,(prefs->>'silenceMinutes')::integer)); end if;
 if new.kind='message.received' then
  insert into public.aruna_attendance_queue(org_id,conversation_id,contact_name,phone,last_message_at,ready_at)
  values(new.org_id,cid,new.contact_name,new.phone,new.received_at,new.received_at+make_interval(mins=>delay_minutes))
  on conflict(org_id,conversation_id) do update set
  contact_name=coalesce(nullif(excluded.contact_name,''),aruna_attendance_queue.contact_name),
  phone=coalesce(excluded.phone,aruna_attendance_queue.phone),
  last_message_at=greatest(excluded.last_message_at,aruna_attendance_queue.last_message_at),
  ready_at=case when excluded.last_message_at>=aruna_attendance_queue.last_message_at then excluded.ready_at else aruna_attendance_queue.ready_at end,
  message_count=aruna_attendance_queue.message_count+1;
 elsif new.details->>'sender'='human' and coalesce(prefs->>'humanTakeover','true')='true' then
  insert into public.aruna_attendance_queue(org_id,conversation_id,contact_name,phone,last_message_at,ready_at,message_count,paused_until)
  values(new.org_id,cid,new.contact_name,new.phone,new.received_at,new.received_at,0,new.received_at+make_interval(mins=>silence))
  on conflict(org_id,conversation_id) do update set paused_until=greatest(aruna_attendance_queue.paused_until,excluded.paused_until);
 end if;
 return new;
end $$;
revoke all on function public.aruna_queue_event() from public,anon,authenticated;
grant execute on function public.aruna_queue_event() to service_role;
drop trigger if exists aruna_queue_on_event on public.aruna_whatsapp_events;
create trigger aruna_queue_on_event after insert on public.aruna_whatsapp_events for each row execute function public.aruna_queue_event();
commit;