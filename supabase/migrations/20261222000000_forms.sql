-- Formularios y cuestionarios:
--  * contacto desde el sitio web y el bio-site del estudio,
--  * cuestionario para el cliente después de reservar,
-- y las respuestas quedan en la ficha del cliente (customers).

alter table public.creators
  add column if not exists contact_form_enabled boolean not null default true,
  add column if not exists questionnaire_enabled boolean not null default true,
  -- null = preguntas predeterminadas. Si no: [{ id, label, long, required }].
  add column if not exists questionnaire_questions jsonb
    check (
      questionnaire_questions is null
      or (jsonb_typeof(questionnaire_questions) = 'array' and jsonb_array_length(questionnaire_questions) <= 15)
    );

grant update (contact_form_enabled, questionnaire_enabled, questionnaire_questions) on public.creators to authenticated;

create table if not exists public.form_responses (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references public.creators (id) on delete cascade,
  customer_id uuid,
  booking_id  uuid,
  kind        text not null check (kind in ('contact', 'questionnaire')),
  source      text not null check (source in ('website', 'bio', 'booking')),
  name        text check (name is null or char_length(name) <= 160),
  email       text not null check (email like '%_@_%' and char_length(email) <= 254),
  phone       text check (phone is null or char_length(phone) <= 40),
  message     text check (message is null or char_length(message) <= 4000),
  -- Copia de las preguntas tal como se mostraron: [{ q, a }].
  answers     jsonb not null default '[]'::jsonb
    check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) <= 15),
  locale      text not null default 'es' check (locale in ('en', 'es')),
  status      text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint form_responses_customer_fk foreign key (creator_id, customer_id)
    references public.customers (creator_id, id) on delete set null (customer_id),
  constraint form_responses_booking_fk foreign key (creator_id, booking_id)
    references public.bookings (creator_id, id) on delete set null (booking_id),
  constraint form_responses_questionnaire_booking check (kind <> 'questionnaire' or booking_id is not null or customer_id is not null)
);

create index if not exists form_responses_creator_idx on public.form_responses (creator_id, created_at desc);
create index if not exists form_responses_customer_idx on public.form_responses (creator_id, customer_id);
-- Un cuestionario por reserva (si se vuelve a enviar, se actualiza).
create unique index if not exists form_responses_booking_questionnaire_key
  on public.form_responses (booking_id) where kind = 'questionnaire';

create trigger form_responses_set_updated_at before update on public.form_responses
  for each row execute function public.set_updated_at();

alter table public.form_responses enable row level security;

-- El público nunca escribe directo: las rutas del servidor insertan con la
-- llave de servicio después de validar. El estudio lee, marca y borra lo suyo.
revoke all on public.form_responses from anon, authenticated;
grant select, delete on public.form_responses to authenticated;
grant update (status) on public.form_responses to authenticated;
grant all on public.form_responses to service_role;

create policy form_responses_owner_select on public.form_responses
  for select to authenticated using (creator_id = (select public.current_creator_id()));
create policy form_responses_owner_update on public.form_responses
  for update to authenticated
  using (creator_id = (select public.current_creator_id()))
  with check (creator_id = (select public.current_creator_id()));
create policy form_responses_owner_delete on public.form_responses
  for delete to authenticated using (creator_id = (select public.current_creator_id()));
