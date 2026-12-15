"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { getI18n } from "@/i18n/server";
import { RESERVED_SUBDOMAINS } from "@/lib/domains/host";
import { connectCustomDomain, getCustomDomain, refreshCustomDomain, removeCustomDomain } from "@/lib/domains/custom";
import type { CreatorDomainRow } from "@/types/database";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_ACTIVE_UPLOAD_TOKENS, newUploadToken } from "@/lib/upload-token";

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

export type DomainView = {
  domain: string;
  status: "pending" | "active" | "error";
  dns: { type: string; name: string; value: string }[];
};

export type DomainState = { domain: DomainView | null; error?: string; message?: string };

function toView(row: CreatorDomainRow | null): DomainView | null {
  return row ? { domain: row.domain, status: row.status, dns: row.dns } : null;
}

/** Conecta (o cambia) el dominio propio del estudio. */
export async function connectDomain(input: { domain: string }): Promise<DomainState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const d = (await getI18n()).t.account.domain;
  const res = await connectCustomDomain(ctx.creator, String(input.domain ?? "").slice(0, 300));
  revalidatePath("/dashboard/brand");
  if (res.error) return { domain: toView(res.domain), error: d.errors[res.error] };
  return { domain: toView(res.domain), message: res.domain?.status === "active" ? d.nowActive : undefined };
}

/** Vuelve a comprobar el DNS del dominio. */
export async function checkDomain(): Promise<DomainState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const d = (await getI18n()).t.account.domain;
  const row = await getCustomDomain(ctx.creator.id);
  if (!row) return { domain: null };
  const res = await refreshCustomDomain(row, { notified: true });
  revalidatePath("/dashboard/brand");
  if (res.error) return { domain: toView(res.domain), error: d.errors[res.error] };
  const active = res.domain?.status === "active";
  return { domain: toView(res.domain), message: active ? d.nowActive : d.stillPending };
}

export async function removeDomain(): Promise<DomainState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const d = (await getI18n()).t.account.domain;
  const res = await removeCustomDomain(ctx.creator.id);
  revalidatePath("/dashboard/brand");
  if (res.error) return { domain: toView(await getCustomDomain(ctx.creator.id)), error: d.errors[res.error] };
  return { domain: null, message: d.removed };
}

// ---------------------------------------------------------------------------
// Tokens personales de subida
// ---------------------------------------------------------------------------

export type UploadTokenState = { error?: string; message?: string; token?: string } | null;

/** Crea un token. El valor en claro se devuelve una sola vez; en la base solo queda su hash. */
export async function createUploadToken(_prev: UploadTokenState, formData: FormData): Promise<UploadTokenState> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const m = (await getI18n()).t;
  const parsed = z.string().trim().min(1).max(60).safeParse(formData.get("name"));
  if (!parsed.success) return { error: m.errors.invalidData };

  const admin = createAdminClient();
  const { count } = await admin
    .from("creator_upload_tokens")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", ctx.creator.id)
    .is("revoked_at", null);
  if ((count ?? 0) >= MAX_ACTIVE_UPLOAD_TOKENS) return { error: m.account.uploadTokens.limit(MAX_ACTIVE_UPLOAD_TOKENS) };

  const { token, hash, prefix } = newUploadToken();
  const { error } = await admin
    .from("creator_upload_tokens")
    .insert({ creator_id: ctx.creator.id, name: parsed.data, token_prefix: prefix, token_hash: hash });
  if (error) return { error: m.account.uploadTokens.failed };
  revalidatePath("/dashboard/brand");
  return { message: m.account.uploadTokens.created, token };
}

export async function revokeUploadToken(formData: FormData): Promise<void> {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  await createAdminClient()
    .from("creator_upload_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id.data)
    .eq("creator_id", ctx.creator.id)
    .is("revoked_at", null);
  revalidatePath("/dashboard/brand");
}
