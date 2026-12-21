-- Disputas (contracargos) y alertas tempranas de fraude de Stripe.
--
-- Cada disputa o alerta de un cobro de Hi Dopa Cloud queda registrada con su
-- origen (reserva, extra, factura, pedido de la tienda o suscripción), lo que
-- se le retiró al fotógrafo y lo que se reembolsó. Solo la ve el servidor
-- (service_role): los fotógrafos no tienen políticas sobre esta tabla.
--
-- Fotógrafos con disputas repetidas: creators.charges_paused_at bloquea sus
-- cobros nuevos hasta que un administrador los reanude. Las columnas nuevas no
-- tienen permiso de update para authenticated: el fotógrafo no puede quitarse
-- la pausa.

create table if not exists public.payment_disputes (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('dispute', 'early_fraud_warning')),
  stripe_object_id text not null unique,
  stripe_charge_id text not null,
  stripe_payment_intent_id text,
  creator_id uuid references public.creators(id) on delete set null,
  source text not null check (source in ('booking', 'booking_upsell', 'invoice', 'print_order', 'subscription')),
  source_id uuid,
  amount_cents integer not null,
  currency text not null,
  reason text,
  status text not null,
  reversed_cents integer not null default 0,
  refunded_cents integer not null default 0,
  restored_cents integer not null default 0,
  evidence_due_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_disputes_creator_idx on public.payment_disputes (creator_id, created_at desc);
create index if not exists payment_disputes_charge_idx on public.payment_disputes (stripe_charge_id);

alter table public.payment_disputes enable row level security;
create policy mfa_required on public.payment_disputes as restrictive for all to authenticated
  using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()));

alter table public.creators
  add column if not exists charges_paused_at timestamptz,
  add column if not exists charges_paused_reason text;
