/**
 * Versiones livianas de cada foto para mostrarla rápido; la descarga siempre
 * entrega el original.
 * - thumb: cuadrículas y portadas pequeñas (lado mayor 800 px, calidad 50).
 * - preview: la foto abierta en pantalla completa (lado mayor 2048 px, calidad 70).
 */
export const VARIANT_SPECS = {
  thumb: { maxSize: 800, quality: 50 },
  preview: { maxSize: 2048, quality: 70 },
} as const;

export type VariantName = keyof typeof VARIANT_SPECS;
export const VARIANT_CONTENT_TYPE = "image/webp";

/** creators/…/photos/<id>-foto.jpg → creators/…/variants/<id>-foto.jpg.thumb.webp */
export function variantKey(r2Key: string, name: VariantName): string {
  return `${r2Key.replace("/photos/", "/variants/")}.${name}.webp`;
}
