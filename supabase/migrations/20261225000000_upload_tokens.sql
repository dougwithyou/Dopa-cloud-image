-- Tokens personales de subida: permiten a un script del propio creador (p. ej.
-- una sesión que genera reels) crear proyectos y subir archivos sin navegador.
-- Solo se guarda el hash SHA-256; el token en claro se muestra una vez al crearlo.
-- Solo los usan las rutas /api/uploads* y /api/projects (service role).

create table public.creator_upload_tokens (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  -- Primeros caracteres del token, solo para reconocerlo en el panel.
  token_prefix text not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create index creator_upload_tokens_creator_idx on public.creator_upload_tokens (creator_id, created_at desc);

alter table public.creator_upload_tokens enable row level security;

revoke all on public.creator_upload_tokens from anon, authenticated;
-- El creador ve sus tokens (sin el hash) pero solo el servidor los crea y revoca.
grant select (id, creator_id, name, token_prefix, created_at, last_used_at, revoked_at)
  on public.creator_upload_tokens to authenticated;
grant all on public.creator_upload_tokens to service_role;

create policy upload_tokens_creator_select on public.creator_upload_tokens
  for select to authenticated
  using (creator_id = (select public.current_creator_id()));
