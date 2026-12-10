import { findSharedGallery } from "@/lib/share";
import { findGalleryCover } from "@/lib/share-cover";
import { getObjectBuffer } from "@/lib/r2";
import { hasVariant, variantKey } from "@/lib/image-variants";
import { shareImageResponse } from "@/lib/share-image";

export const dynamic = "force-dynamic";

/**
 * Imagen de la vista previa al compartir el enlace de una galería (WhatsApp,
 * iMessage, Facebook…): la foto de portada a 1200×630. Es pública, como la
 * portada que ya se ve de fondo en el formulario de acceso; solo existe
 * mientras la galería se comparte por enlace.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const gallery = await findSharedGallery(token);
  const cover = gallery ? await findGalleryCover(gallery) : null;
  if (!cover) return new Response(null, { status: 404 });

  // Se parte de la versión liviana (2000 px) si existe: el original puede pesar mucho o ser RAW.
  const source = hasVariant(cover, "social")
    ? variantKey(cover.r2_key, "social")
    : hasVariant(cover, "preview")
      ? variantKey(cover.r2_key, "preview")
      : cover.r2_key;
  try {
    return await shareImageResponse(await getObjectBuffer(source));
  } catch (err) {
    console.error("[share-cover]", gallery?.id, err instanceof Error ? err.message : err);
    return new Response(null, { status: 404 });
  }
}
