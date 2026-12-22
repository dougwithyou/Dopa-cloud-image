-- Dos plantillas nuevas del sitio web (de la página de Hi Dopa Studio):
-- "tiras" (animada) y "revista" (serif fina).
alter table public.studio_websites drop constraint if exists studio_websites_template_check;
alter table public.studio_websites
  add constraint studio_websites_template_check
  check (template in ('editorial', 'documental', 'retrato', 'galeria', 'bio', 'tarjetas', 'clasica', 'romantica', 'sol', 'tiras', 'revista'));
