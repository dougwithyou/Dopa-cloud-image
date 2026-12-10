import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateAssetVariants } from "@/lib/asset-variants";
import { hasVariant, variantKey } from "@/lib/image-variants";
import { copyObject, deleteObject, getObjectBuffer, signDownloadUrl } from "@/lib/r2";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, PortfolioItemRow, PortfolioSectionRow } from "@/types/database";
import { portfolioKeys, sectionSlug } from "./portfolio";

type Db = SupabaseClient<Database>;

/** Crea una carpeta al final de la lista, con una dirección que no se repite. */
export async function createSection(db: Db, creatorId: string, title: string): Promise<PortfolioSectionRow | null> {
  const clean = title.trim().slice(0, 60);
  if (!clean) return null;
  const { data: existing } = await db.from("portfolio_sections").select("slug, position").eq("creator_id", creatorId);
  const rows = existing ?? [];
  const position = rows.reduce((max, r) => Math.max(max, r.position + 1), 0);
  const { data } = await db
    .from("portfolio_sections")
    .insert({ creator_id: creatorId, title: clean, slug: sectionSlug(clean, rows.map((r) => r.slug)), position })
    .select("*")
    .single();
  return data;
}

/** Ancho y alto de la miniatura (el mosaico usa su proporción). */
async function measure(key: string): Promise<{ width: number; height: number }> {
  const { default: sharp } = await import("sharp");
  const meta = await sharp(await getObjectBuffer(key)).metadata();
  return { width: meta.width || 4, height: meta.height || 5 };
}

export type AddResult = { added: number; skipped: number };

/**
 * Copia fotos de una galería del estudio a una carpeta del portafolio: sus
 * versiones livianas (miniatura y vista previa) quedan en la carpeta del
 * portafolio en R2, así siguen aunque se borre la galería. Las que ya estaban
 * en la carpeta se saltan.
 */
export async function addPhotosToPortfolio(db: Db, creatorId: string, sectionId: string, assetIds: string[]): Promise<AddResult> {
  const [{ data: section }, { data: assets }, { data: already }] = await Promise.all([
    db.from("portfolio_sections").select("id").eq("id", sectionId).eq("creator_id", creatorId).maybeSingle(),
    db
      .from("assets")
      .select("id, kind, r2_key, variants_at, variants_version, upload_status")
      .in("id", assetIds)
      .eq("creator_id", creatorId)
      .eq("kind", "photo")
      .eq("upload_status", "complete"),
    db.from("portfolio_items").select("source_asset_id, position").eq("section_id", sectionId),
  ]);
  if (!section) return { added: 0, skipped: assetIds.length };
  const inSection = new Set((already ?? []).map((r) => r.source_asset_id));
  let position = (already ?? []).reduce((max, r) => Math.max(max, r.position + 1), 0);
  // En el orden en que se eligieron.
  const order = new Map(assetIds.map((id, i) => [id, i]));
  const todo = (assets ?? []).filter((a) => a.r2_key && !inSection.has(a.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);

  const rows: Omit<PortfolioItemRow, "created_at">[] = [];
  const work = todo.map((asset, i) => ({ asset, position: position + i }));
  position += todo.length;
  // De a 4 a la vez: cada foto son dos copias en R2 y una lectura pequeña.
  for (let i = 0; i < work.length; i += 4) {
    const done = await Promise.all(
      work.slice(i, i + 4).map(async ({ asset, position: pos }) => {
        try {
          let ready = hasVariant(asset, "preview");
          if (!ready) ready = await generateAssetVariants(asset.id);
          if (!ready || !asset.r2_key) return null;
          const id = randomUUID();
          const keys = portfolioKeys(creatorId, id);
          await Promise.all([
            copyObject(variantKey(asset.r2_key, "thumb"), keys.thumb),
            copyObject(variantKey(asset.r2_key, "preview"), keys.preview),
          ]);
          const size = await measure(keys.thumb);
          return {
            id,
            creator_id: creatorId,
            section_id: sectionId,
            source_asset_id: asset.id,
            thumb_key: keys.thumb,
            preview_key: keys.preview,
            width: size.width,
            height: size.height,
            position: pos,
          };
        } catch (e) {
          console.error("[portfolio] add", asset.id, e instanceof Error ? e.message : e);
          return null;
        }
      }),
    );
    for (const row of done) if (row) rows.push(row);
  }
  if (rows.length) {
    const { error } = await db.from("portfolio_items").insert(rows);
    if (error) {
      await removePortfolioFiles(rows);
      throw new Error(error.message);
    }
  }
  return { added: rows.length, skipped: assetIds.length - rows.length };
}

/** Borra de R2 los archivos de estas fotos del portafolio. */
export async function removePortfolioFiles(items: Pick<PortfolioItemRow, "thumb_key" | "preview_key">[]): Promise<void> {
  await Promise.all(
    items.flatMap((item) => [item.thumb_key, item.preview_key]).map((key) => deleteObject(key).catch(() => undefined)),
  );
}

export type PublicPortfolioPhoto = { id: string; thumbUrl: string; previewUrl: string; width: number; height: number };
export type PublicPortfolioSection = { id: string; title: string; slug: string; photos: PublicPortfolioPhoto[] };

/**
 * Portafolio público de un estudio: carpetas visibles con fotos, en su orden,
 * con las URLs firmadas del día (el navegador las guarda en caché).
 */
export async function loadPublicPortfolio(creatorId: string): Promise<PublicPortfolioSection[]> {
  const admin = createAdminClient();
  const { data: sections } = await admin
    .from("portfolio_sections")
    .select("id, title, slug")
    .eq("creator_id", creatorId)
    .eq("visible", true)
    .order("position")
    .order("created_at");
  if (!sections?.length) return [];
  const { data: items } = await admin
    .from("portfolio_items")
    .select("id, section_id, thumb_key, preview_key, width, height")
    .in(
      "section_id",
      sections.map((s) => s.id),
    )
    .order("position")
    .order("created_at");
  const signed = await Promise.all(
    (items ?? []).map(async (item) => {
      const [thumbUrl, previewUrl] = await Promise.all([
        signDownloadUrl(item.thumb_key, { stableForDay: true }),
        signDownloadUrl(item.preview_key, { stableForDay: true }),
      ]);
      return { sectionId: item.section_id, photo: { id: item.id, thumbUrl, previewUrl, width: item.width, height: item.height } };
    }),
  );
  return sections
    .map((s) => ({ ...s, photos: signed.filter((x) => x.sectionId === s.id).map((x) => x.photo) }))
    .filter((s) => s.photos.length > 0);
}

/** ¿El estudio tiene fotos públicas en el portafolio? (para el enlace de la página principal). */
export async function hasPublicPortfolio(creatorId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: sections } = await admin.from("portfolio_sections").select("id").eq("creator_id", creatorId).eq("visible", true);
  if (!sections?.length) return false;
  const { count } = await admin
    .from("portfolio_items")
    .select("id", { count: "exact", head: true })
    .in(
      "section_id",
      sections.map((s) => s.id),
    );
  return (count ?? 0) > 0;
}

/** Primera foto pública del portafolio (o de una carpeta): portada al compartir el enlace. */
export async function portfolioCover(creatorId: string, sectionSlug?: string | null): Promise<{ id: string; preview_key: string } | null> {
  const admin = createAdminClient();
  let query = admin.from("portfolio_sections").select("id").eq("creator_id", creatorId).eq("visible", true);
  if (sectionSlug) query = query.eq("slug", sectionSlug);
  const { data: sections } = await query.order("position").order("created_at");
  for (const section of sections ?? []) {
    const { data } = await admin
      .from("portfolio_items")
      .select("id, preview_key")
      .eq("section_id", section.id)
      .order("position")
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (data) return data;
  }
  return null;
}
