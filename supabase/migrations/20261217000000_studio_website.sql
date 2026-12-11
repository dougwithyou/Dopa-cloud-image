-- Sitio web del estudio: una plantilla (editorial, documental o retrato), una
-- paleta y sus textos en español e inglés. Al publicarlo pasa a ser la portada
-- de {direccion}.hidopacloud.com y el catálogo de sesiones queda en /sesiones.
--  * El contenido es JSON que valida la app (zod); aquí solo se limita su tamaño.
--  * El fotógrafo maneja su sitio (RLS de dueño); la página pública lee desde
--    el servidor con el service role.

create table if not exists public.studio_websites (
  creator_id    uuid primary key references public.creators (id) on delete cascade,
  template      text not null default 'editorial' check (template in ('editorial', 'documental', 'retrato')),
  palette       text not null default 'salvia' check (palette ~ '^[a-z]{1,30}$'),
  content       jsonb not null default '{}'::jsonb
    check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 60000),
  published     boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger studio_websites_set_updated_at
  before update on public.studio_websites
  for each row execute function public.set_updated_at();

alter table public.studio_websites enable row level security;

revoke all on public.studio_websites from anon, authenticated;
grant select, insert, update, delete on public.studio_websites to authenticated;
grant all on public.studio_websites to service_role;

create policy studio_websites_owner on public.studio_websites
  for all to authenticated
  using (creator_id = (select public.current_creator_id()))
  with check (creator_id = (select public.current_creator_id()));

-- "Rellenar con IA" del sitio web gasta créditos como las landings.
alter table public.ai_usage drop constraint if exists ai_usage_feature_check;
alter table public.ai_usage
  add constraint ai_usage_feature_check check (feature in ('landing_copy', 'contract_draft', 'home_copy', 'website_copy'));
