import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { findSharedGallery, hasVisitorAccess } from "@/lib/share";
import { signDownloadUrl } from "@/lib/r2";
import { hasVariant, socialFileName, variantKey } from "@/lib/image-variants";

export const dynamic = "force-dynamic";

/**
 * Descarga para visitantes de una galería compartida por enlace (ya registrados).
 * ?v=social entrega la versión para redes (JPEG de 2000 px) si existe; si no,
 * el original.
 */
export async function GET(req: Request, { params }: { params: Promise<{ token: string; assetId: string }> }) {
  const { token, assetId } = await params;
  const gallery = await findSharedGallery(token);
  if (!gallery || !(await hasVisitorAccess(gallery.id))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data: asset } = await createAdminClient()
    .from("assets")
    .select("kind, r2_key, file_name, variants_at, variants_version")
    .eq("id", assetId)
    .eq("project_id", gallery.id)
    .eq("upload_status", "complete")
    .maybeSingle();
  if (!asset) return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });

  const social = new URL(req.url).searchParams.get("v") === "social" && hasVariant(asset, "social");
  const url = social
    ? await signDownloadUrl(variantKey(asset.r2_key, "social"), {
        fileName: socialFileName(asset.file_name),
        disposition: "attachment",
        expiresIn: 300,
      })
    : await signDownloadUrl(asset.r2_key, { fileName: asset.file_name, disposition: "attachment", expiresIn: 300 });
  return NextResponse.redirect(url, 302);
}
