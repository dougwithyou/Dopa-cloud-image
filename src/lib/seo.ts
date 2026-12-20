// SEO de las páginas públicas de la plataforma (hidopacloud.com): qué se puede
// rastrear, qué va al sitemap y las direcciones de cada idioma. Sin Next ni
// Supabase: lo usan robots.ts, sitemap.ts, el proxy y las pruebas.

import type { Locale } from "../i18n/config.ts";

/**
 * Rutas privadas o de un solo cliente: fuera de los buscadores (robots.txt y
 * X-Robots-Tag). Panel, acceso, contratos, facturas, galerías, pedidos, tienda
 * de cada galería, reservas hechas y enlaces de invitación.
 */
export const PRIVATE_PATHS = [
  "/dashboard",
  "/onboarding",
  "/portal",
  "/acceso",
  "/preview",
  "/design",
  "/api/",
  "/auth/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/enlace-caducado",
  "/offline",
  "/contrato/",
  "/factura/",
  "/g/",
  "/pedido/",
  "/tienda/",
  "/reserva/",
  "/r/",
  "/join/status/",
] as const;

/**
 * Páginas públicas de la plataforma con versión en los dos idiomas: en inglés
 * sin prefijo ("/join") y en español con "/es" ("/es/join").
 */
export const LOCALIZED_PATHS = ["/", "/join", "/ambassadors", "/terminos", "/privacidad"] as const;
export type LocalizedPath = (typeof LOCALIZED_PATHS)[number];

export function isLocalizedPath(path: string): path is LocalizedPath {
  return (LOCALIZED_PATHS as readonly string[]).includes(path);
}

/** Dirección de una página pública en un idioma: ("/join", "es") → "/es/join". */
export function localizedPath(path: LocalizedPath | string, locale: Locale): string {
  if (locale !== "es") return path;
  return path === "/" ? "/es" : `/es${path}`;
}

/**
 * Lee el prefijo de idioma de una ruta: "/es/join" → { locale: "es", path: "/join" }.
 * Solo para las páginas de LOCALIZED_PATHS; cualquier otra devuelve null.
 */
export function splitLocalePath(pathname: string): { locale: Locale | null; path: LocalizedPath } | null {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (clean === "/es") return { locale: "es", path: "/" };
  if (clean.startsWith("/es/")) {
    const rest = clean.slice(3);
    return isLocalizedPath(rest) && rest !== "/" ? { locale: "es", path: rest } : null;
  }
  return isLocalizedPath(clean) ? { locale: null, path: clean } : null;
}
