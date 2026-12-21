"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** Un administrador reanuda los cobros de un estudio pausado por disputas repetidas. */
export async function resumeCharges(formData: FormData): Promise<void> {
  await requireAdmin("/dashboard/admin");
  const id = z.uuid().safeParse(formData.get("creatorId"));
  if (!id.success) return;
  await createAdminClient().from("creators").update({ charges_paused_at: null, charges_paused_reason: null }).eq("id", id.data);
  revalidatePath("/dashboard/admin");
}
