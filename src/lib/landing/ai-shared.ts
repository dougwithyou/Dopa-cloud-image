// Instrucciones y forma de los textos de "Rellenar con IA" (compartidas por
// Gemini y Claude). Sin dependencias de servidor: se prueban con node --test.
import { z } from "zod";

export const MAX_BRIEF_LENGTH = 3000;

export const LandingTextSchema = z.object({
  eyebrow_en: z.string(),
  eyebrow_es: z.string(),
  headline_en: z.string(),
  headline_es: z.string(),
  subheadline_en: z.string(),
  subheadline_es: z.string(),
  cta_primary_en: z.string(),
  cta_primary_es: z.string(),
  cta_secondary_en: z.string(),
  cta_secondary_es: z.string(),
  gallery_eyebrow_en: z.string(),
  gallery_eyebrow_es: z.string(),
  gallery_heading_en: z.string(),
  gallery_heading_es: z.string(),
  about_heading_en: z.string(),
  about_heading_es: z.string(),
  about_body_en: z.string(),
  about_body_es: z.string(),
  closer_heading_en: z.string(),
  closer_heading_es: z.string(),
  closer_body_en: z.string(),
  closer_body_es: z.string(),
});

/** Máximo de puntos en "Qué incluye" que escribe la IA. */
export const MAX_INCLUDED_ITEMS = 8;

/** Textos de la página más la lista de "Qué incluye" (en inglés y español). */
export const LandingCopySchema = LandingTextSchema.extend({
  included_items: z.array(z.object({ en: z.string(), es: z.string() })).max(MAX_INCLUDED_ITEMS),
});

export type LandingCopy = z.infer<typeof LandingCopySchema>;

/** Los 22 campos de texto, en el orden de la página. */
export const LANDING_COPY_FIELDS = Object.keys(LandingTextSchema.shape) as (keyof z.infer<typeof LandingTextSchema>)[];

export const LANDING_SYSTEM_PROMPT = `You write the copy for a photography studio's bilingual (English/Spanish) booking landing page. The studio gives you a short brief about the session being promoted; you return every text field of the page. The studio reviews and edits everything before publishing.

## The page, top to bottom
- eyebrow: a tiny uppercase label above the headline naming the session or season (2-4 words).
- headline: the big hero line, 3-8 words, evocative rather than descriptive.
- subheadline: one or two sentences under the headline saying what the session is and who it's for.
- cta_primary: the main button that jumps to booking (2-4 words, an action).
- cta_secondary: the second button that scrolls to the photo gallery (2-4 words).
- gallery_eyebrow: a tiny uppercase label above the gallery heading (1-3 words, e.g. "Latest sessions").
- gallery_heading: heading above the photo gallery (3-7 words).
- about_heading and about_body: a short section about the studio and its approach to this kind of session. about_body is 2 short paragraphs separated by a blank line, written in the studio's warm first-person-plural voice.
- closer_heading and closer_body: the final section right above the booking button - a gentle nudge to book now (closer_body: 1-2 sentences).
- included_items: the "What's included" checklist shown next to the price. Each item has "en" and "es" versions; each is a short phrase of 2-8 words with no trailing period (e.g. "20-minute session" / "Sesión de 20 minutos"). Turn every concrete detail of the brief about what the client gets into one item: session length, number of edited photos, delivery (online gallery, prints, date), people or pets allowed, set or props, outfit changes, location, extras. Up to ${MAX_INCLUDED_ITEMS} items, most important first. Whenever the brief mentions any such detail you must return at least one item per detail - do not skip this list. Return an empty list only if the brief has no concrete detail at all.

## House conventions
- In headline, gallery_heading and closer_heading, wrap exactly one emphasized word in double asterisks, e.g. "Este año, guarda la **magia**." The page renders that word in the studio's signature outlined style. Use no other markdown anywhere.
- Spanish and English must each read as natively written copy, not word-for-word translations of each other. Spanish is neutral Latin American Spanish using "tú".
- Warm, personal, a little poetic; never salesy, no exclamation-mark spam, no emoji.

## Stay truthful
Only state facts the brief gives you - this applies to included_items too. Do not invent prices, discounts, dates, deadlines, locations, session lengths, number of photos, awards, years in business, or client counts - if the brief doesn't mention something, write around it. Never write testimonials or quotes attributed to clients.`;

export function landingUserMessage(params: { brief: string; studioName: string; templateLabel: string }): string {
  return `Studio name: ${params.studioName}\nTemplate / session type: ${params.templateLabel}\n\nStudio's brief:\n${params.brief}`;
}

export type AiProvider = "gemini" | "claude";

/** Proveedor según las variables de entorno (null = ninguno configurado). */
export function pickAiProvider(env: Record<string, string | undefined> = process.env): AiProvider | null {
  const wanted = env.LANDING_AI_PROVIDER;
  if (wanted === "claude" && env.ANTHROPIC_API_KEY) return "claude";
  if (wanted === "gemini" && env.GEMINI_API_KEY) return "gemini";
  if (env.GEMINI_API_KEY) return "gemini";
  if (env.ANTHROPIC_API_KEY) return "claude";
  return null;
}

