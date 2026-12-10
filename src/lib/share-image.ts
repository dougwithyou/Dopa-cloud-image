import "server-only";
import { headers } from "next/headers";
import { SHARE_CARD } from "@/lib/image-variants";

/** Origen del enlace tal como se compartió ({slug}.hidopacloud.com, dominio propio o la app). */
export async function requestOrigin(): Promise<string | null> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return null;
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Huella corta de lo que define la imagen, para que un cambio de foto cambie la URL. */
export function shareStamp(...parts: (string | number | null | undefined)[]): string {
  let h = 5381;
  for (const c of parts.join("|")) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

/**
 * Metadata de la vista previa al compartir un enlace (WhatsApp, iMessage,
 * Facebook, Telegram): siempre en inglés, para que sirva a todos los clientes.
 */
export function sharePreview(opts: { title: string; description: string; siteName: string; imageUrl: string | null }) {
  const image = opts.imageUrl ? { url: opts.imageUrl, ...SHARE_CARD, alt: opts.title } : null;
  return {
    openGraph: {
      title: opts.title,
      description: opts.description,
      siteName: opts.siteName,
      type: "website" as const,
      locale: "en_US",
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: image ? ("summary_large_image" as const) : ("summary" as const),
      title: opts.title,
      description: opts.description,
      ...(image ? { images: [image.url] } : {}),
    },
  };
}

/** Respuesta con la imagen de la vista previa (JPEG 1200×630). */
export async function shareImageResponse(source: Buffer, focal?: { x: number; y: number } | null): Promise<Response> {
  // sharp se carga solo aquí.
  const { renderShareCard } = await import("@/lib/image-render");
  const image = await renderShareCard(source, focal);
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(image.length),
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

/** Descarga una foto pública del estudio (bucket de Reservas) para la vista previa. */
export async function fetchPublicMedia(url: string): Promise<Buffer | null> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}
