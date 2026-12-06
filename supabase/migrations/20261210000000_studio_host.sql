-- Dirección propia de cada estudio: {booking_slug}.hidopacloud.com (y, más
-- adelante, su dominio). El proxy resuelve el estudio a partir del host.
-- Solo devuelve datos públicos: id, dirección, nombre y logo.

create or replace function public.resolve_studio_host(p_subdomain text default null, p_domain text default null)
returns table (id uuid, booking_slug text, business_name text, brand_logo_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.booking_slug, c.business_name, c.brand_logo_url
  from public.creators c
  where p_subdomain is not null
    and c.booking_slug = lower(p_subdomain)
  limit 1
$$;

revoke execute on function public.resolve_studio_host(text, text) from public;
grant execute on function public.resolve_studio_host(text, text) to anon, authenticated, service_role;
