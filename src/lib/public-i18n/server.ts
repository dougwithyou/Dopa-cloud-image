import "server-only";
import { getLocale } from "@/i18n/server";
import { translator, type Translator } from "./core";

/** Igual que next-intl/server: getTranslations({ locale, namespace }). */
export async function getTranslations(opts: { locale?: "en" | "es"; namespace?: string } | string = {}): Promise<Translator> {
  const o = typeof opts === "string" ? { namespace: opts } : opts;
  return translator(o.locale ?? (await getLocale()), o.namespace);
}
