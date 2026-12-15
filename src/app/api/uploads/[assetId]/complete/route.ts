import { getI18n } from "@/i18n/server";
import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { loadPendingAsset } from "@/lib/upload-session";
import { completeMultipartUpload, deleteObject, getObjectRange, headObject } from "@/lib/r2";
import { partPlan } from "@/lib/upload-rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateAssetVariants } from "@/lib/asset-variants";
import { probeVideo } from "@/lib/video-probe";
import { videoRejection } from "@/lib/video-messages";

export const dynamic = "force-dynamic";
// Tiempo para crear la miniatura y la vista previa después de responder.
export const maxDuration = 60;

const Body = z.object({
  parts: z
    .array(z.object({ partNumber: z.number().int().min(1).max(10_000), etag: z.string().min(1).max(200) }))
    .min(1)
    .max(10_000),
});

/**
 * Cierra el multipart upload, comprueba en R2 el tamaño real del objeto y
 * marca el asset como upload_status = 'complete'.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ assetId: string }> }) {
  const a = (await getI18n()).t.api;
  const { assetId } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: a.invalidRequest }, { status: 400 });

  const loaded = await loadPendingAsset(req, assetId);
  if (!loaded.ok) return NextResponse.json({ error: loaded.error }, { status: loaded.status });
  const { asset } = loaded;

  const { partCount } = partPlan(asset.size_bytes);
  const numbers = new Set(parsed.data.parts.map((p) => p.partNumber));
  if (numbers.size !== partCount || [...numbers].some((n) => n > partCount)) {
    return NextResponse.json({ error: a.partsMismatch }, { status: 400 });
  }

  try {
    await completeMultipartUpload(asset.r2_key, asset.r2_upload_id, parsed.data.parts);
  } catch (err) {
    console.error("[uploads] completeMultipartUpload", err);
    return NextResponse.json({ error: a.completeFailed }, { status: 502 });
  }

  const admin = createAdminClient();
  const head = await headObject(asset.r2_key);

  // El tamaño real no puede superar el reservado (las URLs prefirmadas no
  // limitan el tamaño de cada parte, así que se verifica aquí).
  if (!head || head.size > asset.size_bytes || head.size === 0) {
    await deleteObject(asset.r2_key).catch(() => undefined);
    await admin.from("assets").delete().eq("id", asset.id);
    return NextResponse.json({ error: a.fileMismatch }, { status: 400 });
  }

  // Video: se entrega tal cual, así que se confirma aquí (leyendo solo las
  // cabeceras) que sea H.264 y hasta 4K. El navegador ya lo revisó antes de
  // subirlo; esto cubre a quien se salte esa revisión.
  if (asset.kind === "video") {
    const probe = await probeVideo((offset, length) => getObjectRange(asset.r2_key, offset, length), head.size);
    if (!probe.ok) {
      await deleteObject(asset.r2_key).catch(() => undefined);
      await admin.from("assets").delete().eq("id", asset.id);
      return NextResponse.json({ error: videoRejection(a, probe), code: "video_rejected" }, { status: 415 });
    }
  }

  const { data, error } = await admin
    .from("assets")
    .update({
      upload_status: "complete",
      size_bytes: head.size,
      r2_upload_id: null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", asset.id)
    .eq("upload_status", "pending")
    .select("id, kind, file_name, size_bytes, upload_status")
    .single();
  if (error) {
    console.error("[uploads] marcar complete", error);
    return NextResponse.json({ error: a.registerFailed }, { status: 500 });
  }

  // Miniatura y vista previa, sin hacer esperar a quien sube.
  if (data.kind === "photo") after(() => generateAssetVariants(data.id).then(() => undefined));

  return NextResponse.json({ asset: data });
}
