-- =============================================================================
-- Contratos firmados: bucket PRIVADO para los PDFs (llevan firma, IP y número
-- de identificación). Sin políticas para anon/authenticated: solo el servidor
-- (service role) los sube y los entrega con enlaces firmados de corta duración.
-- (Se omite donde no existe el esquema storage, p. ej. en las pruebas locales.)
-- =============================================================================
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('booking-contracts', 'booking-contracts', false, 10485760, array['application/pdf'])
    on conflict (id) do nothing;
  end if;
end;
$$;
