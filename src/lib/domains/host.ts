// Dirección propia de cada estudio: {booking_slug}.hidopacloud.com o su dominio.
// Funciones puras (sin Next ni Supabase): las usan el proxy, el servidor y las pruebas.

import { RESERVED_STUDIO_SLUGS } from "../bookings/reserved.ts";

/** Subdominios que nunca son de un estudio (además de las rutas de la app). */
export const RESERVED_SUBDOMAINS = new Set([
  ...RESERVED_STUDIO_SLUGS,
  "www", "app", "api", "mail", "email", "smtp", "cdn", "assets", "img", "status", "docs", "blog", "help", "support",
]);

/** Rutas del panel del fotógrafo: en la dirección de un estudio llevan a la app. */
const APP_ONLY = new Set(["dashboard", "onboarding", "design", "preview", "signup", "admin", "join", "ambassadors", "unete", "embajadores", "r"]);

/**
 * Dominio raíz para los subdominios de estudios, a partir de la URL de la app
 * (https://hidopacloud.com → hidopacloud.com). Sin subdominios en local, en las
 * URL de prueba de Vercel ni con IP.
 */
export function rootDomainFrom(appUrl: string | undefined): string | null {
  if (!appUrl) return null;
  let host: string;
  try {
    host = new URL(appUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".vercel.app") || /^[\d.]+$/.test(host) || host.includes(":")) {
    return null;
  }
  const root = host.replace(/^www\./, "");
  return root.includes(".") ? root : null;
}

export type HostKind =
  | { kind: "app" }
  | { kind: "subdomain"; label: string }
  | { kind: "custom"; domain: string };

/** ¿De quién es este host? La app, el subdominio de un estudio o un dominio propio. */
export function classifyHost(rawHost: string | null | undefined, root: string | null): HostKind {
  const host = (rawHost ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (!host || !root) return { kind: "app" };
  if (host === root || host === `www.${root}`) return { kind: "app" };
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".vercel.app") || /^[\d.]+$/.test(host)) {
    return { kind: "app" };
  }
  if (host.endsWith(`.${root}`)) {
    const label = host.slice(0, -(root.length + 1));
    if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(label) || RESERVED_SUBDOMAINS.has(label)) return { kind: "app" };
    return { kind: "subdomain", label };
  }
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return { kind: "app" };
  return { kind: "custom", domain: host };
}

export type StudioRoute =
  | { action: "pass" }
  | { action: "rewrite"; pathname: string }
  | { action: "redirect"; pathname: string }
  | { action: "app" };

/**
 * Qué hacer con una ruta en la dirección de un estudio:
 *  - "/" y "/{landing}…" muestran su catálogo y sus landings (/{slug}/…);
 *  - las rutas de clientes (/g, /portal, /reserva, /login…) pasan tal cual;
 *  - las del panel del fotógrafo van a la app;
 *  - "/{slug}/…" (enlace con la dirección vieja) se acorta.
 */
export function studioRoute(pathname: string, slug: string): StudioRoute {
  const first = pathname.split("/")[1] ?? "";
  if (first.startsWith("_next")) return { action: "pass" };
  // robots.txt propio de la app (src/app/robots.ts), con las reglas para el estudio.
  if (pathname === "/robots.txt") return { action: "pass" };
  if (APP_ONLY.has(first)) return { action: "app" };
  if (RESERVED_STUDIO_SLUGS.has(first)) return { action: "pass" };
  if (first === slug) return { action: "redirect", pathname: pathname.slice(slug.length + 1) || "/" };
  return { action: "rewrite", pathname: pathname === "/" ? `/${slug}` : `/${slug}${pathname}` };
}

/** Origen público de un estudio: su dominio activo, su subdominio o (sin ellos) la app. */
export function studioOrigin(opts: {
  slug: string | null;
  domain?: string | null;
  root: string | null;
  appBase: string;
}): { origin: string; onStudioHost: boolean } {
  if (opts.domain) return { origin: `https://${opts.domain}`, onStudioHost: true };
  if (opts.slug && opts.root && !RESERVED_SUBDOMAINS.has(opts.slug)) {
    return { origin: `https://${opts.slug}.${opts.root}`, onStudioHost: true };
  }
  return { origin: opts.appBase.replace(/\/+$/, ""), onStudioHost: false };
}

/** Datos públicos del estudio del host, como viajan del proxy a las páginas. */
export type HostStudio = { id: string; slug: string; name: string; logoUrl: string | null };

export const HOST_STUDIO_HEADER = "x-hd-studio";

export function encodeHostStudio(s: HostStudio): string {
  return encodeURIComponent(JSON.stringify([s.id, s.slug, s.name, s.logoUrl]));
}

export function decodeHostStudio(value: string | null | undefined): HostStudio | null {
  if (!value) return null;
  try {
    const [id, slug, name, logoUrl] = JSON.parse(decodeURIComponent(value)) as [string, string, string, string | null];
    if (typeof id !== "string" || typeof slug !== "string" || typeof name !== "string") return null;
    return { id, slug, name, logoUrl: typeof logoUrl === "string" ? logoUrl : null };
  } catch {
    return null;
  }
}
