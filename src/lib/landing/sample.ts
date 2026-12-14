// Página de ejemplo de cada plantilla de reserva, para la vista previa del
// selector: fotos de Pexels y textos de muestra, nunca fotos de un fotógrafo.
// Funciones puras.

import type { LandingPageRow } from "../../types/database.ts";
import type { FreeSlot } from "./availability.ts";
import { templateOf } from "./templates.ts";

const INCLUDED = [
  { es: "45 minutos de sesión", en: "45-minute session" },
  { es: "25 fotos editadas", en: "25 edited photos" },
  { es: "Hasta 4 personas", en: "Up to 4 people" },
  { es: "Galería privada para descargar", en: "Private gallery to download" },
];

export function sampleLandingPage(templateValue: string, creatorId: string): LandingPageRow {
  const tpl = templateOf(templateValue);
  const { sample } = tpl;
  const now = new Date().toISOString();
  return {
    id: "00000000-0000-0000-0000-000000000000",
    creator_id: creatorId,
    slug: "preview",
    template: tpl.value,
    status: "draft",
    eyebrow_en: sample.eyebrow.en,
    eyebrow_es: sample.eyebrow.es,
    headline_en: sample.headline.en,
    headline_es: sample.headline.es,
    subheadline_en: sample.sub.en,
    subheadline_es: sample.sub.es,
    cta_primary_en: "Book my session",
    cta_primary_es: "Reservar mi sesión",
    cta_secondary_en: "See past sessions",
    cta_secondary_es: "Ver sesiones anteriores",
    gallery_eyebrow_en: null,
    gallery_eyebrow_es: null,
    gallery_heading_en: "Real moments, **real light**",
    gallery_heading_es: "Momentos reales, **luz real**",
    about_heading_en: null,
    about_heading_es: null,
    about_body_en: null,
    about_body_es: null,
    about_image_url: null,
    closer_heading_en: "Save your **date**",
    closer_heading_es: "Aparta tu **fecha**",
    closer_body_en: null,
    closer_body_es: null,
    hero_image_url: sample.photos[0],
    hero_focal_x: 50,
    hero_focal_y: 40,
    gallery: sample.photos.map((url, i) => ({ url, order: i, focal_x: 50, focal_y: 40 })),
    testimonials: [],
    included_items: INCLUDED,
    section_order: ["gallery", "closer"],
    theme: tpl.theme ?? {},
    background_music_url: null,
    base_price_cents: sample.price * 100,
    currency: "usd",
    show_price: true,
    included_people: 4,
    extra_person_price_cents: 0,
    max_people: 6,
    meta_pixel_id: null,
    discount_code_id: null,
    catalog_position: 0,
    show_in_catalog: false,
    created_at: now,
    updated_at: now,
  };
}

/** Horarios de ejemplo: los próximos sábados y domingos, de 4 a 7 p. m. (hora del estudio aprox.). */
export function sampleSlots(from: Date = new Date(), weekends = 3): FreeSlot[] {
  const out: FreeSlot[] = [];
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 1));
  while (out.length < weekends * 8) {
    if (d.getUTCDay() === 6 || d.getUTCDay() === 0) {
      for (const h of [20, 21, 22, 23]) {
        const t = new Date(d);
        t.setUTCHours(h);
        out.push({ id: `sample-${t.getTime()}`, location_id: "sample", start_time: t.toISOString() });
      }
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}
