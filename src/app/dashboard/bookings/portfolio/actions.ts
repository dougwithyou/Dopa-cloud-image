"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { moveInOrder, PORTFOLIO_BATCH, PORTFOLIO_SECTION_TITLE_MAX } from "@/lib/portfolio/portfolio";
import { addPhotosToPortfolio, createSection, removePortfolioFiles } from "@/lib/portfolio/server";

const PATH = "/dashboard/bookings/portfolio";
const Id = z.uuid();
const Title = z.string().trim().min(1).max(PORTFOLIO_SECTION_TITLE_MAX);

async function ctx() {
  const c = await getCreatorContext();
  if (!c) redirect("/login");
  return c;
}

export type AddToPortfolioResult = { error?: string; added?: number; skipped?: number; sectionId?: string };

/**
 * Añade fotos de una galería a una carpeta del portafolio (o a una carpeta
 * nueva). El panel manda tandas de PORTFOLIO_BATCH fotos.
 */
export async function addToPortfolio(input: { assetIds: string[]; sectionId?: string | null; newTitle?: string | null }): Promise<AddToPortfolioResult> {
  const { supabase, creator } = await ctx();
  const t = (await getI18n()).t.bookings.portfolio;
  const parsed = z
    .object({ assetIds: z.array(Id).min(1).max(PORTFOLIO_BATCH), sectionId: Id.nullish(), newTitle: Title.nullish() })
    .safeParse(input);
  if (!parsed.success) return { error: t.errors.pick };
  let sectionId = parsed.data.sectionId ?? null;
  if (!sectionId) {
    if (!parsed.data.newTitle) return { error: t.errors.folder };
    const section = await createSection(supabase, creator.id, parsed.data.newTitle);
    if (!section) return { error: t.errors.save };
    sectionId = section.id;
  }
  try {
    const result = await addPhotosToPortfolio(supabase, creator.id, sectionId, parsed.data.assetIds);
    revalidatePath(PATH);
    return { ...result, sectionId };
  } catch {
    return { error: t.errors.save, sectionId };
  }
}

export async function createPortfolioSection(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const title = Title.safeParse(formData.get("title"));
  if (!title.success) return;
  await createSection(supabase, creator.id, title.data);
  revalidatePath(PATH);
}

export async function renamePortfolioSection(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const id = Id.safeParse(formData.get("id"));
  const title = Title.safeParse(formData.get("title"));
  if (!id.success || !title.success) return;
  await supabase.from("portfolio_sections").update({ title: title.data }).eq("id", id.data).eq("creator_id", creator.id);
  revalidatePath(PATH);
}

export async function togglePortfolioSection(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  const visible = formData.get("visible") === "true";
  await supabase.from("portfolio_sections").update({ visible }).eq("id", id.data).eq("creator_id", creator.id);
  revalidatePath(PATH);
}

/** Sube (-1) o baja (+1) una carpeta y renumera todas. */
export async function movePortfolioSection(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const id = Id.safeParse(formData.get("id"));
  const dir = formData.get("dir") === "up" ? -1 : 1;
  if (!id.success) return;
  const { data } = await supabase.from("portfolio_sections").select("id").eq("creator_id", creator.id).order("position").order("created_at");
  const list = (data ?? []).map((r) => r.id);
  const next = moveInOrder(list, list.indexOf(id.data), dir);
  await Promise.all(next.map((sid, position) => supabase.from("portfolio_sections").update({ position }).eq("id", sid)));
  revalidatePath(PATH);
}

/** Borra una carpeta con sus fotos (y sus archivos en R2). */
export async function deletePortfolioSection(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  const { data: items } = await supabase.from("portfolio_items").select("thumb_key, preview_key").eq("section_id", id.data).eq("creator_id", creator.id);
  const { error } = await supabase.from("portfolio_sections").delete().eq("id", id.data).eq("creator_id", creator.id);
  if (!error) await removePortfolioFiles(items ?? []);
  revalidatePath(PATH);
}

/** Mueve una foto un lugar antes o después dentro de su carpeta. */
export async function movePortfolioItem(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const id = Id.safeParse(formData.get("id"));
  const dir = formData.get("dir") === "up" ? -1 : 1;
  if (!id.success) return;
  const { data: item } = await supabase.from("portfolio_items").select("section_id").eq("id", id.data).eq("creator_id", creator.id).maybeSingle();
  if (!item) return;
  const { data } = await supabase.from("portfolio_items").select("id").eq("section_id", item.section_id).order("position").order("created_at");
  const list = (data ?? []).map((r) => r.id);
  const next = moveInOrder(list, list.indexOf(id.data), dir);
  await Promise.all(next.map((iid, position) => supabase.from("portfolio_items").update({ position }).eq("id", iid)));
  revalidatePath(PATH);
}

/** Pasa una foto a otra carpeta (al final). Si ya estaba allí, se quita la repetida. */
export async function movePortfolioItemToSection(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const id = Id.safeParse(formData.get("id"));
  const to = Id.safeParse(formData.get("sectionId"));
  if (!id.success || !to.success) return;
  const [{ data: item }, { data: target }] = await Promise.all([
    supabase.from("portfolio_items").select("*").eq("id", id.data).eq("creator_id", creator.id).maybeSingle(),
    supabase.from("portfolio_items").select("source_asset_id, position").eq("section_id", to.data),
  ]);
  if (!item || item.section_id === to.data) return;
  const duplicate = item.source_asset_id && (target ?? []).some((r) => r.source_asset_id === item.source_asset_id);
  if (duplicate) {
    const { error } = await supabase.from("portfolio_items").delete().eq("id", item.id);
    if (!error) await removePortfolioFiles([item]);
  } else {
    const position = (target ?? []).reduce((max, r) => Math.max(max, r.position + 1), 0);
    await supabase.from("portfolio_items").update({ section_id: to.data, position }).eq("id", item.id);
  }
  revalidatePath(PATH);
}

export async function removePortfolioItem(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctx();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  const { data: item } = await supabase.from("portfolio_items").select("thumb_key, preview_key").eq("id", id.data).eq("creator_id", creator.id).maybeSingle();
  if (!item) return;
  const { error } = await supabase.from("portfolio_items").delete().eq("id", id.data);
  if (!error) await removePortfolioFiles([item]);
  revalidatePath(PATH);
}
