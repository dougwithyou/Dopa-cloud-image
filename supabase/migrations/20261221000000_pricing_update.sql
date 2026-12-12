-- Precios de diciembre 2026: Starter pasa de 12 % a 2.1 % por pago (más la
-- comisión de Stripe, que se calcula en la app) y Agency de 1 TB a 2 TB.
-- Solo toca cuentas que todavía tienen los valores anteriores del plan; las
-- cuentas con límites especiales (p. ej. la del administrador) no cambian.
update public.creators
   set booking_platform_fee_percent = 2.1
 where plan = 'entry' and booking_platform_fee_percent = 12;

update public.creators
   set storage_limit_bytes = 2::bigint * 1024 * 1024 * 1024 * 1024
 where plan = 'high' and storage_limit_bytes = 1::bigint * 1024 * 1024 * 1024 * 1024;
