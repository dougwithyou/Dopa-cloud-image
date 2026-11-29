-- =============================================================================
-- Módulo de Reservas (traído de Dopa Booking)
--
-- Cada fotógrafo (creator) publica landings de sesiones, define locaciones y
-- horarios, y sus clientes reservan y pagan en línea. Incluye extras, códigos
-- de descuento, contratos, facturas, solicitudes de sesión y embudo de visitas.
--
-- Principios (los mismos del esquema inicial):
--   * RLS en TODAS las tablas; el creador solo ve y edita sus filas.
--   * FKs compuestas (creator_id, id): una reserva, un hold o una factura nunca
--     puede apuntar a un horario, landing o cliente de otro creador. Así ningún
--     creador puede bloquear horarios ajenos.
--   * anon no tiene acceso a las tablas: las páginas públicas se sirven desde el
--     servidor (service role). Solo public_slot_availability() es pública.
--   * Los clientes de reservas viven en `customers` (CRM), separados de `clients`
--     (clientes con portal), para no consumir el límite de clientes del plan.
--     customers.client_id los enlaza cuando además reciben una galería.
-- Migración no destructiva.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- creators: configuración del módulo de reservas
-- -----------------------------------------------------------------------------
alter table public.creators
  -- Dirección pública: /{booking_slug}/{landing}
  add column if not exists booking_slug text
    check (booking_slug is null or booking_slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  add column if not exists timezone text not null default 'America/New_York'
    check (char_length(timezone) between 1 and 64),
  add column if not exists booking_notification_email text
    check (booking_notification_email is null or (booking_notification_email like '%_@_%' and char_length(booking_notification_email) <= 254)),
  add column if not exists booking_reply_to_email text
    check (booking_reply_to_email is null or (booking_reply_to_email like '%_@_%' and char_length(booking_reply_to_email) <= 254)),
  add column if not exists meta_pixel_id text check (meta_pixel_id is null or meta_pixel_id ~ '^[0-9]{5,20}$'),
  add column if not exists hold_duration_minutes integer not null default 15 check (hold_duration_minutes between 5 and 60),
  add column if not exists provider_signer_name text check (provider_signer_name is null or char_length(provider_signer_name) <= 120),
  add column if not exists provider_signature_url text,
  -- Solo servidor: comisión de la plataforma sobre cada reserva (0 = sin comisión).
  add column if not exists booking_platform_fee_percent numeric(5,2) not null default 0
    check (booking_platform_fee_percent between 0 and 30),
  -- Solo servidor: el estudio dueño de la plataforma cobra con la cuenta de
  -- Stripe de la plataforma (sin Connect). Ningún otro creador lo tiene.
  add column if not exists booking_direct_charges boolean not null default false;

create unique index if not exists creators_booking_slug_key
  on public.creators (booking_slug) where booking_slug is not null;

grant update (
  booking_slug, timezone, booking_notification_email, booking_reply_to_email,
  meta_pixel_id, hold_duration_minutes, provider_signer_name, provider_signature_url
) on public.creators to authenticated;

-- ¿Puede este creador recibir reservas? (suscripción al día o en gracia)
create or replace function public.creator_bookings_open(p_creator_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.creator_portal_open(p_creator_id)
$$;

-- -----------------------------------------------------------------------------
-- locations
-- -----------------------------------------------------------------------------
create table if not exists public.locations (
  id         uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 160),
  address    text,
  city       text,
  state      text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint locations_creator_id_id_key unique (creator_id, id)
);

create index if not exists locations_creator_idx on public.locations (creator_id);
create trigger locations_set_updated_at before update on public.locations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- landing_pages: una por tipo de sesión. Textos bilingües (_en / _es).
-- -----------------------------------------------------------------------------
create table if not exists public.landing_pages (
  id         uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators (id) on delete cascade,
  slug       text not null check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$'),
  template   text not null default 'general' check (char_length(template) <= 40),
  status     text not null default 'draft' check (status in ('draft', 'published', 'archived')),

  eyebrow_en text, eyebrow_es text,
  headline_en text not null default '', headline_es text not null default '',
  subheadline_en text, subheadline_es text,
  cta_primary_en text default 'Book my session', cta_primary_es text default 'Reservar mi sesión',
  cta_secondary_en text default 'See past sessions', cta_secondary_es text default 'Ver sesiones anteriores',

  gallery_eyebrow_en text, gallery_eyebrow_es text,
  gallery_heading_en text, gallery_heading_es text,
  about_heading_en text, about_heading_es text,
  about_body_en text, about_body_es text,
  about_image_url text,
  closer_heading_en text, closer_heading_es text,
  closer_body_en text, closer_body_es text,

  hero_image_url text,
  hero_focal_x numeric not null default 50 check (hero_focal_x between 0 and 100),
  hero_focal_y numeric not null default 50 check (hero_focal_y between 0 and 100),
  gallery jsonb not null default '[]'::jsonb,        -- [{url, tag_en, tag_es, order, focal_x, focal_y}]
  testimonials jsonb not null default '[]'::jsonb,   -- [{quote_en, quote_es, author, order}]
  included_items jsonb not null default '[]'::jsonb, -- [{en, es}]
  section_order jsonb not null default '["gallery", "testimonials", "about", "closer"]'::jsonb,
  theme jsonb not null default '{}'::jsonb,
  background_music_url text,

  base_price_cents integer check (base_price_cents is null or base_price_cents >= 0),
  currency text not null default 'usd' check (currency ~ '^[a-z]{3}$'),
  show_price boolean not null default true,
  included_people integer not null default 5 check (included_people >= 1),
  extra_person_price_cents integer not null default 3000 check (extra_person_price_cents >= 0),
  max_people integer not null default 12 check (max_people >= 1),

  meta_pixel_id text check (meta_pixel_id is null or meta_pixel_id ~ '^[0-9]{5,20}$'),
  discount_code_id uuid,
  catalog_position integer,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint landing_pages_creator_slug_key unique (creator_id, slug),
  constraint landing_pages_creator_id_id_key unique (creator_id, id)
);

create index if not exists landing_pages_creator_idx on public.landing_pages (creator_id, catalog_position);
create trigger landing_pages_set_updated_at before update on public.landing_pages
  for each row execute function public.set_updated_at();

create table if not exists public.landing_page_locations (
  creator_id      uuid not null references public.creators (id) on delete cascade,
  landing_page_id uuid not null,
  location_id     uuid not null,
  primary key (landing_page_id, location_id),
  constraint landing_page_locations_page_fk foreign key (creator_id, landing_page_id)
    references public.landing_pages (creator_id, id) on delete cascade,
  constraint landing_page_locations_location_fk foreign key (creator_id, location_id)
    references public.locations (creator_id, id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- availability_slots y holds (bloqueo temporal mientras el cliente paga)
-- -----------------------------------------------------------------------------
create table if not exists public.availability_slots (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references public.creators (id) on delete cascade,
  location_id uuid not null,
  start_time  timestamptz not null,
  end_time    timestamptz not null,
  is_blocked  boolean not null default false,
  created_at  timestamptz not null default now(),
  constraint availability_slots_time_check check (end_time > start_time),
  constraint availability_slots_location_fk foreign key (creator_id, location_id)
    references public.locations (creator_id, id) on delete cascade,
  constraint availability_slots_creator_id_id_key unique (creator_id, id)
);

create index if not exists availability_slots_location_idx on public.availability_slots (location_id, start_time);
create index if not exists availability_slots_creator_idx on public.availability_slots (creator_id, start_time);

create table if not exists public.holds (
  id                      uuid primary key default gen_random_uuid(),
  creator_id              uuid not null references public.creators (id) on delete cascade,
  slot_id                 uuid not null,
  landing_page_id         uuid,
  client_email            text,
  client_name             text,
  client_phone            text,
  locale                  text,
  expires_at              timestamptz not null,
  released                boolean not null default false,
  abandoned_email_sent_at timestamptz,
  created_at              timestamptz not null default now(),
  constraint holds_slot_fk foreign key (creator_id, slot_id)
    references public.availability_slots (creator_id, id) on delete cascade,
  constraint holds_page_fk foreign key (creator_id, landing_page_id)
    references public.landing_pages (creator_id, id) on delete set null (landing_page_id)
);

create index if not exists holds_slot_idx on public.holds (slot_id);
create index if not exists holds_expires_idx on public.holds (expires_at) where released = false;
create index if not exists holds_abandoned_idx on public.holds (created_at)
  where abandoned_email_sent_at is null and client_email is not null;

-- -----------------------------------------------------------------------------
-- customers: CRM de reservas (uno por creador + correo)
-- -----------------------------------------------------------------------------
create table if not exists public.customers (
  id         uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators (id) on delete cascade,
  -- Cliente con portal/galería, si existe.
  client_id  uuid,
  name       text check (name is null or char_length(name) <= 160),
  email      text not null check (email = lower(btrim(email)) and email like '%_@_%' and char_length(email) <= 254),
  phone      text check (phone is null or char_length(phone) <= 40),
  notes      text check (notes is null or char_length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_creator_email_key unique (creator_id, email),
  constraint customers_creator_id_id_key unique (creator_id, id),
  constraint customers_client_fk foreign key (creator_id, client_id)
    references public.clients (creator_id, id) on delete set null (client_id)
);

create trigger customers_set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- discount_codes, booking_products (extras) y su relación con las landings
-- -----------------------------------------------------------------------------
create table if not exists public.discount_codes (
  id              uuid primary key default gen_random_uuid(),
  creator_id      uuid not null references public.creators (id) on delete cascade,
  code            text not null check (char_length(btrim(code)) between 1 and 40),
  type            text not null check (type in ('percent', 'fixed')),
  -- percent: 0-100 · fixed: centavos
  value           numeric not null check (value >= 0),
  currency        text not null default 'usd',
  expires_at      timestamptz,
  landing_page_id uuid,
  promo_param     text check (promo_param is null or char_length(promo_param) <= 60),
  max_uses        integer check (max_uses is null or max_uses >= 0),
  times_used      integer not null default 0 check (times_used >= 0),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  constraint discount_codes_creator_code_key unique (creator_id, code),
  constraint discount_codes_creator_id_id_key unique (creator_id, id),
  constraint discount_codes_percent_check check (type <> 'percent' or value <= 100),
  constraint discount_codes_page_fk foreign key (creator_id, landing_page_id)
    references public.landing_pages (creator_id, id) on delete set null (landing_page_id)
);

create index if not exists discount_codes_promo_param_idx on public.discount_codes (creator_id, promo_param);

alter table public.landing_pages
  add constraint landing_pages_discount_code_fk foreign key (creator_id, discount_code_id)
  references public.discount_codes (creator_id, id) on delete set null (discount_code_id);

create table if not exists public.booking_products (
  id             uuid primary key default gen_random_uuid(),
  creator_id     uuid not null references public.creators (id) on delete cascade,
  name           text not null check (char_length(btrim(name)) between 1 and 160),
  name_es        text,
  description    text,
  description_es text,
  price_cents    integer not null check (price_cents >= 0),
  currency       text not null default 'usd',
  images         jsonb not null default '[]'::jsonb,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint booking_products_creator_id_id_key unique (creator_id, id)
);

create trigger booking_products_set_updated_at before update on public.booking_products
  for each row execute function public.set_updated_at();

create table if not exists public.landing_page_products (
  creator_id      uuid not null references public.creators (id) on delete cascade,
  landing_page_id uuid not null,
  product_id      uuid not null,
  primary key (landing_page_id, product_id),
  constraint landing_page_products_page_fk foreign key (creator_id, landing_page_id)
    references public.landing_pages (creator_id, id) on delete cascade,
  constraint landing_page_products_product_fk foreign key (creator_id, product_id)
    references public.booking_products (creator_id, id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- bookings
-- -----------------------------------------------------------------------------
create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  creator_id       uuid not null references public.creators (id) on delete cascade,
  landing_page_id  uuid,
  location_id      uuid,
  slot_id          uuid,
  customer_id      uuid,
  invoice_id       uuid,
  discount_code_id uuid,

  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),

  amount_cents       integer not null default 0 check (amount_cents >= 0),
  currency           text not null default 'usd',
  party_size         integer check (party_size is null or party_size >= 1),
  extra_people_cents integer not null default 0 check (extra_people_cents >= 0),

  payment_method             text not null default 'stripe' check (payment_method in ('stripe', 'cash', 'other')),
  stripe_payment_intent_id   text,
  stripe_checkout_session_id text,
  -- Cuenta conectada donde se cobró (null = cuenta de la plataforma).
  stripe_account_id          text,
  application_fee_cents      integer not null default 0 check (application_fee_cents >= 0),
  paid_at                    timestamptz,

  source_promo_param text,
  admin_note         text,
  created_by_admin   boolean not null default false,

  cancelled_at        timestamptz,
  refunded_at         timestamptz,
  refund_amount_cents integer,
  stripe_refund_id    text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_creator_id_id_key unique (creator_id, id),
  constraint bookings_page_fk foreign key (creator_id, landing_page_id)
    references public.landing_pages (creator_id, id) on delete set null (landing_page_id),
  constraint bookings_location_fk foreign key (creator_id, location_id)
    references public.locations (creator_id, id) on delete set null (location_id),
  constraint bookings_slot_fk foreign key (creator_id, slot_id)
    references public.availability_slots (creator_id, id) on delete set null (slot_id),
  constraint bookings_customer_fk foreign key (creator_id, customer_id)
    references public.customers (creator_id, id) on delete set null (customer_id),
  constraint bookings_discount_fk foreign key (creator_id, discount_code_id)
    references public.discount_codes (creator_id, id) on delete set null (discount_code_id)
);

create index if not exists bookings_creator_idx on public.bookings (creator_id, created_at desc);
create index if not exists bookings_customer_idx on public.bookings (customer_id);
create index if not exists bookings_slot_idx on public.bookings (slot_id);
create unique index if not exists bookings_checkout_session_key
  on public.bookings (stripe_checkout_session_id) where stripe_checkout_session_id is not null;
-- Un horario nunca puede tener dos reservas activas (protección contra doble reserva).
create unique index if not exists bookings_one_active_per_slot
  on public.bookings (slot_id) where slot_id is not null and status in ('pending', 'confirmed');

create trigger bookings_set_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

create table if not exists public.upsell_orders (
  id                         uuid primary key default gen_random_uuid(),
  creator_id                 uuid not null references public.creators (id) on delete cascade,
  booking_id                 uuid not null,
  product_id                 uuid not null,
  quantity                   integer not null default 1 check (quantity between 1 and 100),
  amount_cents               integer not null check (amount_cents >= 0),
  currency                   text not null default 'usd',
  stripe_payment_intent_id   text,
  stripe_checkout_session_id text,
  status                     text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  fulfilled_at               timestamptz,
  refunded_at                timestamptz,
  created_at                 timestamptz not null default now(),
  constraint upsell_orders_booking_fk foreign key (creator_id, booking_id)
    references public.bookings (creator_id, id) on delete cascade,
  constraint upsell_orders_product_fk foreign key (creator_id, product_id)
    references public.booking_products (creator_id, id)
);

create index if not exists upsell_orders_booking_idx on public.upsell_orders (booking_id);

-- -----------------------------------------------------------------------------
-- page_views: embudo (visitas y clics en "reservar")
-- -----------------------------------------------------------------------------
create table if not exists public.page_views (
  id              uuid primary key default gen_random_uuid(),
  creator_id      uuid not null references public.creators (id) on delete cascade,
  landing_page_id uuid not null,
  event           text not null default 'view' check (event in ('view', 'book_click')),
  visitor_id      text check (visitor_id is null or char_length(visitor_id) <= 64),
  promo_param     text check (promo_param is null or char_length(promo_param) <= 60),
  locale          text,
  created_at      timestamptz not null default now(),
  constraint page_views_page_fk foreign key (creator_id, landing_page_id)
    references public.landing_pages (creator_id, id) on delete cascade
);

create index if not exists page_views_page_event_idx on public.page_views (landing_page_id, event, created_at);

-- -----------------------------------------------------------------------------
-- invoices
-- -----------------------------------------------------------------------------
create table if not exists public.invoices (
  id           uuid primary key default gen_random_uuid(),
  creator_id   uuid not null references public.creators (id) on delete cascade,
  number       integer not null check (number > 0),
  -- 64 caracteres hex (gen_random_uuid es nativo; no requiere pgcrypto).
  token        text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  customer_id  uuid,
  client_name  text,
  client_email text not null check (client_email like '%_@_%' and char_length(client_email) <= 254),
  client_phone text,
  booking_id   uuid,
  location_id  uuid,
  slot_id      uuid,
  title        text not null check (char_length(btrim(title)) between 1 and 200),
  notes        text,
  items        jsonb not null default '[]'::jsonb, -- [{ description, quantity, unit_cents }]
  discount_cents integer not null default 0 check (discount_cents >= 0),
  total_cents  integer not null check (total_cents >= 0),
  currency     text not null default 'usd',
  status       text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'void')),
  due_date     date,
  locale       text not null default 'es' check (locale in ('en', 'es')),
  stripe_checkout_session_id text,
  stripe_payment_intent_id   text,
  stripe_account_id          text,
  sent_at      timestamptz,
  paid_at      timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint invoices_creator_number_key unique (creator_id, number),
  constraint invoices_creator_id_id_key unique (creator_id, id),
  constraint invoices_customer_fk foreign key (creator_id, customer_id)
    references public.customers (creator_id, id) on delete set null (customer_id),
  constraint invoices_booking_fk foreign key (creator_id, booking_id)
    references public.bookings (creator_id, id) on delete set null (booking_id),
  constraint invoices_location_fk foreign key (creator_id, location_id)
    references public.locations (creator_id, id) on delete set null (location_id),
  constraint invoices_slot_fk foreign key (creator_id, slot_id)
    references public.availability_slots (creator_id, id) on delete set null (slot_id)
);

create index if not exists invoices_creator_idx on public.invoices (creator_id, created_at desc);
create trigger invoices_set_updated_at before update on public.invoices
  for each row execute function public.set_updated_at();

alter table public.bookings
  add constraint bookings_invoice_fk foreign key (creator_id, invoice_id)
  references public.invoices (creator_id, id) on delete set null (invoice_id);

-- -----------------------------------------------------------------------------
-- contracts
-- -----------------------------------------------------------------------------
create table if not exists public.contracts (
  id               uuid primary key default gen_random_uuid(),
  creator_id       uuid not null references public.creators (id) on delete cascade,
  customer_id      uuid,
  booking_id       uuid,
  status           text not null default 'draft' check (status in ('draft', 'sent', 'signed', 'void')),
  public_token     uuid not null unique default gen_random_uuid(),
  title            text not null default 'Photography Services Contract',
  content          text not null default '',
  pdf_url          text,
  signer_name      text,
  signer_email     text,
  signer_id_number text,
  signature_data   text,
  signer_ip        text,
  signed_at        timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint contracts_customer_fk foreign key (creator_id, customer_id)
    references public.customers (creator_id, id) on delete set null (customer_id),
  constraint contracts_booking_fk foreign key (creator_id, booking_id)
    references public.bookings (creator_id, id) on delete set null (booking_id)
);

create index if not exists contracts_creator_idx on public.contracts (creator_id, created_at desc);
create trigger contracts_set_updated_at before update on public.contracts
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- session_requests: "quiero una sesión que no está en el catálogo"
-- -----------------------------------------------------------------------------
create table if not exists public.session_requests (
  id             uuid primary key default gen_random_uuid(),
  creator_id     uuid not null references public.creators (id) on delete cascade,
  customer_id    uuid,
  session_type   text not null check (char_length(btrim(session_type)) between 1 and 200),
  preferred_date date,
  first_name     text not null check (char_length(btrim(first_name)) between 1 and 80),
  last_name      text not null check (char_length(btrim(last_name)) between 1 and 80),
  email          text not null check (email like '%_@_%' and char_length(email) <= 254),
  phone          text check (phone is null or char_length(phone) <= 40),
  locale         text not null default 'es' check (locale in ('en', 'es')),
  status         text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at     timestamptz not null default now(),
  constraint session_requests_customer_fk foreign key (creator_id, customer_id)
    references public.customers (creator_id, id) on delete set null (customer_id)
);

create index if not exists session_requests_creator_idx on public.session_requests (creator_id, created_at desc);

-- =============================================================================
-- Funciones
-- =============================================================================

-- ¿Está libre el horario? (sin reserva activa ni hold vigente)
create or replace function public.slot_is_available(p_slot_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.bookings b
    where b.slot_id = p_slot_id and b.status in ('pending', 'confirmed')
  )
  and not exists (
    select 1 from public.holds h
    where h.slot_id = p_slot_id and h.released = false and h.expires_at > now()
  )
$$;

-- Horarios de una locación para el calendario público. Los bloqueados, con hold
-- o reservados salen como available = false ("Ocupado").
create or replace function public.public_slot_availability(
  p_location_id uuid,
  p_from        timestamptz,
  p_to          timestamptz
)
returns table (id uuid, location_id uuid, start_time timestamptz, end_time timestamptz, available boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.location_id, s.start_time, s.end_time,
         (not s.is_blocked and public.slot_is_available(s.id)) as available
  from public.availability_slots s
  join public.locations l on l.id = s.location_id and l.creator_id = s.creator_id and l.is_active
  where s.location_id = p_location_id
    and public.creator_bookings_open(s.creator_id)
    and s.start_time > greatest(p_from, now())
    and s.start_time < least(p_to, greatest(p_from, now()) + interval '400 days')
  order by s.start_time
$$;

-- Embudo de reservas del creador autenticado (SECURITY INVOKER: respeta RLS).
create or replace function public.admin_booking_funnel(p_since timestamptz)
returns table (
  landing_page_id   uuid,
  views             bigint,
  unique_visitors   bigint,
  book_clicks       bigint,
  unique_clickers   bigint,
  checkouts_started bigint,
  bookings          bigint
)
language sql
stable
set search_path = ''
as $$
  select lp.id,
    (select count(*) from public.page_views v where v.landing_page_id = lp.id and v.event = 'view' and v.created_at >= p_since),
    (select count(distinct v.visitor_id) from public.page_views v where v.landing_page_id = lp.id and v.event = 'view' and v.created_at >= p_since),
    (select count(*) from public.page_views v where v.landing_page_id = lp.id and v.event = 'book_click' and v.created_at >= p_since),
    (select count(distinct v.visitor_id) from public.page_views v where v.landing_page_id = lp.id and v.event = 'book_click' and v.created_at >= p_since),
    (select count(distinct lower(h.client_email)) from public.holds h where h.landing_page_id = lp.id and h.created_at >= p_since),
    (select count(*) from public.bookings b where b.landing_page_id = lp.id and b.status = 'confirmed' and b.created_by_admin = false and b.created_at >= p_since)
  from public.landing_pages lp
  where lp.creator_id = public.current_creator_id()
$$;

-- Siguiente número de factura del creador (serializado con bloqueo de fila).
create or replace function public.next_invoice_number(p_creator_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next integer;
begin
  perform 1 from public.creators where id = p_creator_id for update;
  select coalesce(max(number), 1000) + 1 into v_next from public.invoices where creator_id = p_creator_id;
  return v_next;
end;
$$;

-- Aparta un horario mientras el cliente paga (atómico: bloquea la fila del
-- horario, así dos visitantes nunca se quedan con la misma hora). Solo lo llama
-- el servidor. Errores: slot_unavailable, landing_page_not_found.
create or replace function public.create_booking_hold(
  p_slot_id         uuid,
  p_landing_page_id uuid,
  p_client_name     text,
  p_client_email    text,
  p_client_phone    text,
  p_locale          text
)
returns public.holds
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slot    public.availability_slots%rowtype;
  v_minutes integer;
  v_hold    public.holds%rowtype;
begin
  select * into v_slot from public.availability_slots where id = p_slot_id for update;
  if not found or v_slot.is_blocked or v_slot.start_time <= now() then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.landing_pages lp
    join public.landing_page_locations lpl
      on lpl.landing_page_id = lp.id and lpl.location_id = v_slot.location_id
    join public.locations l on l.id = v_slot.location_id and l.is_active
    where lp.id = p_landing_page_id
      and lp.creator_id = v_slot.creator_id
      and lp.status = 'published'
  ) then
    raise exception 'landing_page_not_found' using errcode = 'P0001';
  end if;

  if not public.creator_bookings_open(v_slot.creator_id) or not public.slot_is_available(v_slot.id) then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end if;

  select hold_duration_minutes into v_minutes from public.creators where id = v_slot.creator_id;

  insert into public.holds (
    creator_id, slot_id, landing_page_id, client_name, client_email, client_phone, locale, expires_at
  ) values (
    v_slot.creator_id, v_slot.id, p_landing_page_id, nullif(btrim(p_client_name), ''),
    lower(btrim(p_client_email)), nullif(btrim(p_client_phone), ''),
    case when p_locale in ('en', 'es') then p_locale end,
    now() + make_interval(mins => coalesce(v_minutes, 15))
  )
  returning * into v_hold;

  return v_hold;
end;
$$;

-- Suma un uso al código de descuento (atómico).
create or replace function public.increment_discount_use(p_discount_code_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.discount_codes set times_used = times_used + 1 where id = p_discount_code_id
$$;

-- =============================================================================
-- Privilegios
-- =============================================================================
revoke all on
  public.locations, public.landing_pages, public.landing_page_locations, public.availability_slots,
  public.holds, public.customers, public.discount_codes, public.booking_products,
  public.landing_page_products, public.bookings, public.upsell_orders, public.page_views,
  public.invoices, public.contracts, public.session_requests
  from anon, authenticated;

grant all on
  public.locations, public.landing_pages, public.landing_page_locations, public.availability_slots,
  public.holds, public.customers, public.discount_codes, public.booking_products,
  public.landing_page_products, public.bookings, public.upsell_orders, public.page_views,
  public.invoices, public.contracts, public.session_requests
  to service_role;

-- El panel del creador gestiona estas tablas directamente (RLS limita a sus filas).
grant select, insert, update, delete on
  public.locations, public.landing_pages, public.landing_page_locations, public.availability_slots,
  public.customers, public.discount_codes, public.booking_products, public.landing_page_products,
  public.upsell_orders, public.session_requests
  to authenticated;

-- holds y page_views los escribe solo el servidor; el creador solo los lee.
grant select on public.holds, public.page_views to authenticated;

-- bookings, invoices y contracts: los datos de Stripe, tokens y firmas solo los
-- fija el servidor (privilegios por columna).
grant select, delete on public.bookings, public.invoices, public.contracts to authenticated;

grant insert (
  creator_id, landing_page_id, location_id, slot_id, customer_id, invoice_id, discount_code_id,
  status, amount_cents, currency, party_size, extra_people_cents, payment_method, paid_at,
  source_promo_param, admin_note, created_by_admin, cancelled_at
) on public.bookings to authenticated;
grant update (
  landing_page_id, location_id, slot_id, customer_id, invoice_id, discount_code_id,
  status, amount_cents, currency, party_size, extra_people_cents, payment_method, paid_at,
  source_promo_param, admin_note, cancelled_at
) on public.bookings to authenticated;

grant update (
  customer_id, client_name, client_email, client_phone, location_id, slot_id, title, notes,
  items, discount_cents, total_cents, currency, due_date, locale
) on public.invoices to authenticated;

grant insert (
  creator_id, customer_id, booking_id, status, title, content
) on public.contracts to authenticated;
grant update (
  customer_id, booking_id, status, title, content
) on public.contracts to authenticated;

revoke execute on function public.creator_bookings_open(uuid) from public, anon;
revoke execute on function public.slot_is_available(uuid) from public, anon;
revoke execute on function public.public_slot_availability(uuid, timestamptz, timestamptz) from public;
revoke execute on function public.admin_booking_funnel(timestamptz) from public, anon;
revoke execute on function public.next_invoice_number(uuid) from public, anon, authenticated;
revoke execute on function public.create_booking_hold(uuid, uuid, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.increment_discount_use(uuid) from public, anon, authenticated;

grant execute on function public.creator_bookings_open(uuid) to authenticated, service_role;
grant execute on function public.slot_is_available(uuid) to authenticated, service_role;
grant execute on function public.public_slot_availability(uuid, timestamptz, timestamptz) to anon, authenticated, service_role;
grant execute on function public.admin_booking_funnel(timestamptz) to authenticated, service_role;
grant execute on function public.next_invoice_number(uuid) to service_role;
grant execute on function public.create_booking_hold(uuid, uuid, text, text, text, text) to service_role;
grant execute on function public.increment_discount_use(uuid) to service_role;

-- =============================================================================
-- Row Level Security: cada creador, solo sus filas
-- =============================================================================
alter table public.locations              enable row level security;
alter table public.landing_pages          enable row level security;
alter table public.landing_page_locations enable row level security;
alter table public.availability_slots     enable row level security;
alter table public.holds                  enable row level security;
alter table public.customers              enable row level security;
alter table public.discount_codes         enable row level security;
alter table public.booking_products       enable row level security;
alter table public.landing_page_products  enable row level security;
alter table public.bookings               enable row level security;
alter table public.upsell_orders          enable row level security;
alter table public.page_views             enable row level security;
alter table public.invoices               enable row level security;
alter table public.contracts              enable row level security;
alter table public.session_requests       enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'locations', 'landing_pages', 'landing_page_locations', 'availability_slots', 'customers',
    'discount_codes', 'booking_products', 'landing_page_products', 'bookings', 'upsell_orders',
    'invoices', 'contracts', 'session_requests'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (creator_id = (select public.current_creator_id()))
         with check (creator_id = (select public.current_creator_id()))',
      t || '_creator_all', t);
  end loop;

  foreach t in array array['holds', 'page_views'] loop
    execute format(
      'create policy %I on public.%I for select to authenticated
         using (creator_id = (select public.current_creator_id()))',
      t || '_creator_select', t);
  end loop;
end;
$$;

-- =============================================================================
-- Almacenamiento: fotos de landings y extras (lectura pública).
-- Cada creador solo escribe en su carpeta: booking-media/{creator_id}/...
-- (Se omite donde no existe el esquema storage, p. ej. en las pruebas locales.)
-- =============================================================================
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public)
    values ('booking-media', 'booking-media', true)
    on conflict (id) do nothing;

    execute $p$
      create policy "booking-media creator insert" on storage.objects
        for insert to authenticated
        with check (bucket_id = 'booking-media'
          and (storage.foldername(name))[1] = (select public.current_creator_id())::text)
    $p$;
    execute $p$
      create policy "booking-media creator update" on storage.objects
        for update to authenticated
        using (bucket_id = 'booking-media'
          and (storage.foldername(name))[1] = (select public.current_creator_id())::text)
    $p$;
    execute $p$
      create policy "booking-media creator delete" on storage.objects
        for delete to authenticated
        using (bucket_id = 'booking-media'
          and (storage.foldername(name))[1] = (select public.current_creator_id())::text)
    $p$;
  end if;
end;
$$;
