import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { creatorEmail } from "@/lib/billing";
import { isPlatformAdmin } from "@/lib/admin/data";
import { getUsage } from "@/lib/limits";
import { deleteObject } from "@/lib/r2";
import { deleteAssetVariants } from "@/lib/asset-variants";
import { sendStoragePurgeWarning, sendStoragePurged } from "@/lib/email";
import { freePlanStep, pickOldestToDelete, purgeDate } from "@/lib/free-plan";
import type { CreatorRow } from "@/types/database";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Cron diario (vercel.json) para las cuentas que bajaron al plan Gratis:
 * - si ya están dentro de 5 GB, se cierra el plazo;
 * - 7 días antes del día 30 se les avisa por correo del borrado;
 * - el día 30 (y al menos 7 días después del aviso) se borran los archivos
 *   más antiguos hasta quedar dentro del límite y se manda un resumen.
 * Vercel envía Authorization: Bearer <CRON_SECRET>.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: creators, error } = await admin
    .from("creators")
    .select("*")
    .eq("plan", "free")
    .not("downgraded_at", "is", null)
    .limit(500);
  if (error) throw error;

  const result = { checked: 0, cleared: 0, warned: 0, purged: 0, filesDeleted: 0 };
  const now = new Date();
  for (const creator of creators ?? []) {
    result.checked++;
    try {
      if (await isPlatformAdmin(creator.user_id)) continue;
      const usage = await getUsage(creator.id);
      if (usage.storageUsedBytes <= creator.storage_limit_bytes) {
        await clear(creator.id);
        result.cleared++;
        continue;
      }
      const step = freePlanStep({ downgradedAt: creator.downgraded_at!, warnedAt: creator.storage_purge_warned_at, now });
      if (step === "warn") {
        await warn(creator, usage.storageUsedBytes, now);
        result.warned++;
      } else if (step === "purge") {
        result.filesDeleted += await purge(creator, usage.storageUsedBytes);
        result.purged++;
      }
    } catch (err) {
      console.error("[cron free-plan] Error con el creador", creator.id, err);
    }
  }
  return NextResponse.json(result);
}

async function clear(creatorId: string): Promise<void> {
  await createAdminClient()
    .from("creators")
    .update({ downgraded_at: null, storage_purge_warned_at: null })
    .eq("id", creatorId);
}

async function warn(creator: CreatorRow, usedBytes: number, now: Date): Promise<void> {
  // Se marca antes de enviar para no repetir el correo si algo falla después.
  const { data: claimed } = await createAdminClient()
    .from("creators")
    .update({ storage_purge_warned_at: now.toISOString() })
    .eq("id", creator.id)
    .is("storage_purge_warned_at", null)
    .select("id")
    .maybeSingle();
  if (!claimed) return;
  try {
    const to = await creatorEmail(creator);
    if (!to) throw new Error("Sin correo del creador");
    await sendStoragePurgeWarning({
      to,
      businessName: creator.business_name,
      usedBytes,
      limitBytes: creator.storage_limit_bytes,
      purgeOn: purgeDate(creator.downgraded_at!, now),
      locale: creator.locale,
    });
  } catch (err) {
    // Sin aviso no se borra nada: se libera la marca y se reintenta mañana.
    await createAdminClient().from("creators").update({ storage_purge_warned_at: null }).eq("id", creator.id);
    throw err;
  }
}

/** Borra los archivos más antiguos (original y versiones) hasta quedar en el límite. */
async function purge(creator: CreatorRow, usedBytes: number): Promise<number> {
  const admin = createAdminClient();
  const { data: files, error } = await admin
    .from("assets")
    .select("id, r2_key, size_bytes, created_at")
    .eq("creator_id", creator.id)
    .eq("upload_status", "complete")
    .order("created_at", { ascending: true })
    .limit(5000);
  if (error) throw error;
  const victims = pickOldestToDelete(files ?? [], usedBytes, creator.storage_limit_bytes);

  let freed = 0;
  let count = 0;
  for (const f of victims) {
    await deleteObject(f.r2_key).catch(() => undefined);
    await deleteAssetVariants(f.r2_key);
    const { error: delError } = await admin.from("assets").delete().eq("id", f.id).eq("creator_id", creator.id);
    if (delError) {
      console.error("[cron free-plan] No se pudo borrar", f.id, delError);
      continue;
    }
    freed += Number(f.size_bytes);
    count++;
  }

  const fits = usedBytes - freed <= creator.storage_limit_bytes;
  if (fits) await clear(creator.id);
  if (count > 0) {
    const to = await creatorEmail(creator);
    if (to) {
      await sendStoragePurged({
        to,
        businessName: creator.business_name,
        count,
        freedBytes: freed,
        limitBytes: creator.storage_limit_bytes,
        locale: creator.locale,
      });
    }
  }
  return count;
}
