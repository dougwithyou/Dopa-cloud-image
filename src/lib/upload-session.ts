import "server-only";
import { getUploadContext } from "@/lib/upload-auth";
import type { AssetRow } from "@/types/database";

/**
 * Carga un asset 'pending' del creador autenticado (sesión o token personal).
 * La consulta filtra por creator_id (y con sesión, además, RLS).
 */
export async function loadPendingAsset(req: Request, assetId: string): Promise<
  | { ok: true; asset: AssetRow & { r2_key: string; r2_upload_id: string } }
  | { ok: false; status: number; error: string }
> {
  const ctx = await getUploadContext(req);
  if (!ctx) return { ok: false, status: 401, error: "No autenticado" };

  const { data: asset } = await ctx.supabase
    .from("assets")
    .select("*")
    .eq("id", assetId)
    .eq("creator_id", ctx.creator.id)
    .maybeSingle();

  if (!asset) return { ok: false, status: 404, error: "Archivo no encontrado" };
  if (asset.upload_status !== "pending" || !asset.r2_key || !asset.r2_upload_id) {
    return { ok: false, status: 409, error: "La subida ya no está en curso" };
  }
  return { ok: true, asset: asset as AssetRow & { r2_key: string; r2_upload_id: string } };
}
