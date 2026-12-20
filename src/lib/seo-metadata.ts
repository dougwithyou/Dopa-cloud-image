import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { APP_NAME, appUrl } from "@/lib/env";
import { localizedPath, type LocalizedPath } from "@/lib/seo";

/** Imagen para compartir (WhatsApp, Instagram, Facebook, X): 1200×630. */
const OG_IMAGE = { url: "/og.png", width: 1200, height: 630 } as const;

/**
 * Metadata para buscadores y redes de una página pública de la plataforma:
 * dirección canónica, la versión del otro idioma (hreflang), Open Graph y la
 * tarjeta grande de X. `title` es el título completo de la pestaña.
 */
export function publicPageMetadata(
  path: LocalizedPath,
  locale: Locale,
  { title, description }: { title: string; description?: string },
): Metadata {
  const url = localizedPath(path, locale);
  const images = [{ ...OG_IMAGE, alt: title }];
  return {
    metadataBase: new URL(appUrl("/")),
    title: { absolute: title },
    ...(description ? { description } : {}),
    alternates: {
      canonical: url,
      languages: { en: localizedPath(path, "en"), es: localizedPath(path, "es"), "x-default": localizedPath(path, "en") },
    },
    openGraph: {
      type: "website",
      siteName: APP_NAME,
      url,
      title,
      ...(description ? { description } : {}),
      locale: locale === "es" ? "es_US" : "en_US",
      alternateLocale: locale === "es" ? ["en_US"] : ["es_US"],
      images,
    },
    twitter: { card: "summary_large_image", title, ...(description ? { description } : {}), images },
  };
}
