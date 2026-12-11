-- Seis plantillas nuevas del sitio web (galería, enlace en bio, tarjetas,
-- clásica, romántica y sol).
alter table public.studio_websites drop constraint if exists studio_websites_template_check;
alter table public.studio_websites
  add constraint studio_websites_template_check
  check (template in ('editorial', 'documental', 'retrato', 'galeria', 'bio', 'tarjetas', 'clasica', 'romantica', 'sol'));
