import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { appUrl } from "@/lib/env";
import { LOCALIZED_PATHS, localizedPath } from "@/lib/seo";

/** Prioridad de cada página pública en el sitemap. */
const PRIORITY: Record<(typeof LOCALIZED_PATHS)[number], number> = {
  "/": 1,
  "/join": 0.8,
  "/ambassadors": 0.6,
  "/terminos": 0.2,
  "/privacidad": 0.2,
};

/**
 * sitemap.xml de hidopacloud.com: las páginas públicas de la plataforma en
 * inglés ("/join") y en español ("/es/join"), cada una con su par (hreflang).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return LOCALIZED_PATHS.flatMap((path) => {
    const languages = Object.fromEntries(LOCALES.map((l) => [l, appUrl(localizedPath(path, l))]));
    return LOCALES.map((locale) => ({
      url: appUrl(localizedPath(path, locale)),
      changeFrequency: path === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: PRIORITY[path],
      alternates: { languages: { ...languages, "x-default": appUrl(path) } },
    }));
  });
}
