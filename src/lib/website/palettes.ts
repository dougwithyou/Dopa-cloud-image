// Paletas del sitio web: minimalistas y variadas (no las de las landings).
// Puras: cada plantilla lee los colores como variables CSS --w-*.
import type { CSSProperties } from "react";
import type { WebsiteTemplate } from "./content.ts";

export type WebsitePalette = {
  key: string;
  name: { es: string; en: string };
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  onAccent: string;
  dark: string;
  onDark: string;
  line: string;
};

export const WEBSITE_PALETTES: WebsitePalette[] = [
  { key: "salvia", name: { es: "Salvia", en: "Sage" }, bg: "#f5f6f3", surface: "#dfe5df", ink: "#141614", muted: "#6b736c", accent: "#141614", onAccent: "#f5f6f3", dark: "#141614", onDark: "#e8ece7", line: "#ccd4cd" },
  { key: "mono", name: { es: "Blanco y negro", en: "Black & white" }, bg: "#ffffff", surface: "#f0f0f0", ink: "#0b0b0b", muted: "#6e6e6e", accent: "#0b0b0b", onAccent: "#ffffff", dark: "#0b0b0b", onDark: "#f4f4f4", line: "#e2e2e2" },
  { key: "niebla", name: { es: "Niebla", en: "Fog" }, bg: "#f5f7f9", surface: "#e1e7ee", ink: "#101826", muted: "#5d6978", accent: "#2f5b8a", onAccent: "#ffffff", dark: "#101826", onDark: "#e8eef5", line: "#d3dbe4" },
  { key: "mar", name: { es: "Mar", en: "Sea" }, bg: "#f4f8f7", surface: "#dbe9e6", ink: "#0f1f1d", muted: "#5a6f6b", accent: "#1f6f66", onAccent: "#ffffff", dark: "#0f1f1d", onDark: "#e4f0ed", line: "#c9dcd8" },
  { key: "lavanda", name: { es: "Lavanda", en: "Lavender" }, bg: "#f7f6fa", surface: "#e6e3f0", ink: "#1b1924", muted: "#6a6680", accent: "#5e54a3", onAccent: "#ffffff", dark: "#1b1924", onDark: "#ece9f6", line: "#d9d5e6" },
  { key: "rosa", name: { es: "Rosa polvo", en: "Dusty rose" }, bg: "#fbf7f6", surface: "#f1e3e1", ink: "#241c1d", muted: "#7a696b", accent: "#b45f6b", onAccent: "#ffffff", dark: "#241c1d", onDark: "#f6ebea", line: "#e8d6d3" },
  { key: "terracota", name: { es: "Terracota", en: "Terracotta" }, bg: "#fbfaf8", surface: "#f1ece8", ink: "#26211f", muted: "#7b716b", accent: "#c4643f", onAccent: "#ffffff", dark: "#26211f", onDark: "#f5eee9", line: "#e6ddd7" },
  { key: "oliva", name: { es: "Oliva", en: "Olive" }, bg: "#f7f7f1", surface: "#e5e8d8", ink: "#1c1f15", muted: "#686d59", accent: "#5b6a2b", onAccent: "#ffffff", dark: "#1c1f15", onDark: "#eef0e3", line: "#d8dcc8" },
  { key: "perla", name: { es: "Perla", en: "Pearl" }, bg: "#f3f3f2", surface: "#d9dadb", ink: "#1e1f21", muted: "#75777b", accent: "#8f8578", onAccent: "#ffffff", dark: "#a69d91", onDark: "#1e1f21", line: "#dcdcdb" },
  { key: "carmin", name: { es: "Carmín", en: "Carmine" }, bg: "#f3f1ee", surface: "#e7e3de", ink: "#1f1c1b", muted: "#6f6965", accent: "#8c1d2b", onAccent: "#ffffff", dark: "#8394a0", onDark: "#1f1c1b", line: "#ddd6cf" },
  { key: "sol", name: { es: "Sol", en: "Sunshine" }, bg: "#ffffff", surface: "#ead98a", ink: "#3d0f22", muted: "#6e5560", accent: "#5a1630", onAccent: "#ffffff", dark: "#e3cd6c", onDark: "#3d0f22", line: "#efe3b0" },
  { key: "papel", name: { es: "Papel", en: "Paper" }, bg: "#efefed", surface: "#e2e2df", ink: "#111111", muted: "#5a5a5a", accent: "#111111", onAccent: "#ffffff", dark: "#111111", onDark: "#efefed", line: "#b9b9b6" },
  { key: "noche", name: { es: "Noche", en: "Night" }, bg: "#0f1012", surface: "#1b1d21", ink: "#f1f1ee", muted: "#9a9ca3", accent: "#e8e4da", onAccent: "#0f1012", dark: "#000000", onDark: "#f1f1ee", line: "#2b2e34" },
];

/** Paleta con la que arranca cada plantilla (la de su referencia). */
export const DEFAULT_PALETTE: Record<WebsiteTemplate, string> = {
  editorial: "salvia",
  documental: "mono",
  retrato: "terracota",
  galeria: "mono",
  bio: "perla",
  tarjetas: "noche",
  clasica: "carmin",
  romantica: "mono",
  sol: "sol",
  tiras: "mono",
  revista: "papel",
};

export function getWebsitePalette(key: string | null | undefined, template: WebsiteTemplate = "editorial"): WebsitePalette {
  return WEBSITE_PALETTES.find((p) => p.key === key) ?? WEBSITE_PALETTES.find((p) => p.key === DEFAULT_PALETTE[template])!;
}

export function isWebsitePalette(key: unknown): key is string {
  return typeof key === "string" && WEBSITE_PALETTES.some((p) => p.key === key);
}

/** Colores como variables CSS (--w-bg, --w-ink…) para la plantilla. */
export function paletteStyle(p: WebsitePalette): CSSProperties {
  return {
    "--w-bg": p.bg,
    "--w-surface": p.surface,
    "--w-ink": p.ink,
    "--w-muted": p.muted,
    "--w-accent": p.accent,
    "--w-on-accent": p.onAccent,
    "--w-dark": p.dark,
    "--w-on-dark": p.onDark,
    "--w-line": p.line,
  } as CSSProperties;
}
