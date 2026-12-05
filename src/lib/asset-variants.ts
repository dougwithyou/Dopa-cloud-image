import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteObject, getObjectBuffer, putObject, signDownloadUrl } from "@/lib/r2";
import { hasVariant, variantKey, VARIANT_NAMES, VARIANT_SPECS, VARIANTS_VERSION } from "@/lib/image-variants";
import type { AssetRow } from "@/types/database";

type VariantAsset = Pick<AssetRow, "id" | "kind" | "r2_key" | "variants_at"> & { variants_version?: number | null };

export interface MediaUrls {
  /** Original (descargas, ZIP, impresiones). */
  url: string;
  /** Cuadrícula: miniatura si ya existe; si no, el original. */
  thumbUrl: string;
  /** Foto abierta: vista previa si ya existe; si no, el original. */
  previewUrl: string;
  /** Descarga "para redes" (JPEG de 2000 px), solo si ya existe. */
  socialUrl?: string;
}

/**
 * URLs firmadas de un archivo. Las versiones livianas se firman con la fecha
 * del día para que el navegador las guarde en caché.
 */
export async function signMediaUrls(asset: VariantAsset, opts: { stableForDay?: boolean } = {}): Promise<MediaUrls> {
  const url = await signDownloadUrl(asset.r2_key, { disposition: "inline", stableForDay: opts.stableForDay });
  if (!hasVariant(asset, "thumb")) return { url, thumbUrl: url, previewUrl: url };
  const sign = (v: "thumb" | "preview" | "social") => signDownloadUrl(variantKey(asset.r2_key, v), { stableForDay: true });
  const [thumbUrl, previewUrl, socialUrl] = await Promise.all([
    sign("thumb"),
    sign("preview"),
    hasVariant(asset, "social") ? sign("social") : undefined,
  ]);
  return { url, thumbUrl, previewUrl, ...(socialUrl ? { socialUrl } : {}) };
}

/** Crea todas las versiones de una foto. Devuelve true si quedaron listas. */
export async function generateAssetVariants(assetId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: claimed, error } = await admin.rpc("claim_asset_variants", { p_asset_id: assetId, p_version: VARIANTS_VERSION });
  if (error) {
    console.error("[variants] claim", assetId, error.message);
    return false;
  }
  const asset = claimed?.[0];
  if (!asset) return false; // ya está al día, en proceso, no es foto o falló 3 veces
  try {
    const started = Date.now();
    // sharp se carga solo aquí: las páginas que muestran fotos no lo necesitan.
    const { renderVariants } = await import("@/lib/image-render");
    const original = await getObjectBuffer(asset.r2_key);
    const variants = await renderVariants(original);
    await Promise.all(
      VARIANT_NAMES.map((v) => putObject(variantKey(asset.r2_key, v), variants[v], VARIANT_SPECS[v].contentType)),
    );
    await admin
      .from("assets")
      .update({
        variants_at: new Date().toISOString(),
        variants_version: VARIANTS_VERSION,
        variants_attempts: 0,
        variants_claimed_at: null,
      })
      .eq("id", asset.id);
    const kb = (b: Buffer) => `${(b.length / 1e3).toFixed(0)} KB`;
    console.info(
      `[variants] ${asset.id}: ${(original.length / 1e6).toFixed(1)} MB → vista ${kb(variants.preview)} / miniatura ${kb(variants.thumb)} / redes ${kb(variants.social)} en ${Date.now() - started} ms`,
    );
    return true;
  } catch (err) {
    console.error("[variants] no se pudieron crear", asset.id, err instanceof Error ? err.message : err);
    await admin.from("assets").update({ variants_claimed_at: null }).eq("id", asset.id);
    return false;
  }
}

/**
 * Procesa fotos a las que les falta alguna versión (las subidas antes de esta
 * función, las de una versión anterior o las que fallaron), de a dos a la vez,
 * hasta el límite o el tiempo dado.
 */
export async function generatePendingVariants(opts: { projectId?: string; limit?: number; budgetMs?: number } = {}): Promise<number> {
  const deadline = Date.now() + (opts.budgetMs ?? 45_000);
  let query = createAdminClient()
    .from("assets")
    .select("id")
    .eq("kind", "photo")
    .eq("upload_status", "complete")
    .or(`variants_at.is.null,variants_version.lt.${VARIANTS_VERSION}`)
    .lt("variants_attempts", 3)
    .order("created_at")
    .limit(opts.limit ?? 25);
  if (opts.projectId) query = query.eq("project_id", opts.projectId);
  const { data, error } = await query;
  if (error) {
    console.error("[variants] pendientes", error.message);
    return 0;
  }
  const queue = (data ?? []).map((r) => r.id);
  let done = 0;
  const worker = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      if (Date.now() > deadline) return;
      if (await generateAssetVariants(id)) done++;
    }
  };
  await Promise.all([worker(), worker()]);
  return done;
}

/**
 * Si a alguna foto de la lista le faltan sus versiones, las crea después de
 * responder (no hace esperar a quien mira la galería).
 */
export function scheduleMissingVariants(
  projectId: string,
  assets: (Pick<AssetRow, "kind" | "variants_at" | "variants_attempts"> & { variants_version?: number | null })[],
): void {
  const missing = (a: (typeof assets)[number]) =>
    a.kind === "photo" && (!a.variants_at || (a.variants_version ?? 1) < VARIANTS_VERSION) && a.variants_attempts < 3;
  if (!assets.some(missing)) return;
  after(() => generatePendingVariants({ projectId }).then(() => undefined));
}

/** Borra las versiones livianas de una foto (al borrar el archivo). */
export async function deleteAssetVariants(r2Key: string): Promise<void> {
  await Promise.all(VARIANT_NAMES.map((v) => deleteObject(variantKey(r2Key, v)).catch(() => undefined)));
}
