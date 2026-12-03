import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { aiCreditWindow, type AiCreditWindow } from "@/lib/plans";
import { isPlatformAdmin } from "@/lib/admin/data";
import type { AiFeature, CreatorRow } from "@/types/database";

/** Saldo de créditos de IA que ve el fotógrafo. */
export interface AiCredits {
  limit: number;
  used: number;
  remaining: number;
  /** Cuándo vuelven a estar completos (ISO), o null. */
  resetsAt: string | null;
  trial: boolean;
}

type CreditCreator = Pick<CreatorRow, "id" | "user_id" | "plan" | "subscription_status" | "created_at" | "trial_ends_at">;

/** Créditos de los administradores de la plataforma (para probar sin tope). */
const ADMIN_AI_CREDITS = 1000;

async function windowFor(creator: CreditCreator): Promise<AiCreditWindow> {
  const w = aiCreditWindow(creator);
  return (await isPlatformAdmin(creator.user_id)) ? { ...w, limit: ADMIN_AI_CREDITS } : w;
}

function credits(creator: CreditCreator, limit: number, used: number, resetsAt: string | null): AiCredits {
  return {
    limit,
    used: Math.min(used, limit),
    remaining: Math.max(0, limit - used),
    resetsAt,
    trial: creator.subscription_status === "trialing",
  };
}

export async function getAiCredits(creator: CreditCreator): Promise<AiCredits> {
  const w = await windowFor(creator);
  const { count, error } = await createAdminClient()
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creator.id)
    .gte("created_at", w.since);
  if (error) throw error;
  return credits(creator, w.limit, count ?? 0, w.resetsAt);
}

/**
 * Gasta un crédito antes de llamar a la IA. Si no quedan, devuelve el saldo
 * sin gastar. Si la IA falla después, hay que llamar a refundAiCredit.
 */
export async function consumeAiCredit(
  creator: CreditCreator,
  feature: AiFeature,
): Promise<{ ok: true; usageId: string; credits: AiCredits } | { ok: false; credits: AiCredits }> {
  const w = await windowFor(creator);
  const { data, error } = await createAdminClient().rpc("consume_ai_credit", {
    p_creator_id: creator.id,
    p_feature: feature,
    p_limit: w.limit,
    p_since: w.since,
  });
  if (error) throw error;
  const row = data?.[0];
  const used = row?.used ?? w.limit;
  const balance = credits(creator, w.limit, used, w.resetsAt);
  return row?.usage_id ? { ok: true, usageId: row.usage_id, credits: balance } : { ok: false, credits: balance };
}

/** Devuelve el crédito de un uso que falló. */
export async function refundAiCredit(usageId: string): Promise<void> {
  const { error } = await createAdminClient().from("ai_usage").delete().eq("id", usageId);
  if (error) console.error("[ai-credits] no se pudo devolver el crédito", error.message);
}
