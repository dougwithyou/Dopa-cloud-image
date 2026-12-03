-- Créditos de IA por plan y administradores de la plataforma.
--
-- ai_usage: una fila por cada uso de la IA ("Rellenar con IA" o "Escribir con
-- IA"). Los créditos del mes se cuentan desde aquí. Solo el servidor escribe,
-- con consume_ai_credit (atómica: bloquea al creador para que dos clics
-- simultáneos no pasen del límite). Si la IA falla, el servidor borra la fila
-- y el crédito se devuelve.
create table public.ai_usage (
  id         uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators (id) on delete cascade,
  feature    text not null check (feature in ('landing_copy', 'contract_draft')),
  created_at timestamptz not null default now()
);

create index ai_usage_creator_idx on public.ai_usage (creator_id, created_at desc);

alter table public.ai_usage enable row level security;

create policy ai_usage_select_own on public.ai_usage
  for select to authenticated
  using (creator_id = public.current_creator_id());

revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;

-- Gasta un crédito si quedan. Devuelve el id del uso (null si no quedan) y
-- cuántos van usados desde p_since (incluido este).
create or replace function public.consume_ai_credit(
  p_creator_id uuid,
  p_feature text,
  p_limit integer,
  p_since timestamptz
)
returns table (usage_id uuid, used integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used integer;
  v_id uuid;
begin
  perform 1 from public.creators c where c.id = p_creator_id for update;
  if not found then
    raise exception 'creator not found';
  end if;
  select count(*)::integer into v_used
    from public.ai_usage u
   where u.creator_id = p_creator_id and u.created_at >= p_since;
  if v_used >= p_limit then
    return query select null::uuid, v_used;
    return;
  end if;
  insert into public.ai_usage (creator_id, feature)
    values (p_creator_id, p_feature)
    returning id into v_id;
  return query select v_id, v_used + 1;
end;
$$;

revoke execute on function public.consume_ai_credit(uuid, text, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.consume_ai_credit(uuid, text, integer, timestamptz) to service_role;

-- Administradores de Hi Dopa Cloud (ven el panel /dashboard/admin). Sin
-- políticas: nadie la lee con su sesión; solo el servidor (service role).
create table public.platform_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from anon, authenticated;
