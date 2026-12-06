// "Rellenar con IA" de la página principal del estudio: título y bienvenida en
// español e inglés. Puro (zod), para probarlo con node.
import { z } from "zod";

export const MAX_HOME_BRIEF_LENGTH = 1500;

export const HomeCopySchema = z.object({
  title_es: z.string().trim().min(1).max(120),
  title_en: z.string().trim().min(1).max(120),
  lead_es: z.string().trim().min(1).max(600),
  lead_en: z.string().trim().min(1).max(600),
});
export type HomeCopy = z.infer<typeof HomeCopySchema>;

export const HOME_SYSTEM_PROMPT = `You write the welcome texts for a photography studio's main booking page, where clients see all of the studio's photo sessions and pick one. The studio gives you a short brief about itself; you return four fields, in Spanish and English:
- title_es / title_en: a short, warm headline (max 8 words). Wrap the single most important word in double asterisks for emphasis, like "Elige tu **sesión**".
- lead_es / lead_en: 1–2 sentences (max 280 characters) inviting people to browse the sessions and book.
Write natural, neutral Latin-American Spanish and natural US English (not literal translations). Don't invent prices, locations, awards or facts not in the brief. Don't use emojis or hashtags.
Reply with ONLY a JSON object with exactly the keys title_es, title_en, lead_es, lead_en.`;

export function homeUserMessage(params: { brief: string; studioName: string }): string {
  return `Studio name: ${params.studioName}\n\nBrief:\n${params.brief}`;
}

/** Lee la respuesta de la IA (con o sin cerco de código). Lanza si no sirve. */
export function parseHomeCopy(text: string): HomeCopy {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:[a-zA-Z]*\n)?([\s\S]*?)\n?```$/);
  const body = fenced ? fenced[1] : trimmed;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Sin JSON");
  return HomeCopySchema.parse(JSON.parse(body.slice(start, end + 1)));
}
