import type { Metadata } from "next";
import type { StudioBrandInfo } from "@/components/studio-brand";
import { APP_NAME } from "./env.ts";

/**
 * Pestaña de las páginas de la plataforma (inicio, panel, login, legales): el
 * ícono y el sufijo de Hi Dopa Cloud. La raíz no los declara para que lo que
 * ve el cliente final nunca los herede.
 */
export const PLATFORM_ICONS: Metadata["icons"] = { icon: "/icon.svg", apple: "/apple-icon.png" };
export const platformMetadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  icons: PLATFORM_ICONS,
  // App instalable (PWA): solo en las páginas de la plataforma.
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Hi Dopa", statusBarStyle: "default" },
};

/**
 * Ícono neutro con la inicial del estudio, para cuando no subió logo: nunca el
 * de Hi Dopa Cloud en lo que ve el cliente final.
 */
export function initialIcon(name: string): string {
  const letter = (name.trim().slice(0, 1) || "·").toUpperCase().replace(/[<>&"']/g, "");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#111"/>` +
    `<text x="32" y="44" font-family="Helvetica,Arial,sans-serif" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Íconos de la pestaña con la marca del estudio (sin estudio: el genérico del navegador). */
export function studioIcons(brand: StudioBrandInfo | null): Metadata["icons"] {
  if (!brand) return undefined;
  if (brand.logoUrl) return { icon: brand.logoUrl, apple: brand.logoUrl };
  const icon = initialIcon(brand.name);
  return { icon, apple: icon };
}

/**
 * Metadata de una página que ve el cliente: "Página · Estudio" (sin Hi Dopa
 * Cloud) y el logo del estudio como ícono. Sin estudio conocido, solo la página.
 */
export function studioMetadata(page: string, brand: StudioBrandInfo | null, extra: Metadata = {}): Metadata {
  const icons = studioIcons(brand);
  return {
    ...extra,
    title: { absolute: brand ? `${page} · ${brand.name}` : page },
    ...(icons ? { icons } : {}),
  };
}
