-- Límites por plan (Starter = plan 'entry'): 1 página de reserva y sin cobros
-- manuales. La app ya los aplica en sus acciones (src/lib/plans.ts); estos
-- triggers son el respaldo si alguien escribe directo por la API con su
-- sesión (rol authenticated). El servidor (service_role: webhook, cron,
-- acciones con el cliente admin) no se ve afectado.

create or replace function public.creator_plan(p_creator_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select plan from public.creators where id = p_creator_id
$$;

revoke execute on function public.creator_plan(uuid) from public, anon;
grant execute on function public.creator_plan(uuid) to authenticated, service_role;

-- Starter: una sola página de reserva (contando borradores y archivadas) y una
-- sola publicada a la vez.
create or replace function public.enforce_landing_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) is distinct from 'authenticated' then
    return new;
  end if;
  if public.creator_plan(new.creator_id) <> 'entry' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if exists (select 1 from public.landing_pages where creator_id = new.creator_id) then
      raise exception 'landing_limit_exceeded' using errcode = 'P0001';
    end if;
  end if;
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    if exists (
      select 1 from public.landing_pages
      where creator_id = new.creator_id and status = 'published' and id <> new.id
    ) then
      raise exception 'landing_publish_limit_exceeded' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists landing_pages_plan_limit on public.landing_pages;
create trigger landing_pages_plan_limit
  before insert or update of status on public.landing_pages
  for each row execute function public.enforce_landing_plan_limit();

-- Starter: sin reservas manuales ni marcar pagos a mano (solo cobro con tarjeta,
-- que registra el servidor).
create or replace function public.enforce_manual_payment_plan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) is distinct from 'authenticated' then
    return new;
  end if;
  if public.creator_plan(new.creator_id) <> 'entry' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    raise exception 'manual_payments_not_in_plan' using errcode = 'P0001';
  end if;
  if new.paid_at is distinct from old.paid_at
     or new.payment_method is distinct from old.payment_method
     or new.amount_cents is distinct from old.amount_cents
     or (new.status = 'confirmed' and old.status is distinct from 'confirmed') then
    raise exception 'manual_payments_not_in_plan' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_manual_payment_plan on public.bookings;
create trigger bookings_manual_payment_plan
  before insert or update on public.bookings
  for each row execute function public.enforce_manual_payment_plan();

revoke execute on function public.enforce_landing_plan_limit() from public, anon, authenticated;
revoke execute on function public.enforce_manual_payment_plan() from public, anon, authenticated;
