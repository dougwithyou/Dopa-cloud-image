import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { signDownloadUrl } from "@/lib/r2";
import { hasVariant, socialFileName, variantKey } from "@/lib/image-variants";

export const dynamic = "force-dynamic";

/**
 * Descarga de un archivo. Sirve para creador y cliente: la consulta se hace
 * con la sesión del usuario, así que RLS decide si puede verlo (para clientes
 * incluye: proyecto publicado + portal abierto / periodo de gracia).
 * Responde con un redirect a una URL prefirmada de R2 de corta duración.
 * ?v=social entrega la versión para redes (JPEG de 2000 px) si existe.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await params;
  const { supabase, user } = await getSession();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: asset } = await supabase
    .from("assets")
    .select("id, kind, r2_key, file_name, upload_status, variants_at, variants_version")
    .eq("id", assetId)
    .maybeSingle();

  if (!asset || asset.upload_status !== "complete") {
    return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });
  }

  const inline = req.nextUrl.searchParams.get("inline") === "1";
  const social = req.nextUrl.searchParams.get("v") === "social" && hasVariant(asset, "social");
  const url = await signDownloadUrl(social ? variantKey(asset.r2_key, "social") : asset.r2_key, {
    fileName: social ? socialFileName(asset.file_name) : asset.file_name,
    disposition: inline ? "inline" : "attachment",
    expiresIn: 300,
  });
  return NextResponse.redirect(url, 302);
}
