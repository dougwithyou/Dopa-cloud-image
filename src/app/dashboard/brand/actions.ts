"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { getI18n } from "@/i18n/server";
import { RESERVED_SUBDOMAINS } from "@/lib/domains/host";

export type BrandState = { error?: string; message?: string } | null;

/**
 * Guarda (o quita, con null) un logo del estudio: el de fondos claros o el de
 * fondos oscuros. Solo archivos propios de booking-media.
 */
export async function saveBrandLogo(input: { logoUrl: string | null; variant: "light" | "dark" }): Promise<BrandState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const t = (await getI18n()).t;
  const parsed = z.object({ logoUrl: z.url().max(1000).nullable(), variant: z.enum(["light", "dark"]) }).safeParse(input);
  if (!parsed.success) return { error: t.errors.invalidData };
  const url = parsed.data.logoUrl;
  if (url && !isOwnMediaUrl(url, creator.id, process.env.NEXT_PUBLIC_SUPABASE_URL)) return { error: t.errors.invalidData };
  const fields = parsed.data.variant === "dark" ? { brand_logo_dark_url: url } : { brand_logo_url: url };
  const { error } = await supabase.from("creators").update(fields).eq("id", creator.id);
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard", "layout");
  return { message: url ? t.account.brand.saved : t.account.brand.removed };
}

/**
 * Dirección del estudio: {slug}.hidopacloud.com (galerías, portal y reservas de
 * sus clientes). Es la misma que la de Reservas (booking_slug).
 */
export async function saveStudioAddress(input: { slug: string }): Promise<BrandState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const t = (await getI18n()).t;
  const s = t.bookings.settings;
  const slug = String(input.slug ?? "").trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(slug)) return { error: s.slugInvalid };
  if (RESERVED_SUBDOMAINS.has(slug)) return { error: s.slugTaken };
  const { error } = await supabase.from("creators").update({ booking_slug: slug }).eq("id", creator.id);
  if (error) return { error: error.code === "23505" ? s.slugTaken : t.errors.couldNotSave };
  revalidatePath("/dashboard", "layout");
  return { message: t.account.brand.addressSaved };
}
