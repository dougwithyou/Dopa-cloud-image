import { notFound } from "next/navigation";
import { requireCreator } from "@/lib/auth";
import { signMediaUrls } from "@/lib/asset-variants";
import { getI18n } from "@/i18n/server";
import { BackLink } from "@/components/back-home";
import { summarizeGalleryActivity, type StatsPerson } from "@/lib/gallery-stats";
import { GalleryStatsView, type StatsThumb } from "./stats-view";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.project.stats.meta };
}

/** Estadísticas de una galería: favoritas y descargas por persona y por foto. */
export default async function GalleryStatsPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { supabase } = await requireCreator();
  const { t } = await getI18n();
  const S = t.project.stats;

  const { data: project } = await supabase
    .from("projects")
    .select("id, title, type, client_id, clients(id, name, email)")
    .eq("id", projectId)
    .maybeSingle();
  if (!project) notFound();

  const back = <BackLink href={`/dashboard/projects/${project.id}`}>{project.title}</BackLink>;
  if (project.type !== "photo_session") {
    return (
      <div className="space-y-6">
        {back}
        <p className="text-neutral-600">{S.onlyPhotos}</p>
      </div>
    );
  }

  // Todo con la sesión del fotógrafo: RLS deja ver solo lo de sus galerías.
  const [{ data: assetRows }, { data: leads }, { data: favorites }, { data: events }] = await Promise.all([
    supabase
      .from("assets")
      .select("id, kind, r2_key, file_name, variants_at, variants_version, post_id, position, created_at")
      .eq("project_id", project.id)
      .eq("upload_status", "complete")
      .order("position")
      .order("created_at"),
    supabase.from("gallery_leads").select("id, first_name, last_name, email, created_at").eq("project_id", project.id),
    supabase.from("gallery_favorites").select("asset_id, client_id, lead_id, created_at").eq("project_id", project.id),
    supabase
      .from("gallery_activity")
      .select("client_id, lead_id, kind, scope, quality, method, asset_ids, file_count, created_at")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false })
      .limit(5000),
  ]);

  const client = project.clients;
  const people: StatsPerson[] = [
    ...(client ? [{ key: `c:${client.id}`, kind: "client" as const, name: client.name, email: client.email }] : []),
    ...(leads ?? []).map((l) => ({
      key: `l:${l.id}`,
      kind: "lead" as const,
      name: `${l.first_name} ${l.last_name}`.trim(),
      email: l.email,
      registeredAt: l.created_at,
    })),
  ];
  const assets = assetRows ?? [];
  const stats = summarizeGalleryActivity({
    assets: assets.map((a) => ({ id: a.id, file_name: a.file_name })),
    people,
    favorites: favorites ?? [],
    events: events ?? [],
  });

  // Miniaturas solo de las fotos que aparecen en las estadísticas.
  const used = new Set<string>(stats.photos.map((p) => p.id));
  const thumbs: Record<string, StatsThumb> = {};
  await Promise.all(
    assets
      .filter((a) => used.has(a.id))
      .map(async (a) => {
        const urls = await signMediaUrls(a, { stableForDay: true });
        thumbs[a.id] = { kind: a.kind, url: a.kind === "photo" ? urls.thumbUrl : urls.url };
      }),
  );

  return (
    <div className="space-y-8">
      <div>
        {back}
        <h1 className="dash-title">{S.title}</h1>
        <p className="mt-2 text-neutral-600">{S.lead}</p>
      </div>
      <GalleryStatsView stats={stats} thumbs={thumbs} />
    </div>
  );
}
