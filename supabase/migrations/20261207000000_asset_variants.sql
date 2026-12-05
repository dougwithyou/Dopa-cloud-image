-- Versiones livianas de cada foto (miniatura y vista previa) guardadas en R2
-- junto al original. variants_at marca cuándo quedaron listas; las claves se
-- derivan de r2_key (src/lib/image-variants.ts).

alter table public.assets
  add column if not exists variants_at timestamptz,
  add column if not exists variants_attempts smallint not null default 0,
  add column if not exists variants_claimed_at timestamptz;

-- Fotos completas que aún no tienen sus versiones (para generarlas de a poco).
create index if not exists assets_variants_pending_idx
  on public.assets (created_at)
  where kind = 'photo' and upload_status = 'complete' and variants_at is null;

-- Toma una foto para procesarla: evita que dos procesos hagan la misma a la vez
-- y deja de intentar tras 3 fallos (p. ej. un formato que no se puede leer).
create or replace function public.claim_asset_variants(p_asset_id uuid)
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
     and a.variants_at is null
     and a.variants_attempts < 3
     and (a.variants_claimed_at is null or a.variants_claimed_at < now() - interval '10 minutes')
  returning a.id, a.r2_key;
$$;

revoke all on function public.claim_asset_variants(uuid) from public, anon, authenticated;
grant execute on function public.claim_asset_variants(uuid) to service_role;
