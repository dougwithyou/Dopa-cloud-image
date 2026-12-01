// API mínima compatible con next-intl (t(key, values)) para los componentes
// públicos traídos de Dopa Booking. Interpolación {variable}; esos textos no
// usan plurales ICU.
import { publicMessages } from "./messages";

export type Values = Record<string, string | number | null | undefined>;
export type Locale = "en" | "es";

function lookup(locale: Locale, path: string): string {
  let node: unknown = publicMessages[locale];
  for (const part of path.split(".")) {
    node = node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
  }
  return typeof node === "string" ? node : path;
}

export function format(template: string, values?: Values): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const v = values[name];
    return v === null || v === undefined ? "" : String(v);
  });
}

export type Translator = (key: string, values?: Values) => string;

export function translator(locale: Locale, namespace?: string): Translator {
  return (key, values) => format(lookup(locale, namespace ? `${namespace}.${key}` : key), values);
}

