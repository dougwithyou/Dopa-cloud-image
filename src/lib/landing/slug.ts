/** Dirección de landing: minúsculas, números y guiones (sin acentos). */
export const LANDING_SLUG = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

/** Direcciones que ya usa la página del estudio: ninguna landing puede tomarlas. */
export const RESERVED_LANDING_SLUGS = new Set(["portfolio", "sesiones", "sessions", "bio"]);

/** ¿Sirve como dirección de landing? (formato válido y no reservada). */
export function isLandingSlug(slug: string): boolean {
  return LANDING_SLUG.test(slug) && !RESERVED_LANDING_SLUGS.has(slug);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80)
    .replace(/-$/, "");
}
