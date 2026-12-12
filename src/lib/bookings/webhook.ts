import "server-only";
import type Stripe from "stripe";
import { bookingSessionKind, type BookingSessionKind } from "@/lib/bookings/charge";
import { markInvoicePaid } from "@/lib/bookings/invoices";
import { notifyBookingConfirmed } from "@/lib/bookings/notify";
import { settleStripeFee } from "@/lib/bookings/stripe-fees";
import { asLocale, bookingsDb, confirmBooking, fetchBooking, nowIso, releaseHoldForSlot, type AdminDb } from "@/lib/bookings/server";

// Eventos de Stripe del módulo de Reservas. Solo procesa sesiones con
// metadata.app = "hi-dopa-cloud": las de Dopa Booking (app = "dopa-booking") y
// otras apps que comparten la cuenta de Stripe se ignoran.

export { bookingSessionKind };

function meta(session: Stripe.Checkout.Session, key: string): string | undefined {
  const value = session.metadata?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function paymentIntentId(session: Stripe.Checkout.Session): string | null {
  const pi = session.payment_intent;
  if (!pi) return null;
  return typeof pi === "string" ? pi : pi.id;
}

/** Marca pagados los extras de esta sesión (por id de sesión o, de respaldo, por metadata). */
async function markSessionOrdersPaid(db: AdminDb, session: Stripe.Checkout.Session): Promise<number> {
  const patch = { status: "paid" as const, stripe_payment_intent_id: paymentIntentId(session), stripe_checkout_session_id: session.id };
  const { data, error } = await db
    .from("upsell_orders")
    .update(patch)
    .eq("stripe_checkout_session_id", session.id)
    .eq("status", "pending")
    .select("id");
  if (error) throw error;
  if (data?.length) return data.length;
  const ids = meta(session, "upsellOrderIds")?.split(",").filter(Boolean) ?? [];
  if (ids.length === 0) return 0;
  const { data: byIds, error: byIdsError } = await db
    .from("upsell_orders")
    .update(patch)
    .in("id", ids)
    .eq("status", "pending")
    .select("id");
  if (byIdsError) throw byIdsError;
  return byIds?.length ?? 0;
}

export async function handleBookingSessionCompleted(session: Stripe.Checkout.Session, kind: BookingSessionKind): Promise<void> {
  // Métodos de pago diferidos completan la sesión sin pagar: se espera a
  // checkout.session.async_payment_succeeded.
  if (session.payment_status === "unpaid") return;
  const db = bookingsDb();

  // La comisión real de Stripe (también con tarjetas extranjeras) la paga el
  // fotógrafo: se cuadra con la estimada. Un fallo no frena la confirmación.
  const intent = paymentIntentId(session);
  if (intent) {
    await settleStripeFee(intent).catch((err) => console.error("[bookings/fees] ajuste de comisión", { intent, err }));
  }

  if (kind === "invoice") {
    const invoiceId = meta(session, "invoiceId");
    if (!invoiceId) return;
    await markInvoicePaid(db, invoiceId, { method: "stripe", paymentIntentId: paymentIntentId(session), checkoutSessionId: session.id });
    return;
  }

  const bookingId = meta(session, "bookingId") ?? session.client_reference_id ?? undefined;
  if (!bookingId) return;

  if (kind === "booking_upsell") {
    const count = await markSessionOrdersPaid(db, session);
    if (count === 0) console.warn("[bookings/webhook] sesión de extras sin órdenes pendientes", { bookingId, sessionId: session.id });
    return;
  }

  // Orden corregido en Dopa Booking: primero los extras (el correo los lista),
  // luego la reserva, y al final los correos (una sola vez).
  await markSessionOrdersPaid(db, session);
  const result = await confirmBooking(db, {
    bookingId,
    paymentIntentId: paymentIntentId(session),
    checkoutSessionId: session.id,
  });
  if (result.booking && !result.alreadyConfirmed) {
    await notifyBookingConfirmed(db, result.booking, asLocale(meta(session, "locale")));
  }
}

/**
 * Sesión vencida sin pago: se cancelan los extras pendientes y, si era la
 * sesión de una reserva pendiente, la reserva, para devolver el horario.
 * (Una factura abandonada sigue pagable: no cambia nada.)
 */
export async function handleBookingSessionExpired(session: Stripe.Checkout.Session, kind: BookingSessionKind): Promise<void> {
  if (kind === "invoice") return;
  const db = bookingsDb();
  await db.from("upsell_orders").update({ status: "cancelled" }).eq("stripe_checkout_session_id", session.id).eq("status", "pending");
  if (kind !== "booking") return;

  const bookingId = meta(session, "bookingId") ?? session.client_reference_id ?? undefined;
  if (!bookingId) return;
  const booking = await fetchBooking(db, bookingId);
  if (!booking || booking.status !== "pending") return;
  // Solo la reserva a la que pertenece esta sesión (un reintento crea otra).
  if (booking.stripe_checkout_session_id && booking.stripe_checkout_session_id !== session.id) return;

  await db
    .from("bookings")
    .update({ status: "cancelled", ...(booking.admin_note ? {} : { admin_note: `Pago no completado (${nowIso()})` }) })
    .eq("id", booking.id)
    .eq("status", "pending");
  if (booking.slot_id) await releaseHoldForSlot(db, booking.slot_id);
}
