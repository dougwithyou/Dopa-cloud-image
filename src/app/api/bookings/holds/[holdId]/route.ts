import { NextResponse } from "next/server";
import { z } from "zod";
import { bookingsDb, releaseHold } from "@/lib/bookings/server";
import { jsonError } from "@/lib/bookings/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Libera un hold (el cliente volvió atrás o cerró la página). Idempotente:
 * siempre 204, para que un envío repetido nunca muestre un error.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ holdId: string }> }) {
  const { holdId } = await params;
  if (!z.uuid().safeParse(holdId).success) return jsonError(400, "invalid_request");
  try {
    await releaseHold(bookingsDb(), holdId);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("[bookings/holds] DELETE", err);
    return jsonError(500, "release_failed");
  }
}
