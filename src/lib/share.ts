import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { requireEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { allowedOnHost } from "@/lib/domains/request";

/** Días que un visitante registrado puede volver sin rellenar el formulario. */
const VISITOR_DAYS = 30;

export function newShareToken(): string {
  return randomBytes(16).toString("base64url"); // 22 caracteres, imposible de adivinar
}

/** Enlace público de la galería, en la dirección del estudio (`origin` de studioLinks). */
export function shareUrl(origin: string, token: string): string {
  return `${origin}/g/${token}`;
}

function cookieName(projectId: string) {
  return `hdc_g_${projectId.replace(/-/g, "")}`;
}

function sign(payload: string): string {
  return createHmac("sha256", requireEnv("SHARE_SECRET")).update(payload).digest("base64url");
}

/** Marca este navegador como visitante registrado de la galería (cookie firmada, httpOnly). */
export async function setVisitorCookie(projectId: string, leadId: string) {
  const expires = Date.now() + VISITOR_DAYS * 86_400_000;
  const payload = `${projectId}.${leadId}.${expires}`;
  const jar = await cookies();
  jar.set(cookieName(projectId), `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

/** Contacto (gallery_leads.id) registrado en este navegador para la galería; null si no hay cookie válida. */
export async function visitorLeadId(projectId: string): Promise<string | null> {
  const jar = await cookies();
  const raw = jar.get(cookieName(projectId))?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [pid, leadId, exp, signature] = parts;
  if (pid !== projectId || Number(exp) < Date.now()) return null;
  const expected = Buffer.from(sign(`${pid}.${leadId}.${exp}`));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? leadId : null;
}

/** ¿Este navegador ya se registró para esta galería? */
export async function hasVisitorAccess(projectId: string): Promise<boolean> {
  return (await visitorLeadId(projectId)) !== null;
}

export interface SharedGallery {
  id: string;
  creatorId: string;
  title: string;
  type: "photo_session";
  design: Record<string, unknown>;
  created_at: string;
  businessName: string;
  /** Logo del perfil de marca del fotógrafo (null: se muestra el nombre). */
  brandLogoUrl: string | null;
  brandLogoDarkUrl: string | null;
  /** Idioma del fotógrafo: el de la vista previa al compartir el enlace. */
  locale: "en" | "es";
}

/**
 * Galería accesible por enlace: el enlace debe estar activo, ser una galería
 * de fotos y el creador debe tener la suscripción al día (o en periodo de gracia).
 */
export async function findSharedGallery(token: string): Promise<SharedGallery | null> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const admin = createAdminClient();
  const { data: project } = await admin
    .from("projects")
    .select("id, title, type, design, created_at, creator_id, share_enabled")
    .eq("share_token", token)
    .maybeSingle();
  if (!project || !project.share_enabled || project.type !== "photo_session") return null;

  const [{ data: open }, { data: creator }] = await Promise.all([
    admin.rpc("creator_portal_open", { p_creator_id: project.creator_id }),
    admin.from("creators").select("business_name, brand_logo_url, brand_logo_dark_url, locale").eq("id", project.creator_id).single(),
  ]);
  if (!open || !creator || !(await allowedOnHost(project.creator_id))) return null;

  return {
    id: project.id,
    creatorId: project.creator_id,
    title: project.title,
    type: "photo_session",
    design: project.design,
    created_at: project.created_at,
    businessName: creator.business_name,
    brandLogoUrl: creator.brand_logo_url,
    brandLogoDarkUrl: creator.brand_logo_dark_url,
    locale: creator.locale,
  };
}
