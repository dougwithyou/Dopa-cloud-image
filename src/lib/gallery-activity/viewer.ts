import "server-only";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { findSharedGallery, visitorLeadId } from "@/lib/share";
import { allowedOnHost } from "@/lib/domains/request";
import type { GalleryTarget } from "./types";

/** Persona que ve una galería de fotos: el cliente del proyecto o un visitante del enlace. */
export type GalleryViewer = {
  projectId: string;
  creatorId: string;
  clientId: string | null;
  leadId: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Verifica quién es la persona y que pueda ver la galería. Solo galerías de
 * fotos: el portal exige que el usuario sea el cliente del proyecto publicado;
 * el enlace público, la cookie firmada del visitante (y que el contacto siga existiendo).
 */
export async function resolveGalleryViewer(target: GalleryTarget): Promise<GalleryViewer | null> {
  if (target.kind === "portal") {
    if (!UUID.test(target.projectId)) return null;
    const { supabase, user } = await getSession();
    if (!user) return null;
    const { data: project } = await supabase
      .from("projects")
      .select("id, type, creator_id, client_id, clients!inner(user_id)")
      .eq("id", target.projectId)
      .eq("status", "published")
      .eq("clients.user_id", user.id)
      .maybeSingle();
    if (!project || project.type !== "photo_session" || !project.client_id) return null;
    if (!(await allowedOnHost(project.creator_id))) return null;
    return { projectId: project.id, creatorId: project.creator_id, clientId: project.client_id, leadId: null };
  }

  const gallery = await findSharedGallery(target.token);
  if (!gallery) return null;
  const leadId = await visitorLeadId(gallery.id);
  if (!leadId || !UUID.test(leadId)) return null;
  const { data: lead } = await createAdminClient()
    .from("gallery_leads")
    .select("id")
    .eq("id", leadId)
    .eq("project_id", gallery.id)
    .maybeSingle();
  if (!lead) return null;
  return { projectId: gallery.id, creatorId: gallery.creatorId, clientId: null, leadId };
}

/** Filtro de la persona para consultas en gallery_favorites / gallery_activity. */
export function personColumn(v: GalleryViewer): { column: "client_id" | "lead_id"; id: string } {
  return v.clientId ? { column: "client_id", id: v.clientId } : { column: "lead_id", id: v.leadId! };
}

/** Ids de las fotos favoritas de la persona en esta galería. */
export async function viewerFavorites(v: GalleryViewer): Promise<string[]> {
  const p = personColumn(v);
  const { data } = await createAdminClient()
    .from("gallery_favorites")
    .select("asset_id")
    .eq("project_id", v.projectId)
    .eq(p.column, p.id);
  return (data ?? []).map((r) => r.asset_id);
}

const VIEW_DEDUPE_MS = 30 * 60_000;

/** Registra una visita (una cada 30 minutos por persona). */
export async function recordView(v: GalleryViewer): Promise<void> {
  const admin = createAdminClient();
  const p = personColumn(v);
  const since = new Date(Date.now() - VIEW_DEDUPE_MS).toISOString();
  const { count } = await admin
    .from("gallery_activity")
    .select("id", { count: "exact", head: true })
    .eq("project_id", v.projectId)
    .eq(p.column, p.id)
    .eq("kind", "view")
    .gte("created_at", since);
  if ((count ?? 0) > 0) return;
  const { error } = await admin.from("gallery_activity").insert({
    creator_id: v.creatorId,
    project_id: v.projectId,
    client_id: v.clientId,
    lead_id: v.leadId,
    kind: "view",
  });
  if (error) console.error("[gallery] view", error.message);
}
