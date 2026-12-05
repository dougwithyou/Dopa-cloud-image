-- Versión del juego de variantes de cada foto (src/lib/image-variants.ts,
-- VARIANTS_VERSION). Al agregar una variante nueva (2 = versión "para redes"),
-- las fotos que ya tenían las anteriores se completan sin dejar de mostrarlas.
-- Por defecto 1: lo que hace el código anterior (miniatura + vista previa).

alter table public.assets
  add column if not exists variants_version smallint not null default 1;

drop function if exists public.claim_asset_variants(uuid);

create or replace function public.claim_asset_variants(p_asset_id uuid, p_version int default 1)
returns table (id uuid, r2_key text)
language sql
security definer
set search_path = ''
as $$
  update public.assets a
     set variants_claimed_at = now(),
         variants_attempts = a.variants_attempts + 1
   where a.id = p_asset_id
     and a.kind = 'photo'
     and a.upload_status = 'complete'
     and (a.variants_at is null or a.variants_version < p_version)
     and a.variants_attempts < 3
     and (a.variants_claimed_at is null or a.variants_claimed_at < now() - interval '10 minutes')
  returning a.id, a.r2_key;
$$;

revoke all on function public.claim_asset_variants(uuid, int) from public, anon, authenticated;
grant execute on function public.claim_asset_variants(uuid, int) to service_role;
