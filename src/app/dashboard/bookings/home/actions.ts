"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { normalizeEmail, normalizeInstagram, normalizeWebsite, normalizeWhatsapp } from "@/lib/landing/studio-home";

export type HomeState = { error?: string; message?: string; field?: string } | null;

export type HomeInput = {
  title_es: string;
  title_en: string;
  lead_es: string;
  lead_en: string;
  cover_url: string | null;
  focal_x: number;
  focal_y: number;
  show_request: boolean;
  instagram: string;
  whatsapp: string;
  email: string;
  website: string;
};

const Input = z.object({
  title_es: z.string().max(120),
  title_en: z.string().max(120),
  lead_es: z.string().max(600),
  lead_en: z.string().max(600),
  cover_url: z.url().max(1000).nullable(),
  focal_x: z.number().min(0).max(100),
  focal_y: z.number().min(0).max(100),
  show_request: z.boolean(),
  instagram: z.string().max(200),
  whatsapp: z.string().max(60),
  email: z.string().max(254),
  website: z.string().max(300),
});

const orNull = (v: string) => v.trim() || null;

/** Guarda textos, portada y contacto de la página principal del estudio. */
export async function saveStudioHome(input: HomeInput): Promise<HomeState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const t = (await getI18n()).t;
  const h = t.bookings.home;
  const parsed = Input.safeParse(input);
  if (!parsed.success) return { error: t.errors.invalidData };
  const d = parsed.data;
  if (d.cover_url && !isOwnMediaUrl(d.cover_url, creator.id, process.env.NEXT_PUBLIC_SUPABASE_URL)) return { error: t.errors.invalidData };

  const instagram = normalizeInstagram(d.instagram);
  if (d.instagram.trim() && !instagram) return { error: h.errInstagram, field: "instagram" };
  const whatsapp = normalizeWhatsapp(d.whatsapp);
  if (d.whatsapp.trim() && !whatsapp) return { error: h.errWhatsapp, field: "whatsapp" };
  const email = normalizeEmail(d.email);
  if (d.email.trim() && !email) return { error: h.errEmail, field: "email" };
  const website = normalizeWebsite(d.website);
  if (d.website.trim() && !website) return { error: h.errWebsite, field: "website" };

  const { error } = await supabase
    .from("creators")
    .update({
      home_title_es: orNull(d.title_es),
      home_title_en: orNull(d.title_en),
      home_lead_es: orNull(d.lead_es),
      home_lead_en: orNull(d.lead_en),
      home_cover_url: d.cover_url,
      home_cover_focal_x: Math.round(d.focal_x * 100) / 100,
      home_cover_focal_y: Math.round(d.focal_y * 100) / 100,
      home_show_request: d.show_request,
      home_instagram: instagram,
      home_whatsapp: whatsapp,
      home_email: email,
      home_website: website,
    })
    .eq("id", creator.id);
  if (error) {
    console.error("[home] save", error.message);
    return { error: t.errors.couldNotSave };
  }
  revalidatePath("/dashboard/bookings", "layout");
  return { message: h.saved };
}

/** Muestra u oculta una sesión en la página principal (sigue abriendo por su enlace). */
export async function setLandingInCatalog(input: { id: string; show: boolean }): Promise<HomeState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const t = (await getI18n()).t;
  const parsed = z.object({ id: z.uuid(), show: z.boolean() }).safeParse(input);
  if (!parsed.success) return { error: t.errors.invalidData };
  const { error } = await ctx.supabase.from("landing_pages").update({ show_in_catalog: parsed.data.show }).eq("id", parsed.data.id);
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return null;
}
