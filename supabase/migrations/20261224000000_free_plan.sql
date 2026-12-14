-- Plan Gratis: 5 GB, clientes ilimitados, 1 página de reservas publicada,
-- sin cobros manuales ni dominio propio y 5 % de comisión por reserva. Toda
-- cuenta nueva nace en Gratis (sin tarjeta); la prueba de un plan de pago pasa
-- por Stripe Checkout. Al cancelar (o al terminar la prueba sin pagar) la
-- cuenta vuelve a Gratis y tiene 30 días para quedar dentro de 5 GB; después
-- un cron borra los archivos más antiguos que sobren (con aviso previo).

alter table public.creators drop constraint if exists creators_plan_check;
alter table public.creators
  add constraint creators_plan_check check (plan in ('free', 'entry', 'medium', 'high'));

alter table public.creators
  alter column plan set default 'free',
  alter column subscription_status set default 'active',
  alter column storage_limit_bytes set default 5368709120,
  alter column booking_platform_fee_percent set default 5;

-- Cuándo bajó de un plan de pago a Gratis (inicio de los 30 días) y cuándo se
-- le avisó del borrado automático. Solo los escribe el servidor.
alter table public.creators
  add column if not exists downgraded_at timestamptz,
  add column if not exists storage_purge_warned_at timestamptz;

-- Cuentas que nunca completaron el checkout: pasan a Gratis.
update public.creators
   set plan = 'free',
       subscription_status = 'active',
       storage_limit_bytes = 5368709120,
       client_limit = null,
       booking_platform_fee_percent = 5,
       portal_access_until = null
 where stripe_subscription_id is null
   and subscription_status = 'incomplete';

-- Los límites de Starter (1 página publicada, sin cobros manuales) también
-- aplican en Gratis.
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
  if public.creator_plan(new.creator_id) not in ('entry', 'free') then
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
  if public.creator_plan(new.creator_id) not in ('entry', 'free') then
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

revoke execute on function public.enforce_landing_plan_limit() from public, anon, authenticated;
revoke execute on function public.enforce_manual_payment_plan() from public, anon, authenticated;

-- Dominio propio: solo Pro y Agencia (ni Starter ni Gratis).
create or replace function public.resolve_studio_host(p_subdomain text default null, p_domain text default null)
returns table (id uuid, booking_slug text, business_name text, brand_logo_url text, domain_allowed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.booking_slug, c.business_name, c.brand_logo_url, true
  from public.creators c
  where p_subdomain is not null
    and c.booking_slug = lower(p_subdomain)
  union all
  select c.id, c.booking_slug, c.business_name, c.brand_logo_url, c.plan not in ('entry', 'free')
  from public.creator_domains d
  join public.creators c on c.id = d.creator_id
  where p_subdomain is null
    and p_domain is not null
    and d.domain = lower(p_domain)
    and d.status = 'active'
    and c.booking_slug is not null
  limit 1
$$;

revoke execute on function public.resolve_studio_host(text, text) from public;
grant execute on function public.resolve_studio_host(text, text) to anon, authenticated, service_role;
