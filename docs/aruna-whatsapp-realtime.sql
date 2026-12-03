-- Existing WhatsApp activity table: only enable change delivery.
-- Preserve the existing grants and owner/admin RLS policies.
do $$
begin
  if to_regclass('public.aruna_whatsapp_events') is null then
    raise exception 'Configure primeiro a tabela existente da Lojas Aruna Central.';
  end if;
  if not exists (
    select 1 from pg_class where oid = to_regclass('public.aruna_whatsapp_events') and relrowsecurity
  ) then
    raise exception 'Ative e valide as regras de acesso da tabela antes de habilitar Realtime.';
  end if;
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise exception 'A publicação supabase_realtime não está disponível neste banco.';
  end if;
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'aruna_whatsapp_events'
  ) then
    alter publication supabase_realtime add table public.aruna_whatsapp_events;
  end if;
end $$;
