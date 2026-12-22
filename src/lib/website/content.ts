// Contenido del sitio web del estudio: textos en español e inglés por sección
// y fotos (del portafolio o subidas). Puro (zod), para probarlo con node.
import { z } from "zod";

export const WEBSITE_TEMPLATES = ["editorial", "documental", "retrato", "galeria", "bio", "tarjetas", "clasica", "romantica", "sol", "tiras", "revista"] as const;
export type WebsiteTemplate = (typeof WEBSITE_TEMPLATES)[number];

/** Tipo de página: main es la portada del estudio; bio, el bio-site en /bio. */
export const WEBSITE_KINDS = ["main", "bio"] as const;
export type WebsiteKind = (typeof WEBSITE_KINDS)[number];
export const isWebsiteKind = (value: unknown): value is WebsiteKind => value === "main" || value === "bio";
/** Plantillas que se muestran primero para cada tipo de página. */
export const KIND_TEMPLATES: Record<WebsiteKind, readonly WebsiteTemplate[]> = {
  main: ["editorial", "tiras", "revista", "documental", "retrato", "galeria", "clasica", "romantica", "sol", "bio", "tarjetas"],
  bio: ["bio", "tarjetas", "editorial", "documental", "retrato", "galeria", "clasica", "romantica", "sol", "tiras", "revista"],
};

export function isWebsiteTemplate(value: unknown): value is WebsiteTemplate {
  return typeof value === "string" && (WEBSITE_TEMPLATES as readonly string[]).includes(value);
}

const text = (max: number) => z.string().trim().max(max).prefault("");
const bi = (max: number) => z.object({ es: text(max), en: text(max) }).prefault({});

/** Foto: `p` = foto del portafolio (id) o `u` = imagen subida al bucket del estudio; x/y = punto de enfoque. */
export const WebsiteImageSchema = z
  .object({
    p: z.uuid().optional(),
    u: z.url().max(1000).optional(),
    x: z.number().min(0).max(100).prefault(50),
    y: z.number().min(0).max(100).prefault(50),
  })
  .refine((img) => Boolean(img.p) !== Boolean(img.u), "Una sola fuente por foto");
export type WebsiteImage = z.infer<typeof WebsiteImageSchema>;

export const MAX_HERO_IMAGES = 3;
export const MAX_STATS = 3;
export const MAX_TESTIMONIALS = 3;
export const MAX_FAQ = 6;

export const WebsiteContentSchema = z.object({
  hero: z
    .object({
      eyebrow: bi(60),
      title: bi(140),
      lead: bi(400),
      images: z.array(WebsiteImageSchema).max(MAX_HERO_IMAGES).prefault([]),
    })
    .prefault({}),
  about: z
    .object({
      show: z.boolean().prefault(true),
      heading: bi(300),
      body: bi(1200),
      image: WebsiteImageSchema.nullable().prefault(null),
      stats: z
        .array(z.object({ value: z.string().trim().min(1).max(12), label: bi(30) }))
        .max(MAX_STATS)
        .prefault([]),
    })
    .prefault({}),
  sessions: z.object({ show: z.boolean().prefault(true), heading: bi(80), lead: bi(300) }).prefault({}),
  portfolio: z.object({ show: z.boolean().prefault(true), heading: bi(80), lead: bi(300) }).prefault({}),
  testimonials: z
    .object({
      show: z.boolean().prefault(true),
      heading: bi(80),
      items: z
        .array(z.object({ name: z.string().trim().min(1).max(60), quote: bi(400) }))
        .max(MAX_TESTIMONIALS)
        .prefault([]),
    })
    .prefault({}),
  contact: z.object({ show: z.boolean().prefault(true), heading: bi(120), body: bi(400) }).prefault({}),
  // Fuentes elegidas por el fotógrafo (claves de lib/website/fonts.ts); vacío = las de la plantilla.
  fonts: z
    .object({
      heading: z.string().trim().max(30).regex(/^[a-z0-9-]*$/).catch("").prefault(""),
      body: z.string().trim().max(30).regex(/^[a-z0-9-]*$/).catch("").prefault(""),
    })
    .prefault({}),
  // Preguntas frecuentes: las escribe el fotógrafo (la IA no inventa respuestas).
  faq: z
    .object({
      show: z.boolean().prefault(true),
      heading: bi(80),
      items: z
        .array(z.object({ q: bi(160), a: bi(600) }))
        .max(MAX_FAQ)
        .prefault([]),
    })
    .prefault({}),
});
export type WebsiteContent = z.infer<typeof WebsiteContentSchema>;
export type BiText = { es: string; en: string };

/** Contenido guardado → contenido completo. Si algo no es válido, empieza vacío (nunca rompe la página). */
export function parseWebsiteContent(raw: unknown): WebsiteContent {
  const parsed = WebsiteContentSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : WebsiteContentSchema.parse({});
}

/** Texto en el idioma pedido, o en el otro si falta. */
export function pickBi(locale: string, value: BiText): string {
  return locale === "es" ? value.es || value.en : value.en || value.es;
}

/** Fuentes a probar en la vista previa (`undefined` = las guardadas; "" = las de la plantilla). */
export type WebsiteFontsOverride = { heading?: string | null; body?: string | null } | null | undefined;

export function withFontsOverride(content: WebsiteContent, fonts: WebsiteFontsOverride): WebsiteContent {
  if (!fonts || (fonts.heading == null && fonts.body == null)) return content;
  const clean = (v: string | null | undefined, cur: string) => (v == null ? cur : /^[a-z0-9-]{0,30}$/.test(v) ? v : "");
  return { ...content, fonts: { heading: clean(fonts.heading, content.fonts.heading), body: clean(fonts.body, content.fonts.body) } };
}

/** Fotos del portafolio que usa el contenido (para firmarlas de una vez). */
export function portfolioImageIds(content: WebsiteContent): string[] {
  const ids = [...content.hero.images.map((i) => i.p), content.about.image?.p].filter((v): v is string => Boolean(v));
  return [...new Set(ids)];
}

/**
 * Completa las fotos que falten con las del portafolio (en su orden), para que
 * el sitio se vea terminado antes de elegirlas a mano. No repite fotos.
 */
export function withDefaultImages(content: WebsiteContent, portfolioIds: string[]): WebsiteContent {
  const used = new Set(portfolioImageIds(content));
  const free = portfolioIds.filter((id) => !used.has(id));
  const next = () => {
    const id = free.shift();
    return id ? { p: id, x: 50, y: 50 } : null;
  };
  const hero = [...content.hero.images];
  while (hero.length < MAX_HERO_IMAGES) {
    const img = next();
    if (!img) break;
    hero.push(img);
  }
  const about = content.about.image ?? next();
  return { ...content, hero: { ...content.hero, images: hero }, about: { ...content.about, image: about } };
}

/** Partes de un título con **énfasis** (la plantilla decide cómo se ve el énfasis). */
export function emphasisParts(value: string): { text: string; em: boolean }[] {
  return value
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) => (part.startsWith("**") && part.endsWith("**") ? { text: part.slice(2, -2), em: true } : { text: part, em: false }));
}
