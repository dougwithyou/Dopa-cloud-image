-- Fecha (y hora opcional) en que se publicará cada post del feed. Es la hora
-- "de pared" de la marca: se guarda tal cual y se muestra tal cual, sin zona
-- horaria, porque es un plan de publicación y no un evento del sistema.
alter table public.posts
  add column scheduled_date date,
  add column scheduled_time time,
  add constraint posts_time_needs_date check (scheduled_time is null or scheduled_date is not null);

create index posts_project_schedule_idx on public.posts (project_id, scheduled_date)
  where scheduled_date is not null;

grant update (scheduled_date, scheduled_time) on public.posts to authenticated;
