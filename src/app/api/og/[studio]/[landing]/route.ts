import { loadPublishedLanding, loadStudio } from "@/lib/bookings/public";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { fetchPublicMedia, shareImageResponse } from "@/lib/share-image";

export const dynamic = "force-dynamic";

/** Imagen de la vista previa al compartir una landing publicada: su foto principal. */
export async function GET(_req: Request, { params }: { params: Promise<{ studio: string; landing: string }> }) {
  const { studio: studioSlug, landing } = await params;
  const studio = await loadStudio(studioSlug);
  const page = studio ? await loadPublishedLanding(studio.id, landing) : null;
  const url = page?.hero_image_url;
  if (!studio || !page || !isOwnMediaUrl(url, studio.id, process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return new Response(null, { status: 404 });
  }
  try {
    const source = await fetchPublicMedia(url!);
    if (!source) return new Response(null, { status: 404 });
    return await shareImageResponse(source, { x: page.hero_focal_x, y: page.hero_focal_y });
  } catch (err) {
    console.error("[og-landing]", page.id, err instanceof Error ? err.message : err);
    return new Response(null, { status: 404 });
  }
}
