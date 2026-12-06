-- Dominio propio del estudio (Pro y Agencia): p. ej. galeria.estudioana.com.
-- Lo conecta el servidor con la API de Vercel; el fotógrafo solo lo lee.

create table if not exists public.creator_domains (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null unique references public.creators(id) on delete cascade,
  domain text not null unique check (domain = lower(domain) and domain ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' and length(domain) <= 253),
  status text not null default 'pending' check (status in ('pending', 'active', 'error')),
  -- Registros DNS que pide Vercel: [{type, name, value}]
  dns jsonb not null default '[]'::jsonb,
  last_error text,
  verified_at timestamptz,
  last_checked_at timestamptz,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.creator_domains enable row level security;

revoke all on public.creator_domains from anon, authenticated;
grant select on public.creator_domains to authenticated;
grant all on public.creator_domains to service_role;

create policy "creator lee su dominio" on public.creator_domains
  for select to authenticated using (creator_id = public.current_creator_id());

-- El host de un request: subdominio ({booking_slug}.hidopacloud.com) o dominio
-- propio activo. `domain_allowed` es false si el plan ya no incluye dominio
-- propio (el proxy manda entonces al subdominio). Solo datos públicos.
drop function if exists public.resolve_studio_host(text, text);

create function public.resolve_studio_host(p_subdomain text default null, p_domain text default null)
returns table (id uuid, booking_slug text, business_name text, brand_logo_url text, domain_allowed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.booking_slug, c.business_name, c.brand_logo_url, true
  from public.creators c
  where p_subdomain is not null
    and c.booking_slug = lower(p_subdomain)
  union all
  select c.id, c.booking_slug, c.business_name, c.brand_logo_url, c.plan <> 'entry'
  from public.creator_domains d
  join public.creators c on c.id = d.creator_id
  where p_subdomain is null
    and p_domain is not null
    and d.domain = lower(p_domain)
    and d.status = 'active'
    and c.booking_slug is not null
  limit 1
$$;

revoke execute on function public.resolve_studio_host(text, text) from public;
grant execute on function public.resolve_studio_host(text, text) to anon, authenticated, service_role;
