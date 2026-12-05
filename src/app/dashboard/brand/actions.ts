"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { getI18n } from "@/i18n/server";

export type BrandState = { error?: string; message?: string } | null;

/** Guarda (o quita, con null) el logo del estudio. Solo archivos propios de booking-media. */
export async function saveBrandLogo(input: { logoUrl: string | null }): Promise<BrandState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const { supabase, creator } = ctx;
  const t = (await getI18n()).t;
  const parsed = z.object({ logoUrl: z.url().max(1000).nullable() }).safeParse(input);
  if (!parsed.success) return { error: t.errors.invalidData };
  const url = parsed.data.logoUrl;
  if (url && !isOwnMediaUrl(url, creator.id, process.env.NEXT_PUBLIC_SUPABASE_URL)) return { error: t.errors.invalidData };
  const { error } = await supabase.from("creators").update({ brand_logo_url: url }).eq("id", creator.id);
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard", "layout");
  return { message: url ? t.account.brand.saved : t.account.brand.removed };
}
