-- Segundo logo de la marca, para fondos oscuros (p. ej. la paleta "Noche" de
-- la galería o el encabezado oscuro de los correos de reservas). El de
-- brand_logo_url es el de fondos claros.

alter table public.creators
  add column if not exists brand_logo_dark_url text
  check (brand_logo_dark_url is null or (length(brand_logo_dark_url) <= 1000 and brand_logo_dark_url like 'https://%'));

grant update (brand_logo_dark_url) on public.creators to authenticated;

drop function if exists public.my_creators();

create function public.my_creators()
returns table (id uuid, business_name text, brand_logo_url text, brand_logo_dark_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.business_name, c.brand_logo_url, c.brand_logo_dark_url
  from public.creators c
  join public.clients cl on cl.creator_id = c.id
  where cl.user_id = auth.uid()
$$;

revoke execute on function public.my_creators() from public, anon;
grant execute on function public.my_creators() to authenticated, service_role;
