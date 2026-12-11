"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { WEBSITE_TEMPLATES, WebsiteContentSchema, portfolioImageIds, type WebsiteContent } from "@/lib/website/content";
import { isWebsitePalette } from "@/lib/website/palettes";

export type WebsiteState = { error?: string; message?: string } | null;

const Input = z.object({ template: z.enum(WEBSITE_TEMPLATES), palette: z.string().refine(isWebsitePalette) });

function revalidate(slug: string | null) {
  revalidatePath("/dashboard/bookings/website");
  if (slug) {
    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/sesiones`);
  }
}

/** Guarda plantilla, paleta y contenido del sitio web (sin publicarlo ni despublicarlo). */
export async function saveWebsite(input: { template: string; palette: string; content: unknown }): Promise<WebsiteState> {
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
    .upsert({ creator_id: creator.id, template: parsed.data.template, palette: parsed.data.palette, content: c as unknown as Record<string, unknown> }, { onConflict: "creator_id" });
  if (error) {
    console.error("[website] no se pudo guardar", error.message);
    return { error: t.errors.couldNotSave };
  }
  revalidate(creator.booking_slug);
  return { message: t.bookings.website.saved };
}

/** Publica o despublica el sitio (al publicarlo pasa a ser la portada del estudio). */
export async function setWebsitePublished(published: boolean): Promise<WebsiteState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const { t } = await getI18n();
  if (published && !creator.booking_slug) return { error: t.bookings.website.errNoSlug };
  const { error } = await supabase
    .from("studio_websites")
    .upsert({ creator_id: creator.id, published, published_at: published ? new Date().toISOString() : null }, { onConflict: "creator_id" });
  if (error) {
    console.error("[website] no se pudo publicar", error.message);
    return { error: t.errors.couldNotSave };
  }
  revalidate(creator.booking_slug);
  return { message: published ? t.bookings.website.publishedMsg : t.bookings.website.unpublishedMsg };
}
