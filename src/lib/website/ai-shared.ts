// "Rellenar con IA" del sitio web: todos los textos en español e inglés a
// partir de una descripción del estudio. Puro (zod), para probarlo con node.
import { z } from "zod";
import type { WebsiteContent, WebsiteTemplate } from "./content.ts";

export const MAX_WEBSITE_BRIEF_LENGTH = 2000;

const s = (max: number) => z.string().trim().max(max);

export const WebsiteCopySchema = z.object({
  hero_eyebrow_es: s(60),
  hero_eyebrow_en: s(60),
  hero_title_es: s(140).min(1),
  hero_title_en: s(140).min(1),
  hero_lead_es: s(400),
  hero_lead_en: s(400),
  about_heading_es: s(300).min(1),
  about_heading_en: s(300).min(1),
  about_body_es: s(1200).min(1),
  about_body_en: s(1200).min(1),
  stats: z.array(z.object({ value: s(12).min(1), label_es: s(30).min(1), label_en: s(30).min(1) })).max(3),
  sessions_heading_es: s(80).min(1),
  sessions_heading_en: s(80).min(1),
  sessions_lead_es: s(300),
  sessions_lead_en: s(300),
  portfolio_heading_es: s(80).min(1),
  portfolio_heading_en: s(80).min(1),
  portfolio_lead_es: s(300),
  portfolio_lead_en: s(300),
  contact_heading_es: s(120).min(1),
  contact_heading_en: s(120).min(1),
  contact_body_es: s(400),
  contact_body_en: s(400),
});
export type WebsiteCopy = z.infer<typeof WebsiteCopySchema>;

export const WEBSITE_SYSTEM_PROMPT = `You write the texts of a photographer's personal website. The photographer gives you a short brief about themselves and their work; you return every text of the site in Spanish and English (keys ending in _es and _en).
Rules:
- Write in first person singular ("I photograph…") unless the brief clearly speaks as a team ("we").
- Natural, neutral Latin-American Spanish and natural US English (not literal translations). Calm, minimal, confident tone; no clichés like "capturing moments that last forever".
- Never invent facts: no prices, awards, client names, places, years of experience or numbers that are not in the brief.
- stats: up to 3 short figures ONLY if the brief states them (e.g. "12" + "years" / "años"). If the brief has no numbers, return an empty array.
- No emojis, no hashtags, no quotes around texts, no markdown except where asked.
- Double asterisks are only allowed where the template guide asks for them.
- Lengths: hero_eyebrow max 6 words; about_heading max 20 words unless the template guide says otherwise (never over 300 characters); about_body 2–4 short sentences (max 600 characters); sessions_lead, portfolio_lead and contact_body one sentence each (max 160 characters).
Reply with ONLY a JSON object with exactly these keys: ${Object.keys(WebsiteCopySchema.shape).join(", ")}.`;

/** Cómo luce el titular en cada plantilla (la IA ajusta la forma del texto). */
const TEMPLATE_GUIDE: Record<WebsiteTemplate, string> = {
  editorial:
    "Template 'Editorial': hero_title is one statement sentence of 10–18 words about what the photographer does; hero_lead continues it right after in grey (one sentence, max 140 characters). Wrap the single most important word of hero_title in double asterisks, like **stories**. hero_eyebrow is a short greeting such as 'Welcome' / 'Bienvenidos'. about_heading is a short phrase (2–5 words).",
  documental:
    "Template 'Documental': hero_title is a poetic, quiet line of 7–12 words (no asterisks), e.g. 'Quiet stories about people and the places they call home.' hero_lead is one sentence introducing the photographer (max 160 characters). hero_eyebrow is a short status line such as 'Booking spring and summer 2027' only if the brief mentions availability, otherwise their specialty. about_heading starts with a short greeting sentence ('Hi, I'm Ana.') followed by one sentence about how they work.",
  retrato:
    "Template 'Retrato': hero_title is ONLY the photographer's or studio's name, as it should appear huge on the cover (no asterisks, max 4 words). hero_eyebrow is their role, like 'Your photographer' / 'Tu fotógrafa' or 'Wedding photographer' / 'Fotógrafo de bodas'. hero_lead is one short sentence (max 120 characters). about_heading is simply 'About me' / 'Sobre mí' or a 2–4 word variation.",
  galeria:
    "Template 'Galería': a gallery-first site. hero_eyebrow is 2–3 words shown widely spaced over the cover photo (e.g. 'Family · Portraits'). hero_title is a short elegant title of 3–7 words over the photo (no asterisks). hero_lead is one sentence under it (max 110 characters). about_heading is a centered serif statement of 20–35 words introducing the studio, where it works and what it photographs (it is the main intro text). about_body is 1–2 sentences.",
  bio:
    "Template 'Bio': a phone-first link-in-bio page. hero_title is ONLY the photographer's or studio's name (max 4 words); wrap the last word in double asterisks so it shows in italics, like 'Ana **Torres**'. hero_eyebrow is their profession in 1–3 words (e.g. 'Family photographer'). hero_lead is one short sentence (max 100 characters). about_heading is 'About me' / 'Sobre mí' with the second word in double asterisks ('Sobre **mí**').",
  tarjetas:
    "Template 'Tarjetas': a phone-first page with big photo cards. hero_title is ONLY the photographer's or studio's name (max 4 words; wrap the last word in double asterisks). hero_lead is one short sentence about what they do and for whom (max 90 characters). hero_eyebrow is a short welcome ('Welcome' / 'Bienvenidos'). about_heading is 'Who I am' / 'Quién soy' or similar (2–3 words). contact_heading is 'Let's talk' / 'Hablemos' style (1–3 words).",
  clasica:
    "Template 'Clásica': classic serif look. hero_title is one sentence of 6–10 words about the photos they make (e.g. 'I make photos that tell stories'), no asterisks. hero_lead is one sentence listing their kinds of work (max 120 characters). about_heading is a short greeting with their name ('Hi, I'm Ana' / 'Hola, soy Ana'). hero_eyebrow is a 1–3 word specialty.",
  romantica:
    "Template 'Romántica': romantic editorial serif. hero_title is 2–4 words, poetic and uppercase-friendly (e.g. 'The new romantics'); wrap the first word in double asterisks so it shows in italics. hero_lead is one sentence (max 110 characters). about_heading is one sentence of 8–16 words about their images and style; wrap 1–2 key words in double asterisks so they show in italics. sessions_heading lists their main kinds of work as 2–4 words separated by ' · ' (e.g. 'Weddings · Portraits · Editorial'), taken from the brief or sessions.",
  sol:
    "Template 'Sol': bold, joyful, all caps. hero_title is a bold statement of 5–9 words in sentence form about their photography (e.g. 'Wedding photography that feels like sunshine'), no asterisks. hero_lead is one short sentence (max 120 characters). about_heading is 2–3 words (e.g. 'Documentary storytelling'). portfolio_heading is 3–5 upbeat words.",
  tiras:
    "Template 'Tiras': huge, heavy sans headline that rises word by word. hero_title is a short punchy statement of 3–6 words (e.g. 'Photos that feel like you'), no asterisks. hero_eyebrow is their specialty in 2–4 words. hero_lead is one sentence (max 120 characters). about_heading is one or two sentences of 15–30 words in first person about how they work; wrap the second sentence or a closing phrase in double asterisks so it shows in grey. contact_heading is 2–5 words (e.g. 'Let's make photos').",
  revista:
    "Template 'Revista': magazine style with a thin serif. hero_title is an elegant line of 3–7 words; wrap one or two key words in double asterisks so they show in italics (e.g. 'Portraits with **soul**'). hero_eyebrow is a short kicker like 'Family & portrait photography' (2–5 words). hero_lead is one sentence (max 130 characters). about_heading is one sentence of 10–20 words about their way of photographing; wrap 1–2 words in double asterisks for italics. contact_heading is 2–5 words, one in double asterisks.",
};

export function websiteUserMessage(params: {
  brief: string;
  studioName: string;
  template: WebsiteTemplate;
  sessions: string[];
  portfolioSections: string[];
}): string {
  const lines = [
    `Studio name: ${params.studioName}`,
    TEMPLATE_GUIDE[params.template],
    params.sessions.length ? `Sessions they offer (booking pages): ${params.sessions.join("; ")}` : "They have not published sessions yet.",
    params.portfolioSections.length ? `Portfolio folders: ${params.portfolioSections.join("; ")}` : "",
    "",
    "Brief:",
    params.brief,
  ];
  return lines.filter((l, i) => l || i > 3).join("\n");
}

/** Lee la respuesta de la IA (con o sin cerco de código). Lanza si no sirve. */
export function parseWebsiteCopy(text: string): WebsiteCopy {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:[a-zA-Z]*\n)?([\s\S]*?)\n?```$/);
  const body = fenced ? fenced[1] : trimmed;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Sin JSON");
  return WebsiteCopySchema.parse(JSON.parse(body.slice(start, end + 1)));
}

/** Pone los textos de la IA en el contenido; fotos, testimonios y lo que se muestra no cambian. */
export function applyWebsiteCopy(content: WebsiteContent, copy: WebsiteCopy): WebsiteContent {
  const bi = (es: string, en: string) => ({ es, en });
  return {
    ...content,
    hero: {
      ...content.hero,
      eyebrow: bi(copy.hero_eyebrow_es, copy.hero_eyebrow_en),
      title: bi(copy.hero_title_es, copy.hero_title_en),
      lead: bi(copy.hero_lead_es, copy.hero_lead_en),
    },
    about: {
      ...content.about,
      heading: bi(copy.about_heading_es, copy.about_heading_en),
      body: bi(copy.about_body_es, copy.about_body_en),
      stats: copy.stats.map((st) => ({ value: st.value, label: bi(st.label_es, st.label_en) })),
    },
    sessions: { ...content.sessions, heading: bi(copy.sessions_heading_es, copy.sessions_heading_en), lead: bi(copy.sessions_lead_es, copy.sessions_lead_en) },
    portfolio: { ...content.portfolio, heading: bi(copy.portfolio_heading_es, copy.portfolio_heading_en), lead: bi(copy.portfolio_lead_es, copy.portfolio_lead_en) },
    contact: { ...content.contact, heading: bi(copy.contact_heading_es, copy.contact_heading_en), body: bi(copy.contact_body_es, copy.contact_body_en) },
  };
}
