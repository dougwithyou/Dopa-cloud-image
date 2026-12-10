import { loadStudio, loadStudioHome } from "@/lib/bookings/public";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { fetchPublicMedia, shareImageResponse } from "@/lib/share-image";

export const dynamic = "force-dynamic";

/** Imagen de la vista previa al compartir la página principal de un estudio: su portada. */
export async function GET(_req: Request, { params }: { params: Promise<{ studio: string }> }) {
  const studio = await loadStudio((await params).studio);
  const home = studio ? await loadStudioHome(studio.id) : null;
  const url = home?.home_cover_url;
  if (!studio || !home || !isOwnMediaUrl(url, studio.id, process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return new Response(null, { status: 404 });
  }
  try {
    const source = await fetchPublicMedia(url!);
    if (!source) return new Response(null, { status: 404 });
    return await shareImageResponse(source, { x: home.home_cover_focal_x, y: home.home_cover_focal_y });
  } catch (err) {
    console.error("[og-home]", studio.id, err instanceof Error ? err.message : err);
    return new Response(null, { status: 404 });
  }
}
