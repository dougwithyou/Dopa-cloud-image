-- Recordatorios por SMS (sesión y pago) para los clientes del fotógrafo.
-- Incluidos en los planes pagos; el costo lo asume HiDopa Cloud. Quedan
-- apagados hasta que el proveedor (Twilio) tenga sus claves en el servidor.

alter table public.creators
  add column if not exists sms_reminders_enabled boolean not null default true;

grant update (sms_reminders_enabled) on public.creators to authenticated;

-- Idioma del cliente al reservar (para escribirle en su idioma).
alter table public.bookings
  add column if not exists locale text check (locale is null or locale in ('en', 'es')),
  add column if not exists session_sms_sent_at timestamptz;

alter table public.invoices
  add column if not exists payment_sms_sent_at timestamptz;

-- Registro de cada SMS (costo y soporte). Solo lo escribe el servidor.
create table if not exists public.sms_messages (
  id           uuid primary key default gen_random_uuid(),
  creator_id   uuid not null references public.creators (id) on delete cascade,
  kind         text not null check (kind in ('session_reminder', 'payment_reminder')),
  booking_id   uuid,
  invoice_id   uuid,
  to_phone     text not null check (char_length(to_phone) <= 20),
  body         text not null check (char_length(body) <= 640),
  status       text not null check (status in ('sent', 'failed')),
  provider_id  text,
  segments     int,
  error        text check (error is null or char_length(error) <= 500),
  created_at   timestamptz not null default now()
);

create index if not exists sms_messages_creator_idx on public.sms_messages (creator_id, created_at desc);

alter table public.sms_messages enable row level security;

revoke all on public.sms_messages from anon, authenticated;
grant select on public.sms_messages to authenticated;
grant all on public.sms_messages to service_role;

create policy sms_messages_owner_select on public.sms_messages
  for select to authenticated using (creator_id = (select public.current_creator_id()));
