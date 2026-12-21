-- Pedidos de la tienda que Stripe marca como riesgosos: quedan "en revisión"
-- (cobrados, pero sin mandar al laboratorio) hasta que un administrador los
-- libere o los reembolse. Se guarda el riesgo que dio Stripe Radar.

alter table public.print_orders drop constraint if exists print_orders_status_check;
alter table public.print_orders add constraint print_orders_status_check check (status in (
  'pending_payment', 'paid', 'review', 'submitting', 'in_production',
  'shipped', 'canceled', 'refunded', 'failed'));

alter table public.print_orders
  add column if not exists stripe_risk_level text,
  add column if not exists stripe_risk_score integer;
