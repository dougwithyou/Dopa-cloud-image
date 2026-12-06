"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { personColumn, resolveGalleryViewer } from "./viewer";
import type { DownloadRecord, GalleryTarget } from "./types";

const Target = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("portal"), projectId: z.uuid() }),
  z.object({ kind: z.literal("share"), token: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/) }),
]);

/** Tope de descargas registradas por persona y hora (evita llenar la tabla). */
const MAX_DOWNLOAD_EVENTS_PER_HOUR = 300;

/** Marca o desmarca una foto como favorita. Devuelve el estado guardado. */
export async function toggleFavorite(target: GalleryTarget, assetId: string, on: boolean): Promise<{ ok: boolean; on: boolean }> {
  const t = Target.safeParse(target);
  const id = z.uuid().safeParse(assetId);
  if (!t.success || !id.success) return { ok: false, on: !on };
  const viewer = await resolveGalleryViewer(t.data);
  if (!viewer) return { ok: false, on: !on };
  const admin = createAdminClient();
  const p = personColumn(viewer);

  if (!on) {
    const { error } = await admin
      .from("gallery_favorites")
      .delete()
      .eq("project_id", viewer.projectId)
      .eq("asset_id", id.data)
      .eq(p.column, p.id);
    return { ok: !error, on: Boolean(error) };
  }

  const { data: asset } = await admin
    .from("assets")
    .select("id")
    .eq("id", id.data)
    .eq("project_id", viewer.projectId)
    .eq("upload_status", "complete")
    .maybeSingle();
  if (!asset) return { ok: false, on: false };
  const { error } = await admin.from("gallery_favorites").insert({
    creator_id: viewer.creatorId,
    project_id: viewer.projectId,
    asset_id: asset.id,
    client_id: viewer.clientId,
    lead_id: viewer.leadId,
  });
  // 23505: ya estaba marcada (doble toque o dos pestañas).
  if (error && error.code !== "23505") {
    console.error("[gallery] favorite", error.message);
    return { ok: false, on: false };
  }
  return { ok: true, on: true };
}

const Download = z.object({
  assetIds: z.array(z.uuid()).min(1).max(5000),
  scope: z.enum(["all", "favorites", "one"]),
  quality: z.enum(["print", "social"]),
  method: z.enum(["zip", "files", "photos"]),
});

/** Registra una descarga terminada (el ZIP se arma en el navegador). */
export async function recordDownload(target: GalleryTarget, input: DownloadRecord): Promise<void> {
  const t = Target.safeParse(target);
  const d = Download.safeParse(input);
  if (!t.success || !d.success) return;
  const viewer = await resolveGalleryViewer(t.data);
  if (!viewer) return;
  const admin = createAdminClient();
  const p = personColumn(viewer);

  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin
    .from("gallery_activity")
    .select("id", { count: "exact", head: true })
    .eq(p.column, p.id)
    .eq("kind", "download")
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_DOWNLOAD_EVENTS_PER_HOUR) return;

  // Solo archivos de esta galería.
  const ids = [...new Set(d.data.assetIds)];
  const valid: string[] = [];
  for (let i = 0; i < ids.length; i += 500) {
    const { data } = await admin.from("assets").select("id").eq("project_id", viewer.projectId).in("id", ids.slice(i, i + 500));
    valid.push(...(data ?? []).map((r) => r.id));
  }
  if (valid.length === 0) return;

  const { error } = await admin.from("gallery_activity").insert({
    creator_id: viewer.creatorId,
    project_id: viewer.projectId,
    client_id: viewer.clientId,
    lead_id: viewer.leadId,
    kind: "download",
    scope: d.data.scope,
    quality: d.data.quality,
    method: d.data.method,
    asset_ids: valid,
    file_count: valid.length,
  });
  if (error) console.error("[gallery] download", error.message);
}
