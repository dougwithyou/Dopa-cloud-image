import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { abortMultipartUpload } from "@/lib/r2";
import { generatePendingVariants } from "@/lib/asset-variants";
import { markDomainNotified, recheckPendingDomains } from "@/lib/domains/custom";
import { creatorEmail } from "@/lib/billing";
import { sendDomainActiveEmail } from "@/lib/email";

export const dynamic = "force-dynamic";
// Las versiones livianas de fotos pendientes se crean aquí, con tiempo acotado.
export const maxDuration = 300;

// Plazo para reanudar una subida interrumpida antes de liberar el espacio.
const STALE_HOURS = 72;

/**
 * Cron diario (vercel.json): aborta subidas 'pending' abandonadas para liberar
 * el espacio reservado y las partes huérfanas en R2, y borra las publicaciones
 * que quedaron vacías. También crea las miniaturas y vistas previas que
 * falten (fotos subidas cuando falló la generación al momento) y vuelve a
 * comprobar los dominios propios pendientes (avisa por correo al activarse).
 * Vercel envía Authorization: Bearer <CRON_SECRET>.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - STALE_HOURS * 3600 * 1000).toISOString();
  const { data: stale, error } = await admin
    .from("assets")
    .select("id, r2_key, r2_upload_id")
    .eq("upload_status", "pending")
    .lt("created_at", cutoff)
    .limit(500);
  if (error) throw error;

  let cleaned = 0;
  for (const asset of stale ?? []) {
    try {
      if (asset.r2_key && asset.r2_upload_id) await abortMultipartUpload(asset.r2_key, asset.r2_upload_id);
      await admin.from("assets").delete().eq("id", asset.id).eq("upload_status", "pending");
      cleaned++;
    } catch (err) {
      console.error("[cron] No se pudo limpiar", asset.id, err);
    }
  }
  // Publicaciones vacías y sin copy (creadas para una subida que nunca terminó).
  const { data: emptyPosts } = await admin
    .from("posts")
    .select("id, caption, assets(count)")
    .is("caption", null)
    .lt("created_at", cutoff)
    .limit(500);
  const toDelete = (emptyPosts ?? [])
    .filter((p) => ((p.assets as unknown as { count: number }[] | null)?.[0]?.count ?? 0) === 0)
    .map((p) => p.id);
  if (toDelete.length > 0) await admin.from("posts").delete().in("id", toDelete);

  let domainsActivated = 0;
  try {
    for (const row of await recheckPendingDomains()) {
      const { data: creator } = await admin.from("creators").select("*").eq("id", row.creator_id).maybeSingle();
      const to = creator ? await creatorEmail(creator) : null;
      if (creator && to) {
        await sendDomainActiveEmail({ to, businessName: creator.business_name, domain: row.domain, locale: creator.locale });
      }
      await markDomainNotified(row.id);
      domainsActivated++;
    }
  } catch (err) {
    console.error("[cron] Dominios", err);
  }

  const variants = await generatePendingVariants({ limit: 300, budgetMs: 240_000 });

  return NextResponse.json({ cleaned, emptyPostsRemoved: toDelete.length, domainsActivated, variants });
}
