-- Límite de intentos en formularios y pagos públicos.
--
-- Contador por ventana fija: (grupo, clave, inicio de la ventana). La clave
-- es un hash de la IP (nunca la IP en claro). Solo el servidor (service_role)
-- llama a rate_limit_hit(); la tabla no tiene políticas, así que nadie más la
-- lee ni la escribe.

create table if not exists public.rate_limits (
  bucket text not null check (char_length(bucket) between 1 and 40),
  key text not null check (char_length(key) between 1 and 128),
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from public, anon, authenticated;

create index if not exists rate_limits_window_idx on public.rate_limits (window_start);

-- Suma un intento y responde si todavía está dentro del límite.
create or replace function public.rate_limit_hit(p_bucket text, p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limits as r (bucket, key, window_start, hits)
  values (p_bucket, p_key, v_start, 1)
  on conflict (bucket, key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Limpieza de ventanas viejas de vez en cuando (las más largas son de un día).
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;

  return v_hits <= p_limit;
end;
$$;

revoke execute on function public.rate_limit_hit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, text, integer, integer) to service_role;
