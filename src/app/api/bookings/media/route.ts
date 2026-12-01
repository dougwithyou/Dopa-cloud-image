import { NextResponse } from "next/server";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { MEDIA_BUCKET, MEDIA_FOLDERS, mediaContentType } from "@/lib/bookings/media-rules";
import { jsonError, readJson } from "@/lib/bookings/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({ folder: z.enum(MEDIA_FOLDERS), ext: z.string().regex(/^[a-z0-9]{2,5}$/i) });

/**
 * Enlace firmado para subir una foto o música de landings/extras. La ruta
 * siempre empieza por el creator_id: nadie puede escribir en la carpeta de
 * otro fotógrafo.
 */
export async function POST(req: Request) {
  const ctx = await getCreatorContext();
  if (!ctx) return jsonError(401, "unauthorized");
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const { folder } = parsed.data;
  const ext = parsed.data.ext.toLowerCase() === "jpeg" ? "jpg" : parsed.data.ext.toLowerCase();
  const contentType = mediaContentType(folder, ext);
  if (!contentType) return jsonError(400, "invalid_type");

  const path = `${ctx.creator.id}/${folder}/${crypto.randomUUID()}.${ext}`;
  const storage = createAdminClient().storage.from(MEDIA_BUCKET);
  const { data, error } = await storage.createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[bookings/media] no se pudo firmar la subida", error);
    return jsonError(500, "sign_failed");
  }
  return NextResponse.json({
    path,
    token: data.token,
    contentType,
    publicUrl: storage.getPublicUrl(path).data.publicUrl,
  });
}
