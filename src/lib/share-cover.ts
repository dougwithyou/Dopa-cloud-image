import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseDesign } from "@/lib/gallery-design";
import type { AssetRow } from "@/types/database";

export type CoverAsset = Pick<AssetRow, "id" | "kind" | "r2_key" | "variants_at" | "variants_version">;

/** Foto de portada de una galería: la elegida en el diseño o, si no hay, la primera. */
export async function findGalleryCover(gallery: { id: string; design: unknown }): Promise<CoverAsset | null> {
  const design = parseDesign(gallery.design);
  const query = createAdminClient()
    .from("assets")
    .select("id, kind, r2_key, variants_at, variants_version")
    .eq("project_id", gallery.id)
    .eq("kind", "photo")
    .eq("upload_status", "complete");
  const { data } = design.coverAssetId
    ? await query.eq("id", design.coverAssetId).maybeSingle()
    : await query.order("created_at").limit(1).maybeSingle();
  return data ?? null;
}

/**
 * Ruta de la imagen para compartir. Lleva la portada y la fecha de sus
 * versiones para que, si se cambia la portada, WhatsApp y el CDN pidan la nueva.
 */
export function shareCoverPath(token: string, cover: CoverAsset): string {
  const stamp = cover.variants_at ? Date.parse(cover.variants_at).toString(36) : "0";
  return `/api/share/${token}/cover?v=${cover.id.slice(0, 8)}-${stamp}`;
}
