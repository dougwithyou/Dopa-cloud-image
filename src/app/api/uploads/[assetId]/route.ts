import { NextResponse } from "next/server";
import { loadPendingAsset } from "@/lib/upload-session";
import { abortMultipartUpload, listUploadedParts } from "@/lib/r2";
import { partPlan } from "@/lib/upload-rules";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Estado de una subida en curso, para reanudarla: el plan de partes y las
 * partes que R2 ya recibió. 404/409 si la subida ya no existe.
 */
export async function GET(req: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await params;
  const loaded = await loadPendingAsset(req, assetId);
  if (!loaded.ok) return NextResponse.json({ error: loaded.error }, { status: loaded.status });
  const { asset } = loaded;
  const plan = partPlan(asset.size_bytes);
  try {
    const parts = await listUploadedParts(asset.r2_key, asset.r2_upload_id);
    return NextResponse.json({ assetId: asset.id, ...plan, parts: parts.filter((p) => p.partNumber <= plan.partCount) });
  } catch (err) {
    // NoSuchUpload: R2 ya no tiene el multipart (expiró); hay que empezar de nuevo.
    if ((err as { name?: string }).name === "NoSuchUpload") {
      await createAdminClient().from("assets").delete().eq("id", assetId).eq("upload_status", "pending");
      return NextResponse.json({ error: "gone" }, { status: 404 });
    }
    throw err;
  }
}

/** Aborta una subida en curso y libera el espacio reservado. */
export async function DELETE(req: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await params;
  const loaded = await loadPendingAsset(req, assetId);
  if (!loaded.ok) return NextResponse.json({ error: loaded.error }, { status: loaded.status });

  await abortMultipartUpload(loaded.asset.r2_key, loaded.asset.r2_upload_id);
  await createAdminClient().from("assets").delete().eq("id", assetId).eq("upload_status", "pending");
  return NextResponse.json({ aborted: true });
}
