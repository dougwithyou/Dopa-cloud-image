/**
 * Versiones de cada foto, guardadas en R2 junto al original:
 * - thumb: cuadrículas y portadas pequeñas (lado mayor 800 px, WebP calidad 50).
 * - preview: la foto abierta en pantalla completa (lado mayor 2048 px, WebP calidad 70).
 * - social: descarga "para redes" (lado mayor 2000 px, JPEG calidad 88, sin
 *   datos EXIF como la ubicación). La descarga "para impresión" es el original.
 */
export const VARIANT_SPECS = {
  thumb: { maxSize: 800, quality: 50, ext: "webp", contentType: "image/webp" },
  preview: { maxSize: 2048, quality: 70, ext: "webp", contentType: "image/webp" },
  social: { maxSize: 2000, quality: 88, ext: "jpg", contentType: "image/jpeg" },
} as const;

/** Tamaño de la vista previa al compartir un enlace (WhatsApp, iMessage, Facebook…). */
export const SHARE_CARD = { width: 1200, height: 630 } as const;

/**
 * Recorte de una foto para la vista previa al compartir (proporción de
 * SHARE_CARD). Con punto de enfoque (0–100, el que eligió el fotógrafo) la
 * franja se centra ahí; sin él, en una foto vertical queda a un 36 % de la
 * altura, donde suelen estar las caras, y en una horizontal, centrada.
 */
export function shareCrop(
  width: number,
  height: number,
  focal?: { x: number; y: number } | null,
): { left: number; top: number; width: number; height: number } {
  const ratio = SHARE_CARD.width / SHARE_CARD.height;
  const clamp = (v: number, max: number) => Math.round(Math.min(Math.max(v, 0), max));
  if (width / height > ratio) {
    const w = Math.round(height * ratio);
    const center = focal ? (width * focal.x) / 100 : width / 2;
    return { left: clamp(center - w / 2, width - w), top: 0, width: w, height };
  }
  const h = Math.min(height, Math.round(width / ratio));
  const center = focal ? (height * focal.y) / 100 : width < height ? height * 0.36 : height / 2;
  return { left: 0, top: clamp(center - h / 2, height - h), width, height: h };
}

export type VariantName = keyof typeof VARIANT_SPECS;
export const VARIANT_NAMES = Object.keys(VARIANT_SPECS) as VariantName[];

/**
 * Versión del juego de variantes. Si se agrega una variante nueva, se sube y
 * las fotos anteriores se completan solas (assets.variants_version).
 * 1 = thumb + preview · 2 = + social.
 */
export const VARIANTS_VERSION = 2;
/** Desde qué versión existe cada variante. */
export const VARIANT_SINCE: Record<VariantName, number> = { thumb: 1, preview: 1, social: 2 };

/** ¿La foto ya tiene esta versión? */
export function hasVariant(
  asset: { kind: string; variants_at: string | null; variants_version?: number | null },
  name: VariantName,
): boolean {
  return asset.kind === "photo" && !!asset.variants_at && (asset.variants_version ?? 1) >= VARIANT_SINCE[name];
}

/** creators/…/photos/<id>-foto.jpg → creators/…/variants/<id>-foto.jpg.thumb.webp */
export function variantKey(r2Key: string, name: VariantName): string {
  return `${r2Key.replace("/photos/", "/variants/")}.${name}.${VARIANT_SPECS[name].ext}`;
}

/** Nombre del archivo "para redes": P1186628.CR3 → P1186628.jpg */
export function socialFileName(fileName: string): string {
  const stem = fileName.replace(/\.[^./\\]+$/, "") || "foto";
  return `${stem}.jpg`;
}

/** Cómo quiere el cliente sus fotos al descargarlas. */
export type DownloadQuality = "print" | "social";
