begin;
create table if not exists public.aruna_n8n_credentials (
 org_id uuid primary key references public.organizations(id) on delete cascade,
 token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now(),
 created_by uuid not null
);
alter table public.aruna_n8n_credentials enable row level security;
revoke all on public.aruna_n8n_credentials from public,anon,authenticated;
grant select,insert,update,delete on public.aruna_n8n_credentials to service_role;
commit;