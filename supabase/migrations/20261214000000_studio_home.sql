-- Página principal del estudio ({direccion}.hidopacloud.com/): todas sus
-- sesiones, con textos, portada y contacto propios. Todo opcional: sin datos
-- se ve como hasta ahora.

alter table public.creators
  add column if not exists home_title_es text check (home_title_es is null or char_length(home_title_es) <= 120),
  add column if not exists home_title_en text check (home_title_en is null or char_length(home_title_en) <= 120),
  add column if not exists home_lead_es text check (home_lead_es is null or char_length(home_lead_es) <= 600),
  add column if not exists home_lead_en text check (home_lead_en is null or char_length(home_lead_en) <= 600),
  add column if not exists home_cover_url text
    check (home_cover_url is null or (length(home_cover_url) <= 1000 and home_cover_url like 'https://%')),
  add column if not exists home_cover_focal_x numeric(5, 2) not null default 50 check (home_cover_focal_x between 0 and 100),
  add column if not exists home_cover_focal_y numeric(5, 2) not null default 50 check (home_cover_focal_y between 0 and 100),
  add column if not exists home_show_request boolean not null default true,
  add column if not exists home_instagram text check (home_instagram is null or home_instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  add column if not exists home_whatsapp text check (home_whatsapp is null or home_whatsapp ~ '^[0-9]{7,15}$'),
  add column if not exists home_email text
    check (home_email is null or (home_email like '%_@_%' and char_length(home_email) <= 254 and home_email !~ '\s')),
  add column if not exists home_website text
    check (home_website is null or (char_length(home_website) <= 300 and home_website ~ '^https://[^\s]+$'));

grant update (
  home_title_es, home_title_en, home_lead_es, home_lead_en,
  home_cover_url, home_cover_focal_x, home_cover_focal_y, home_show_request,
  home_instagram, home_whatsapp, home_email, home_website
) on public.creators to authenticated;

-- Una sesión publicada puede quedar fuera de la página principal (solo por enlace).
alter table public.landing_pages
  add column if not exists show_in_catalog boolean not null default true;

-- "Rellenar con IA" de la página principal gasta créditos como las landings.
alter table public.ai_usage drop constraint if exists ai_usage_feature_check;
alter table public.ai_usage
  add constraint ai_usage_feature_check check (feature in ('landing_copy', 'contract_draft', 'home_copy'));
