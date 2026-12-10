-- Crecimiento: lista de espera, fundadores, embajadores y referidos.
--  * Todo lo escribe el servidor (service role) después de validar. El
--    fotógrafo solo lee su código, sus referidos y sus comisiones.
--  * La lista de espera y las solicitudes de embajadores son datos de
--    personas que aún no tienen cuenta: nadie las lee con su sesión.

-- Ajustes de la plataforma (p. ej. si el registro está abierto).
create table if not exists public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (key, value) values ('registration_mode', '"waitlist"') on conflict (key) do nothing;

-- Código de referido de cada fotógrafo (uno por cuenta).
create table if not exists public.referral_codes (
  code               text primary key check (code ~ '^[A-Z0-9]{4,20}$'),
  creator_id         uuid not null unique references public.creators (id) on delete cascade,
  kind               text not null default 'member' check (kind in ('member', 'ambassador', 'educator')),
  commission_percent numeric(5, 2) not null default 0 check (commission_percent between 0 and 50),
  created_at         timestamptz not null default now()
);

-- Lista de espera.
create table if not exists public.waitlist_entries (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null check (email like '%_@_%' and char_length(email) <= 254 and email !~ '\s'),
  name               text not null check (char_length(name) between 1 and 120),
  instagram          text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  portfolio_url      text check (portfolio_url is null or (char_length(portfolio_url) <= 300 and portfolio_url ~ '^https?://[^\s]+$')),
  specialty          text not null check (specialty in ('family', 'weddings', 'portraits', 'newborn', 'events', 'boudoir', 'commercial', 'other')),
  city               text check (city is null or char_length(city) <= 120),
  current_tools      text check (current_tools is null or char_length(current_tools) <= 300),
  sessions_per_month text check (sessions_per_month is null or sessions_per_month in ('1-4', '5-10', '11-20', '20+')),
  pain               text check (pain is null or char_length(pain) <= 1000),
  locale             text not null default 'es' check (locale in ('es', 'en')),
  -- Su enlace para invitar a otros fotógrafos (cada invitado lo sube de lugar).
  share_code         text not null unique check (share_code ~ '^[A-Z0-9]{6,12}$'),
  -- Código con el que llegó: de otra persona de la lista o de un fotógrafo.
  referred_by        text check (referred_by is null or referred_by ~ '^[A-Z0-9]{4,20}$'),
  status             text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'joined')),
  source             text not null default 'waitlist' check (source in ('waitlist', 'ambassador')),
  invite_token       text unique check (invite_token is null or invite_token ~ '^[A-Za-z0-9_-]{20,64}$'),
  invited_at         timestamptz,
  joined_at          timestamptz,
  joined_creator_id  uuid references public.creators (id) on delete set null,
  admin_notes        text check (admin_notes is null or char_length(admin_notes) <= 2000),
  created_at         timestamptz not null default now()
);
create unique index if not exists waitlist_entries_email_key on public.waitlist_entries (lower(email));
create index if not exists waitlist_entries_status_idx on public.waitlist_entries (status, created_at);
create index if not exists waitlist_entries_referred_by_idx on public.waitlist_entries (referred_by) where referred_by is not null;

-- Solicitudes para ser embajador.
create table if not exists public.ambassador_applications (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 120),
  email         text not null check (email like '%_@_%' and char_length(email) <= 254 and email !~ '\s'),
  instagram     text not null check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  followers     integer not null check (followers between 0 and 100000000),
  audience      text not null check (audience in ('photographers', 'clients', 'both')),
  teaches       boolean not null default false,
  specialty     text check (specialty is null or char_length(specialty) <= 120),
  city          text check (city is null or char_length(city) <= 120),
  links         text check (links is null or char_length(links) <= 500),
  content_plan  text not null check (char_length(content_plan) between 1 and 1500),
  locale        text not null default 'es' check (locale in ('es', 'en')),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  tier          text check (tier is null or tier in ('ambassador', 'educator')),
  -- Código elegido al aprobar (se crea en referral_codes cuando tenga cuenta).
  code          text check (code is null or code ~ '^[A-Z0-9]{4,20}$'),
  -- Beneficio pausado o activo (lo controla el administrador).
  active        boolean not null default true,
  admin_notes   text check (admin_notes is null or char_length(admin_notes) <= 2000),
  creator_id    uuid references public.creators (id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now(),
  constraint ambassador_applications_tier check (status <> 'approved' or tier is not null)
);
create unique index if not exists ambassador_applications_email_key on public.ambassador_applications (lower(email));

-- Datos de crecimiento en la cuenta del fotógrafo (solo los escribe el servidor).
alter table public.creators
  add column if not exists referred_by_code text references public.referral_codes (code) on delete set null,
  add column if not exists founder boolean not null default false,
  add column if not exists ambassador_tier text check (ambassador_tier is null or ambassador_tier in ('ambassador', 'educator')),
  add column if not exists ambassador_active boolean not null default false;

-- Quién invitó a quién.
create table if not exists public.referrals (
  id                  uuid primary key default gen_random_uuid(),
  code                text not null references public.referral_codes (code) on delete cascade,
  referrer_creator_id uuid not null references public.creators (id) on delete cascade,
  referred_creator_id uuid not null unique references public.creators (id) on delete cascade,
  status              text not null default 'signed_up' check (status in ('signed_up', 'paying')),
  first_paid_at       timestamptz,
  -- Mes gratis para quien invitó (código de fotógrafo).
  reward_granted_at   timestamptz,
  created_at          timestamptz not null default now(),
  constraint referrals_not_self check (referrer_creator_id <> referred_creator_id)
);
create index if not exists referrals_referrer_idx on public.referrals (referrer_creator_id, created_at desc);

-- Comisiones de embajadores: una por factura pagada del referido.
create table if not exists public.referral_commissions (
  id                  uuid primary key default gen_random_uuid(),
  referral_id         uuid not null references public.referrals (id) on delete cascade,
  referrer_creator_id uuid not null references public.creators (id) on delete cascade,
  stripe_invoice_id   text not null unique,
  amount_paid_cents   integer not null check (amount_paid_cents >= 0),
  percent             numeric(5, 2) not null check (percent between 0 and 50),
  commission_cents    integer not null check (commission_cents >= 0),
  currency            text not null default 'usd',
  paid_out_at         timestamptz,
  created_at          timestamptz not null default now()
);
create index if not exists referral_commissions_referrer_idx on public.referral_commissions (referrer_creator_id, created_at desc);

alter table public.platform_settings enable row level security;
alter table public.referral_codes enable row level security;
alter table public.waitlist_entries enable row level security;
alter table public.ambassador_applications enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_commissions enable row level security;

revoke all on public.platform_settings, public.waitlist_entries, public.ambassador_applications from anon, authenticated;
revoke all on public.referral_codes, public.referrals, public.referral_commissions from anon, authenticated;
grant select on public.referral_codes, public.referrals, public.referral_commissions to authenticated;
grant all on public.platform_settings, public.waitlist_entries, public.ambassador_applications to service_role;
grant all on public.referral_codes, public.referrals, public.referral_commissions to service_role;

create policy referral_codes_owner_select on public.referral_codes
  for select to authenticated using (creator_id = (select public.current_creator_id()));
create policy referrals_referrer_select on public.referrals
  for select to authenticated using (referrer_creator_id = (select public.current_creator_id()));
create policy referral_commissions_referrer_select on public.referral_commissions
  for select to authenticated using (referrer_creator_id = (select public.current_creator_id()));
