// Fuentes que el fotógrafo puede elegir para su sitio web: una para los
// títulos y otra para el texto, combinables. Puro (se prueba con node).
// Cada fuente es una variable --tf-* que carga src/lib/template-fonts.ts.
import type { CSSProperties } from "react";

export type WebsiteFontKind = "sans" | "serif" | "display";

export type WebsiteFont = { key: string; name: string; kind: WebsiteFontKind; css: string };

const sans = (v: string) => `var(--tf-${v}), system-ui, sans-serif`;
const serif = (v: string) => `var(--tf-${v}), Georgia, serif`;

export const WEBSITE_FONTS: WebsiteFont[] = [
  { key: "inter-tight", name: "Inter Tight", kind: "sans", css: sans("inter-tight") },
  { key: "inter", name: "Inter", kind: "sans", css: sans("inter") },
  { key: "manrope", name: "Manrope", kind: "sans", css: sans("manrope") },
  { key: "montserrat", name: "Montserrat", kind: "sans", css: sans("montserrat") },
  { key: "jost", name: "Jost", kind: "sans", css: sans("jost") },
  { key: "work-sans", name: "Work Sans", kind: "sans", css: sans("work-sans") },
  { key: "space-grotesk", name: "Space Grotesk", kind: "sans", css: sans("space-grotesk") },
  { key: "sora", name: "Sora", kind: "sans", css: sans("sora") },
  { key: "jakarta", name: "Plus Jakarta Sans", kind: "sans", css: sans("jakarta") },
  { key: "bricolage", name: "Bricolage Grotesque", kind: "sans", css: sans("bricolage") },
  { key: "cormorant", name: "Cormorant Garamond", kind: "serif", css: serif("cormorant") },
  { key: "fraunces", name: "Fraunces", kind: "serif", css: serif("fraunces") },
  { key: "eb-garamond", name: "EB Garamond", kind: "serif", css: serif("eb-garamond") },
  { key: "bodoni", name: "Bodoni Moda", kind: "serif", css: serif("bodoni") },
  { key: "newsreader", name: "Newsreader", kind: "serif", css: serif("newsreader") },
  { key: "instrument-serif", name: "Instrument Serif", kind: "serif", css: serif("instrument-serif") },
  { key: "prata", name: "Prata", kind: "serif", css: serif("prata") },
  { key: "gloock", name: "Gloock", kind: "serif", css: serif("gloock") },
  { key: "young-serif", name: "Young Serif", kind: "serif", css: serif("young-serif") },
  { key: "bebas", name: "Bebas Neue", kind: "display", css: sans("bebas") },
  { key: "cinzel", name: "Cinzel", kind: "display", css: serif("cinzel") },
];

export function getWebsiteFont(key: string | null | undefined): WebsiteFont | null {
  return (key && WEBSITE_FONTS.find((f) => f.key === key)) || null;
}

export function isWebsiteFont(key: unknown): key is string {
  return typeof key === "string" && WEBSITE_FONTS.some((f) => f.key === key);
}

/**
 * Fuentes elegidas como variables CSS y atributos para globals.css. Sin
 * elegir (o una clave desconocida), la plantilla usa las suyas.
 */
export function fontOverrides(fonts: { heading?: string | null; body?: string | null } | null | undefined): {
  style: CSSProperties;
  attrs: { "data-hf"?: string; "data-bf"?: string };
} {
  const heading = getWebsiteFont(fonts?.heading);
  const body = getWebsiteFont(fonts?.body);
  const style: Record<string, string> = {};
  const attrs: { "data-hf"?: string; "data-bf"?: string } = {};
  if (heading) {
    style["--w-font-heading"] = heading.css;
    attrs["data-hf"] = heading.key;
  }
  if (body) {
    style["--w-font-body"] = body.css;
    attrs["data-bf"] = body.key;
  }
  return { style: style as CSSProperties, attrs };
}
