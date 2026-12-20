import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";
import { LOCALIZED_PATHS } from "@/lib/seo";

/** Prioridad de cada página pública en el sitemap. */
const PRIORITY: Record<(typeof LOCALIZED_PATHS)[number], number> = {
  "/": 1,
  "/join": 0.8,
  "/ambassadors": 0.6,
  "/terminos": 0.2,
  "/privacidad": 0.2,
};

/** sitemap.xml de hidopacloud.com: solo las páginas públicas de la plataforma. */
export default function sitemap(): MetadataRoute.Sitemap {
  return LOCALIZED_PATHS.map((path) => ({
    url: appUrl(path),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: PRIORITY[path],
  }));
}
