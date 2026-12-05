"use client";

import { createClient } from "@supabase/supabase-js";
import { MEDIA_BUCKET, type MediaFolder } from "@/lib/bookings/media-rules";

// Subida desde el navegador: el servidor firma la ruta (con el creator_id) y
// el archivo va directo a Supabase Storage, sin pasar por Vercel.

const MAX_SIDE = 2400;
const MAX_LOGO_SIDE = 1200;

/**
 * Reduce fotos grandes (lado mayor 2400 px, JPEG). No recorta.
 * Con `png` (logos) conserva la transparencia y limita el lado mayor a 1200 px.
 */
export async function downscaleImage(file: File, { png = false }: { png?: boolean } = {}): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const scale = Math.min(1, (png ? MAX_LOGO_SIDE : MAX_SIDE) / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => png
        ? canvas.toBlob((blob) => resolve(blob ?? file), "image/png")
        : canvas.toBlob((blob) => resolve(blob ?? file), "image/jpeg", 0.88));
  } finally {
    URL.revokeObjectURL(url);
  }
}

let storageClient: ReturnType<typeof createClient> | null = null;
function storage() {
  storageClient ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return storageClient.storage.from(MEDIA_BUCKET);
}

/** Sube el archivo y devuelve su URL pública. */
export async function uploadBookingMedia(folder: MediaFolder, file: Blob, ext: string): Promise<string> {
  const res = await fetch("/api/bookings/media", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder, ext }),
  });
  if (!res.ok) throw new Error(`sign_${res.status}`);
  const { path, token, contentType, publicUrl } = (await res.json()) as {
    path: string;
    token: string;
    contentType: string;
    publicUrl: string;
  };
  const { error } = await storage().uploadToSignedUrl(path, token, file, { contentType, cacheControl: "31536000" });
  if (error) throw error;
  return publicUrl;
}
