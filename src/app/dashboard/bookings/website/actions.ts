"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { WEBSITE_KINDS, WEBSITE_TEMPLATES, WebsiteContentSchema, isWebsiteKind, portfolioImageIds, type WebsiteContent, type WebsiteKind } from "@/lib/website/content";
import { DEFAULT_PALETTE, isWebsitePalette } from "@/lib/website/palettes";

export type WebsiteState = { error?: string; message?: string } | null;

const Input = z.object({ kind: z.enum(WEBSITE_KINDS), template: z.enum(WEBSITE_TEMPLATES), palette: z.string().refine(isWebsitePalette) });

function revalidate(slug: string | null) {
  revalidatePath("/dashboard/bookings/website");
  revalidatePath("/dashboard/bookings/pages");
  if (slug) {
    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/sesiones`);
    revalidatePath(`/${slug}/bio`);
  }
}

/** Guarda plantilla, paleta y contenido del sitio web (sin publicarlo ni despublicarlo). */
export async function saveWebsite(input: { kind: string; template: string; palette: string; content: unknown }): Promise<WebsiteState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const { t } = await getI18n();
  const parsed = Input.safeParse(input);
  const content = WebsiteContentSchema.safeParse(input.content);
  if (!parsed.success || !content.success) return { error: t.errors.invalidData };
  const c: WebsiteContent = content.data;

  // Fotos subidas: solo del bucket del estudio. Fotos del portafolio: solo las suyas.
  const uploads = [...c.hero.images.map((i) => i.u), c.about.image?.u].filter((u): u is string => Boolean(u));
  if (uploads.some((u) => !isOwnMediaUrl(u, creator.id, process.env.NEXT_PUBLIC_SUPABASE_URL))) return { error: t.errors.invalidData };
  const ids = portfolioImageIds(c);
  if (ids.length) {
    const { data } = await supabase.from("portfolio_items").select("id").in("id", ids);
    if ((data ?? []).length !== ids.length) return { error: t.bookings.website.errPhotos };
  }

  const { error } = await supabase
    .from("studio_websites")
    .upsert(
      { creator_id: creator.id, kind: parsed.data.kind, template: parsed.data.template, palette: parsed.data.palette, content: c as unknown as Record<string, unknown> },
      { onConflict: "creator_id,kind" },
    );
  if (error) {
    console.error("[website] no se pudo guardar", error.message);
    return { error: t.errors.couldNotSave };
  }
  revalidate(creator.booking_slug);
  return { message: t.bookings.website.saved };
}

/** Publica o despublica el sitio (al publicarlo pasa a ser la portada del estudio). */
export async function setWebsitePublished(kind: WebsiteKind, published: boolean): Promise<WebsiteState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const { t } = await getI18n();
  if (!isWebsiteKind(kind)) return { error: t.errors.invalidData };
  if (published && !creator.booking_slug) return { error: t.bookings.website.errNoSlug };
  const { error } = await supabase
    .from("studio_websites")
    .upsert({ creator_id: creator.id, kind, published, published_at: published ? new Date().toISOString() : null }, { onConflict: "creator_id,kind" });
  if (error) {
    console.error("[website] no se pudo publicar", error.message);
    return { error: t.errors.couldNotSave };
  }
  revalidate(creator.booking_slug);
  return { message: published ? t.bookings.website.publishedMsg : t.bookings.website.unpublishedMsg };
}

/** Crea la página principal o el bio-site con la plantilla elegida y abre su editor. */
export async function createWebsitePage(formData: FormData): Promise<void> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const kind = formData.get("kind");
  const template = formData.get("template");
  const parsed = Input.pick({ kind: true, template: true }).safeParse({ kind, template });
  if (!parsed.success) redirect("/dashboard/bookings/pages/new");
  const { kind: k, template: tpl } = parsed.data;
  const { data: existing } = await supabase.from("studio_websites").select("kind").eq("kind", k).maybeSingle();
  // Si ya existe, solo cambia la plantilla (el contenido se conserva).
  const { error } = existing
    ? await supabase.from("studio_websites").update({ template: tpl, palette: DEFAULT_PALETTE[tpl] }).eq("kind", k)
    : await supabase.from("studio_websites").insert({ creator_id: creator.id, kind: k, template: tpl, palette: DEFAULT_PALETTE[tpl] });
  if (error) console.error("[website] no se pudo crear", error.message);
  revalidate(creator.booking_slug);
  redirect(k === "bio" ? "/dashboard/bookings/website?kind=bio" : "/dashboard/bookings/website");
}

/** Borra la página principal o el bio-site (la portada vuelve al catálogo de sesiones). */
export async function deleteWebsitePage(formData: FormData): Promise<void> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const kind = formData.get("kind");
  if (!isWebsiteKind(kind)) return;
  const { error } = await ctx.supabase.from("studio_websites").delete().eq("kind", kind);
  if (error) console.error("[website] no se pudo borrar", error.message);
  revalidate(ctx.creator.booking_slug);
}
