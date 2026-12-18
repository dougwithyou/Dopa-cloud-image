import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { bookingsDb, createHold } from "@/lib/bookings/server";
import { jsonError, readJson } from "@/lib/bookings/http";
import { limitRequest } from "@/lib/security/rate-limit";
import { passesTurnstile } from "@/lib/security/turnstile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  slotId: z.uuid(),
  landingPageId: z.uuid(),
  clientName: z.string().trim().min(1).max(160),
  clientEmail: z.email().max(254),
  clientPhone: z.string().trim().max(40).nullish(),
  locale: z.enum(["en", "es"]).optional(),
  // Captcha invisible (Cloudflare Turnstile), si está activado.
  turnstileToken: z.string().max(4096).nullish(),
});

/**
 * Aparta el horario mientras el cliente paga (hold). 409 slot_unavailable si
 * alguien más lo tomó. La verificación es atómica en Postgres.
 */
export async function POST(req: NextRequest) {
  const limited = await limitRequest("booking-hold", req);
  if (limited) return limited;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const p = parsed.data;
  if (!(await passesTurnstile(p.turnstileToken, req.headers))) return jsonError(400, "captcha");
  try {
    const result = await createHold(bookingsDb(), {
      slotId: p.slotId,
      landingPageId: p.landingPageId,
      name: p.clientName,
      email: p.clientEmail,
      phone: p.clientPhone?.trim() || null,
      locale: p.locale ?? null,
    });
    if ("error" in result) return jsonError(result.error === "slot_unavailable" ? 409 : 404, result.error);
    return NextResponse.json({ holdId: result.hold.id, expiresAt: result.hold.expires_at });
  } catch (err) {
    console.error("[bookings/holds] POST", err);
    return jsonError(500, "hold_failed");
  }
}
