"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { failOrder, fulfillOrder, releaseHeldOrder } from "@/lib/print-fulfillment";
import { createAdminClient } from "@/lib/supabase/admin";

const OrderId = z.uuid();

/** Pedido retenido por riesgo: el administrador lo revisó y lo manda a WHCC. */
export async function releaseOrder(formData: FormData): Promise<void> {
  await requireAdmin("/dashboard/admin");
  const id = OrderId.safeParse(formData.get("orderId"));
  if (!id.success) return;
  if (await releaseHeldOrder(id.data)) after(() => fulfillOrder(id.data));
  revalidatePath("/dashboard/admin");
}

/** Pedido retenido por riesgo: se reembolsa completo y se cancela (el comprador recibe un correo). */
export async function refundHeldOrder(formData: FormData): Promise<void> {
  await requireAdmin("/dashboard/admin");
  const id = OrderId.safeParse(formData.get("orderId"));
  if (!id.success) return;
  const { data: order } = await createAdminClient().from("print_orders").select("status").eq("id", id.data).maybeSingle();
  if (order?.status !== "review") return;
  await failOrder(id.data, "Pedido retenido por riesgo de fraude y reembolsado tras revisarlo.", "refunded");
  revalidatePath("/dashboard/admin");
}
