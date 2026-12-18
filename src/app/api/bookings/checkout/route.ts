import type { NextRequest } from "next/server";
import { z } from "zod";
import { MAX_DISTINCT_ITEMS, MAX_ITEM_QUANTITY, startBookingCheckout } from "@/lib/bookings/checkout";
import { bookingsDb } from "@/lib/bookings/server";
import { flowResponse, jsonError, readJson } from "@/lib/bookings/http";
import { limitRequest } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  holdId: z.uuid(),
  landingPageId: z.uuid(),
  partySize: z.number().int().min(1).max(50),
  locale: z.enum(["en", "es"]),
  promoParam: z.string().trim().max(120).nullish(),
  // Código escrito en el checkout, o noDiscount si quitó el automático.
  discountCode: z.string().trim().min(1).max(64).nullish(),
  noDiscount: z.boolean().optional(),
  items: z
    .array(z.object({ productId: z.uuid(), quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY) }))
    .max(MAX_DISTINCT_ITEMS * 2)
    .optional(),
});

/**
 * Crea la reserva pendiente (ocupa el horario) y la sesión de Stripe con la
 * sesión, las personas adicionales y los extras. Precios calculados aquí; el
 * navegador solo envía ids y cantidades. El webhook la confirma.
 */
export async function POST(req: NextRequest) {
  const limited = await limitRequest("checkout", req);
  if (limited) return limited;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  try {
    return flowResponse(await startBookingCheckout(bookingsDb(), parsed.data));
  } catch (err) {
    console.error("[bookings/checkout] POST", err);
    return jsonError(500, "checkout_failed");
  }
}
