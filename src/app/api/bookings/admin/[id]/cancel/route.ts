import { NextResponse } from "next/server";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { cancelBooking } from "@/lib/bookings/cancel";
import { bookingsDb } from "@/lib/bookings/server";
import { jsonError, readJson } from "@/lib/bookings/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  refund: z.boolean(),
  feesPaidBy: z.enum(["photographer", "client"]).default("client"),
  notify: z.boolean(),
  locale: z.enum(["en", "es"]),
});

/** El fotógrafo cancela una de sus reservas, con reembolso y aviso opcionales. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCreatorContext();
  if (!ctx) return jsonError(401, "unauthorized");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return jsonError(400, "invalid_request");
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  try {
    const result = await cancelBooking(bookingsDb(), { creatorId: ctx.creator.id, bookingId: id, ...parsed.data });
    if (!result.ok) return jsonError(result.status, result.error);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[bookings/cancel] POST", err);
    return jsonError(500, "cancel_failed");
  }
}
