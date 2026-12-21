"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyCreator } from "@/lib/disputes/server";

/** Un administrador reanuda los cobros de un estudio pausado por disputas repetidas. */
export async function resumeCharges(formData: FormData): Promise<void> {
  await requireAdmin("/dashboard/admin");
  const id = z.uuid().safeParse(formData.get("creatorId"));
  if (!id.success) return;
  const { data } = await createAdminClient()
    .from("creators")
    .update({ charges_paused_at: null, charges_paused_reason: null })
    .eq("id", id.data)
    .not("charges_paused_at", "is", null)
    .select("id")
    .maybeSingle();
  if (data) await notifyCreator(data.id, { kind: "resumed" });
  revalidatePath("/dashboard/admin");
}
