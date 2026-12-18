import type { NextRequest } from "next/server";
import { z } from "zod";
import { MAX_DISTINCT_ITEMS, MAX_ITEM_QUANTITY, startUpsellCheckout } from "@/lib/bookings/checkout";
import { bookingsDb } from "@/lib/bookings/server";
import { flowResponse, jsonError, readJson } from "@/lib/bookings/http";
import { limitRequest } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  bookingId: z.uuid(),
  locale: z.enum(["en", "es"]),
  items: z
    .array(z.object({ productId: z.uuid(), quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY) }))
    .min(1)
    .max(MAX_DISTINCT_ITEMS * 2),
});

/** Extras comprados después de pagar la reserva (una sesión de Stripe aparte). */
export async function POST(req: NextRequest) {
  const limited = await limitRequest("checkout", req);
  if (limited) return limited;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  try {
    return flowResponse(await startUpsellCheckout(bookingsDb(), parsed.data));
  } catch (err) {
    console.error("[bookings/upsell-checkout] POST", err);
    return jsonError(500, "upsell_checkout_failed");
  }
}
