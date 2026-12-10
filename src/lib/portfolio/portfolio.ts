/**
 * Portafolio del estudio: reglas puras (sin servidor), para poder probarlas.
 * Las fotos se guardan en portfolio/{creatorId}/{itemId}.{thumb|preview}.webp.
 */
import { LANDING_SLUG, slugify } from "../landing/slug.ts";

/** Fotos que se copian en cada llamada (el panel manda tandas de este tamaño). */
export const PORTFOLIO_BATCH = 20;
export const PORTFOLIO_SECTION_TITLE_MAX = 60;

/** Dirección de una carpeta a partir de su nombre, sin repetir las existentes. */
export function sectionSlug(title: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const base = slugify(title).slice(0, 70).replace(/-$/, "") || "carpeta";
  if (!used.has(base) && LANDING_SLUG.test(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!used.has(candidate)) return candidate;
  }
}

/** Claves en R2 de las dos versiones de una foto del portafolio. */
export function portfolioKeys(creatorId: string, itemId: string) {
  const base = `portfolio/${creatorId}/${itemId}`;
  return { thumb: `${base}.thumb.webp`, preview: `${base}.preview.webp` };
}

/** Mueve un elemento una posición arriba (-1) o abajo (+1). Devuelve el nuevo orden. */
export function moveInOrder<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const next = [...list];
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return next;
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/**
 * Reparte las fotos en columnas para el mosaico, siempre a la más baja, así
 * el orden se lee de izquierda a derecha y las columnas quedan parejas.
 */
export function masonryColumns<T extends { width: number; height: number }>(items: readonly T[], columns: number): T[][] {
  const cols: T[][] = Array.from({ length: Math.max(1, columns) }, () => []);
  const heights = cols.map(() => 0);
  for (const item of items) {
    const i = heights.indexOf(Math.min(...heights));
    cols[i].push(item);
    heights[i] += item.height / item.width;
  }
  return cols;
}
