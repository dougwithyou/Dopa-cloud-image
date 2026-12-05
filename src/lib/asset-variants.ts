import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteObject, getObjectBuffer, putObject, signDownloadUrl } from "@/lib/r2";
import { variantKey, VARIANT_CONTENT_TYPE, type VariantName } from "@/lib/image-variants";
import type { AssetRow } from "@/types/database";

type VariantAsset = Pick<AssetRow, "id" | "kind" | "r2_key" | "variants_at">;

export interface MediaUrls {
  /** Original (descargas, ZIP, impresiones). */
  url: string;
  /** Cuadrícula: miniatura si ya existe; si no, el original. */
  thumbUrl: string;
  /** Foto abierta: vista previa si ya existe; si no, el original. */
  previewUrl: string;
}

/**
 * URLs firmadas de un archivo. Las versiones livianas se firman con la fecha
 * del día para que el navegador las guarde en caché.
 */
export async function signMediaUrls(asset: VariantAsset, opts: { stableForDay?: boolean } = {}): Promise<MediaUrls> {
  const url = await signDownloadUrl(asset.r2_key, { disposition: "inline", stableForDay: opts.stableForDay });
  if (asset.kind !== "photo" || !asset.variants_at) return { url, thumbUrl: url, previewUrl: url };
  const [thumbUrl, previewUrl] = await Promise.all(
    (["thumb", "preview"] as VariantName[]).map((v) => signDownloadUrl(variantKey(asset.r2_key, v), { stableForDay: true })),
  );
  return { url, thumbUrl, previewUrl };
}

/** Crea la miniatura y la vista previa de una foto. Devuelve true si quedaron listas. */
export async function generateAssetVariants(assetId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: claimed, error } = await admin.rpc("claim_asset_variants", { p_asset_id: assetId });
  if (error) {
    console.error("[variants] claim", assetId, error.message);
    return false;
  }
  const asset = claimed?.[0];
  if (!asset) return false; // ya está lista, en proceso, no es foto o falló 3 veces
  try {
    const started = Date.now();
    // sharp se carga solo aquí: las páginas que muestran fotos no lo necesitan.
    const { renderVariants } = await import("@/lib/image-render");
    const original = await getObjectBuffer(asset.r2_key);
    const variants = await renderVariants(original);
    await Promise.all(
      (Object.keys(variants) as VariantName[]).map((v) => putObject(variantKey(asset.r2_key, v), variants[v], VARIANT_CONTENT_TYPE)),
    );
    await admin.from("assets").update({ variants_at: new Date().toISOString(), variants_claimed_at: null }).eq("id", asset.id);
    console.info(
      `[variants] ${asset.id}: ${(original.length / 1e6).toFixed(1)} MB → ${(variants.preview.length / 1e3).toFixed(0)} KB / ${(variants.thumb.length / 1e3).toFixed(0)} KB en ${Date.now() - started} ms`,
    );
    return true;
  } catch (err) {
    console.error("[variants] no se pudieron crear", asset.id, err instanceof Error ? err.message : err);
    await admin.from("assets").update({ variants_claimed_at: null }).eq("id", asset.id);
    return false;
  }
}

/**
 * Procesa fotos que todavía no tienen sus versiones (las subidas antes de esta
 * función o las que fallaron), de una en una, hasta el límite o el tiempo dado.
 */
export async function generatePendingVariants(opts: { projectId?: string; limit?: number; budgetMs?: number } = {}): Promise<number> {
  const deadline = Date.now() + (opts.budgetMs ?? 45_000);
  let query = createAdminClient()
    .from("assets")
    .select("id")
    .eq("kind", "photo")
    .eq("upload_status", "complete")
    .is("variants_at", null)
    .lt("variants_attempts", 3)
    .order("created_at")
    .limit(opts.limit ?? 25);
  if (opts.projectId) query = query.eq("project_id", opts.projectId);
  const { data, error } = await query;
  if (error) {
    console.error("[variants] pendientes", error.message);
    return 0;
  }
  let done = 0;
  for (const { id } of data ?? []) {
    if (Date.now() > deadline) break;
    if (await generateAssetVariants(id)) done++;
  }
  return done;
}

/**
 * Si a alguna foto de la lista le faltan sus versiones, las crea después de
 * responder (no hace esperar a quien mira la galería).
 */
export function scheduleMissingVariants(projectId: string, assets: Pick<AssetRow, "kind" | "variants_at" | "variants_attempts">[]): void {
  if (!assets.some((a) => a.kind === "photo" && !a.variants_at && a.variants_attempts < 3)) return;
  after(() => generatePendingVariants({ projectId }).then(() => undefined));
}

/** Borra las versiones livianas de una foto (al borrar el archivo). */
export async function deleteAssetVariants(r2Key: string): Promise<void> {
  await Promise.all((["thumb", "preview"] as VariantName[]).map((v) => deleteObject(variantKey(r2Key, v)).catch(() => undefined)));
}
