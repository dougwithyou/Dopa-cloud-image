import { NextResponse } from "next/server";
import { z } from "zod";
import { applyDiscount } from "@/lib/bookings/pricing";
import { bookingsDb, fetchLandingPage, resolveTypedDiscount } from "@/lib/bookings/server";
import { jsonError, readJson } from "@/lib/bookings/http";
import { limitRequest } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({ landingPageId: z.uuid(), code: z.string().trim().min(1).max(64) });

/** Valida un código escrito en el checkout y devuelve el precio con descuento. */
export async function POST(req: Request) {
  const limited = await limitRequest("discount-preview", req);
  if (limited) return limited;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  try {
    const db = bookingsDb();
    const page = await fetchLandingPage(db, parsed.data.landingPageId);
    if (!page || page.status !== "published") return jsonError(404, "landing_page_not_found");
    const code = await resolveTypedDiscount(db, { creatorId: page.creator_id, code: parsed.data.code, landingPageId: page.id });
    if (!code) return jsonError(404, "invalid_discount_code");
    return NextResponse.json({
      code: code.code,
      type: code.type,
      value: Number(code.value),
      currency: code.currency,
      sessionCents: applyDiscount(page.base_price_cents ?? 0, code),
    });
  } catch (err) {
    console.error("[bookings/discount-preview]", err);
    return jsonError(500, "preview_failed");
  }
}
