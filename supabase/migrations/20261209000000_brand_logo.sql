-- Marca del fotógrafo: logo opcional que reemplaza a Hi Dopa Cloud en todo lo
-- que ve el cliente final (galerías, portal, correos). Si no hay logo, se usa
-- el nombre del negocio.

alter table public.creators
  add column if not exists brand_logo_url text
  check (brand_logo_url is null or (length(brand_logo_url) <= 1000 and brand_logo_url like 'https://%'));

grant update (brand_logo_url) on public.creators to authenticated;

-- El portal del cliente necesita el logo de sus fotógrafos (los clientes no
-- leen `creators` directamente). Cambia el tipo de retorno: hay que recrearla.
drop function if exists public.my_creators();

create function public.my_creators()
returns table (id uuid, business_name text, brand_logo_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.business_name, c.brand_logo_url
  from public.creators c
  join public.clients cl on cl.creator_id = c.id
  where cl.user_id = auth.uid()
$$;

revoke execute on function public.my_creators() from public, anon;
grant execute on function public.my_creators() to authenticated, service_role;
