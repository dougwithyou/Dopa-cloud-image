import { startInvoiceCheckout } from "@/lib/bookings/invoices";
import { bookingsDb } from "@/lib/bookings/server";
import { flowResponse, jsonError } from "@/lib/bookings/http";
import { limitRequest } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Paga una factura desde su enlace público (/factura/{token}). */
export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const limited = await limitRequest("checkout", _req);
  if (limited) return limited;
  const { token } = await params;
  try {
    return flowResponse(await startInvoiceCheckout(bookingsDb(), token));
  } catch (err) {
    console.error("[invoices/checkout] POST", err);
    return jsonError(500, "checkout_failed");
  }
}
