// Reglas de los archivos de landings y extras (bucket público booking-media).
// Compartidas por el navegador y el servidor.

export const MEDIA_BUCKET = "booking-media";
export const MEDIA_FOLDERS = ["hero", "gallery", "about", "music", "products", "signature", "logo"] as const;
export type MediaFolder = (typeof MEDIA_FOLDERS)[number];

export const IMAGE_TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
// iOS suele reportar un tipo vacío o raro para el audio descargado (y lo pone
// gris con un accept genérico): se valida por extensión y se fija el tipo.
export const MUSIC_TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
};
export const MUSIC_ACCEPT = ["audio/*", ...Object.keys(MUSIC_TYPES).map((ext) => `.${ext}`), "audio/mpeg", "audio/mp4"].join(",");
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_MUSIC_BYTES = 8 * 1024 * 1024;

/** Tipo de contenido permitido para la carpeta y extensión, o null. */
export function mediaContentType(folder: MediaFolder, ext: string): string | null {
  const e = ext.toLowerCase();
  return folder === "music" ? MUSIC_TYPES[e] ?? null : IMAGE_TYPES[e] ?? null;
}

/**
 * ¿La URL es un archivo público del propio estudio en `booking-media`?
 * Se usa antes de que el servidor descargue una imagen (la firma del estudio
 * en el PDF), para que no pueda apuntar a otro sitio ni a otro estudio.
 */
export function isOwnMediaUrl(url: string | null | undefined, creatorId: string, supabaseUrl: string | undefined): boolean {
  if (!url || !supabaseUrl) return false;
  const base = `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${MEDIA_BUCKET}/${creatorId}/`;
  return url.startsWith(base) && /^[\w/-]+\.\w+$/.test(url.slice(base.length)) && !url.includes("..");
}
