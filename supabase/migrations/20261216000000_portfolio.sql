-- Portafolio del estudio, organizado en carpetas (Bodas, Familia, Quinceañeras…).
--  * Las fotos salen de las galerías del fotógrafo: al añadirlas se copian sus
--    versiones livianas (miniatura y vista previa) a portfolio/{creator_id}/ en
--    R2, así el portafolio sigue aunque se borre la galería del cliente.
--  * El fotógrafo maneja sus carpetas y fotos (RLS de dueño); la página pública
--    lee desde el servidor con el service role.

create table if not exists public.portfolio_sections (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references public.creators (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 60),
  slug        text not null check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$'),
  position    integer not null default 0,
  visible     boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint portfolio_sections_slug_key unique (creator_id, slug),
  constraint portfolio_sections_creator_id_id_key unique (creator_id, id)
);

create index if not exists portfolio_sections_creator_idx on public.portfolio_sections (creator_id, position);

create trigger portfolio_sections_set_updated_at
  before update on public.portfolio_sections
  for each row execute function public.set_updated_at();

create table if not exists public.portfolio_items (
  id               uuid primary key default gen_random_uuid(),
  creator_id       uuid not null references public.creators (id) on delete cascade,
  section_id       uuid not null,
  source_asset_id  uuid references public.assets (id) on delete set null,
  thumb_key        text not null check (thumb_key like 'portfolio/%'),
  preview_key      text not null check (preview_key like 'portfolio/%'),
  width            integer not null check (width > 0),
  height           integer not null check (height > 0),
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  constraint portfolio_items_section_fk foreign key (creator_id, section_id)
    references public.portfolio_sections (creator_id, id) on delete cascade,
  constraint portfolio_items_source_key unique (section_id, source_asset_id)
);

create index if not exists portfolio_items_section_idx on public.portfolio_items (section_id, position, created_at);
create index if not exists portfolio_items_source_idx on public.portfolio_items (source_asset_id) where source_asset_id is not null;

alter table public.portfolio_sections enable row level security;
alter table public.portfolio_items enable row level security;

revoke all on public.portfolio_sections from anon, authenticated;
revoke all on public.portfolio_items from anon, authenticated;
grant select, insert, update, delete on public.portfolio_sections to authenticated;
grant select, insert, update, delete on public.portfolio_items to authenticated;
grant all on public.portfolio_sections to service_role;
grant all on public.portfolio_items to service_role;

create policy portfolio_sections_owner on public.portfolio_sections
  for all to authenticated
  using (creator_id = (select public.current_creator_id()))
  with check (creator_id = (select public.current_creator_id()));

create policy portfolio_items_owner on public.portfolio_items
  for all to authenticated
  using (creator_id = (select public.current_creator_id()))
  with check (creator_id = (select public.current_creator_id()));
