-- LOJAS ARUNA CENTRAL: editable WhatsApp bot training (no execution).
begin;
create table if not exists public.aruna_bot_training (
  org_id uuid primary key references public.organizations(id) on delete cascade,
  instructions text not null default '' check (char_length(instructions) <= 50000),
  knowledge text not null default '' check (char_length(knowledge) <= 50000),
  rules text not null default '' check (char_length(rules) <= 50000),
  examples text not null default '' check (char_length(examples) <= 50000),
  updated_at timestamptz not null default now()
);
alter table public.aruna_bot_training enable row level security;
revoke all on table public.aruna_bot_training from public, anon, authenticated;
grant select, insert, update on table public.aruna_bot_training to authenticated;
grant select on table public.aruna_bot_training to service_role;
drop policy if exists aruna_bot_training_read on public.aruna_bot_training;
create policy aruna_bot_training_read on public.aruna_bot_training for select to authenticated using (public.has_org_role(org_id, 'owner') or public.has_org_role(org_id, 'admin'));
drop policy if exists aruna_bot_training_insert on public.aruna_bot_training;
create policy aruna_bot_training_insert on public.aruna_bot_training for insert to authenticated with check (public.has_org_role(org_id, 'owner') or public.has_org_role(org_id, 'admin'));
drop policy if exists aruna_bot_training_update on public.aruna_bot_training;
create policy aruna_bot_training_update on public.aruna_bot_training for update to authenticated using (public.has_org_role(org_id, 'owner') or public.has_org_role(org_id, 'admin')) with check (public.has_org_role(org_id, 'owner') or public.has_org_role(org_id, 'admin'));
commit;
