-- Aplicar somente no banco do projeto Aruna (tygcxhjvegbhzmnjijbs).
create table if not exists public.aruna_whatsapp_events (
  org_id uuid not null references public.organizations(id) on delete cascade,
  event_id text not null, kind text not null,
  occurred_at timestamptz not null, received_at timestamptz not null default now(),
  conversation_id text, contact_name text, phone text, text text,
  execution_id text, status text, details jsonb not null default '{}'::jsonb,
  primary key (org_id, event_id)
);
create index if not exists aruna_whatsapp_events_org_received_idx on public.aruna_whatsapp_events (org_id, received_at desc, event_id desc);
alter table public.aruna_whatsapp_events enable row level security;
revoke all on table public.aruna_whatsapp_events from anon, authenticated;
grant select on table public.aruna_whatsapp_events to authenticated;
grant select, insert, update on table public.aruna_whatsapp_events to service_role;
drop policy if exists aruna_whatsapp_admin_read on public.aruna_whatsapp_events;
create policy aruna_whatsapp_admin_read on public.aruna_whatsapp_events for select to authenticated using (
  exists (select 1 from public.org_members m where m.org_id = aruna_whatsapp_events.org_id and m.user_id = (select auth.uid()) and m.role::text in ('owner','admin'))
);
