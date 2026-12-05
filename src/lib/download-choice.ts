import { socialFileName, type DownloadQuality } from "./image-variants.ts";

export type { DownloadQuality };

/** Lo mínimo de un archivo de la galería para descargarlo. */
export interface DownloadableMedia {
  id: string;
  kind: "photo" | "video";
  file_name: string;
  size_bytes: number;
  /** Original. */
  url: string;
  /** Versión para redes (JPEG de 2000 px), si ya existe. */
  socialUrl?: string;
}

export interface PickedFile {
  url: string;
  fileName: string;
  /** Tamaño exacto (el original); se desconoce en la versión para redes. */
  size?: number;
  /** Aproximado, para la barra de progreso. */
  approxSize: number;
}

/** Una foto de 2000 px en JPEG pesa ~0,5–1,5 MB. */
const SOCIAL_APPROX_BYTES = 1_000_000;

/**
 * Qué archivo se entrega según lo que eligió el cliente. Para redes: la versión
 * de 2000 px si existe; los videos y las fotos aún sin esa versión van en
 * original.
 */
export function pickFile(m: DownloadableMedia, quality: DownloadQuality): PickedFile {
  if (quality === "social" && m.kind === "photo" && m.socialUrl) {
    return {
      url: m.socialUrl,
      fileName: socialFileName(m.file_name),
      approxSize: Math.min(m.size_bytes, SOCIAL_APPROX_BYTES),
    };
  }
  return { url: m.url, fileName: m.file_name, size: m.size_bytes, approxSize: m.size_bytes };
}

/** Enlace de descarga individual (ruta del servidor) con la calidad elegida. */
export function hrefWithQuality(href: string, quality: DownloadQuality): string {
  if (quality !== "social") return href;
  return `${href}${href.includes("?") ? "&" : "?"}v=social`;
}

/** Nombre del ZIP: "fall-nelly.zip" o "fall-nelly-redes.zip". */
export function zipFileName(prefix: string, quality: DownloadQuality, socialSuffix: string): string {
  return quality === "social" ? `${prefix}-${socialSuffix}.zip` : `${prefix}.zip`;
}
