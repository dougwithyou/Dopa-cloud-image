-- Páginas del estudio: además del sitio principal (la portada), cada estudio
-- puede tener un bio-site (página de enlaces para redes) en /bio. Los dos usan
-- las mismas plantillas, paletas y contenido; se distinguen por `kind`.

alter table public.studio_websites
  add column if not exists kind text not null default 'main' check (kind in ('main', 'bio'));

alter table public.studio_websites drop constraint if exists studio_websites_pkey;
alter table public.studio_websites add constraint studio_websites_pkey primary key (creator_id, kind);
