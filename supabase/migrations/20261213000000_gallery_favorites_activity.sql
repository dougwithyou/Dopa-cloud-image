-- Favoritos de la galería y actividad de los clientes (visitas y descargas).
--  * Quien ve la galería es el cliente del proyecto (portal) o un visitante del
--    enlace público (gallery_leads): exactamente uno de los dos.
--  * Solo el servidor escribe (service role, después de verificar a la persona);
--    el fotógrafo lee lo de sus galerías para las estadísticas.

create table if not exists public.gallery_favorites (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references public.creators (id) on delete cascade,
  project_id  uuid not null references public.projects (id) on delete cascade,
  asset_id    uuid not null references public.assets (id) on delete cascade,
  client_id   uuid references public.clients (id) on delete cascade,
  lead_id     uuid references public.gallery_leads (id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint gallery_favorites_one_person check (num_nonnulls(client_id, lead_id) = 1)
);

create unique index if not exists gallery_favorites_client_key on public.gallery_favorites (asset_id, client_id) where client_id is not null;
create unique index if not exists gallery_favorites_lead_key on public.gallery_favorites (asset_id, lead_id) where lead_id is not null;
create index if not exists gallery_favorites_project_idx on public.gallery_favorites (project_id);

create table if not exists public.gallery_activity (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references public.creators (id) on delete cascade,
  project_id  uuid not null references public.projects (id) on delete cascade,
  client_id   uuid references public.clients (id) on delete cascade,
  lead_id     uuid references public.gallery_leads (id) on delete cascade,
  kind        text not null check (kind in ('view', 'download')),
  -- Descargas: toda la galería, las favoritas o archivos sueltos.
  scope       text check (scope in ('all', 'favorites', 'one')),
  quality     text check (quality in ('print', 'social')),
  method      text check (method in ('zip', 'files', 'photos')),
  asset_ids   uuid[] not null default '{}',
  file_count  integer not null default 0 check (file_count >= 0),
  created_at  timestamptz not null default now(),
  constraint gallery_activity_one_person check (num_nonnulls(client_id, lead_id) = 1),
  constraint gallery_activity_download_fields check (kind <> 'download' or (scope is not null and quality is not null and method is not null))
);

create index if not exists gallery_activity_project_idx on public.gallery_activity (project_id, created_at desc);
create index if not exists gallery_activity_client_idx on public.gallery_activity (client_id, created_at desc) where client_id is not null;
create index if not exists gallery_activity_lead_idx on public.gallery_activity (lead_id, created_at desc) where lead_id is not null;

alter table public.gallery_favorites enable row level security;
alter table public.gallery_activity enable row level security;

revoke all on public.gallery_favorites from anon, authenticated;
revoke all on public.gallery_activity from anon, authenticated;
grant select on public.gallery_favorites to authenticated;
grant select on public.gallery_activity to authenticated;
grant all on public.gallery_favorites to service_role;
grant all on public.gallery_activity to service_role;

create policy gallery_favorites_creator_select on public.gallery_favorites
  for select to authenticated
  using (creator_id = (select public.current_creator_id()));

create policy gallery_activity_creator_select on public.gallery_activity
  for select to authenticated
  using (creator_id = (select public.current_creator_id()));
