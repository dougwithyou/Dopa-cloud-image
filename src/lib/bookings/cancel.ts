import "server-only";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import type { BookingLocale } from "@/types/database";
import type { RefundFeesPaidBy } from "@/lib/bookings/charge";
import { refundConnectedPayment } from "@/lib/bookings/stripe-fees";
import { sendBookingCancellationEmail } from "@/lib/bookings/email/send";
import {
  fetchBooking,
  fetchCreator,
  fetchCustomer,
  fetchLandingPage,
  fetchLocation,
  fetchSlot,
  nowIso,
  releaseHoldForSlot,
  type AdminDb,
} from "@/lib/bookings/server";

export type CancelResult =
  | { ok: true; refundedCents: number; emailed: boolean; debitFailed: boolean }
  | { ok: false; status: number; error: string };

/**
 * Cancela una reserva del creador, con reembolso opcional (reserva + extras
 * pagados) y aviso al cliente. Los reembolsos son idempotentes por payment
 * intent: repetir la cancelación nunca devuelve el dinero dos veces.
 */
export async function cancelBooking(
  db: AdminDb,
  params: {
    creatorId: string;
    bookingId: string;
    refund: boolean;
    /** Quién asume las comisiones del reembolso (no se devuelven nunca). */
    feesPaidBy: RefundFeesPaidBy;
    notify: boolean;
    locale: BookingLocale;
  },
): Promise<CancelResult> {
  const booking = await fetchBooking(db, params.bookingId);
  if (!booking || booking.creator_id !== params.creatorId) return { ok: false, status: 404, error: "not_found" };
  if (booking.status === "cancelled") return { ok: false, status: 409, error: "already_cancelled" };

  const { data: paidOrders, error: ordersError } = await db
    .from("upsell_orders")
    .select("*")
    .eq("booking_id", booking.id)
    .eq("status", "paid");
  if (ordersError) throw ordersError;

  let refundedCents = 0;
  let firstRefundId: string | null = null;
  let debitFailed = false;
  if (params.refund) {
    const intents = new Set<string>();
    if (booking.payment_method === "stripe" && booking.paid_at && booking.stripe_payment_intent_id) {
      intents.add(booking.stripe_payment_intent_id);
    }
    for (const order of paidOrders ?? []) if (order.stripe_payment_intent_id) intents.add(order.stripe_payment_intent_id);
    if (intents.size === 0) return { ok: false, status: 400, error: "no_stripe_payment" };

    // Cobrado con destino a la cuenta del fotógrafo → sin devolver comisiones
    // (las asume él o se le descuentan al cliente, según elija).
    const connected = Boolean(booking.stripe_account_id);
    for (const intent of intents) {
      try {
        if (connected) {
          const r = await refundConnectedPayment(intent, params.feesPaidBy, { bookingId: booking.id });
          refundedCents += r.refundedCents;
          firstRefundId ??= r.refundId;
          debitFailed ||= r.debitFailed;
        } else {
          const refund = await stripe().refunds.create(
            { payment_intent: intent, reason: "requested_by_customer", metadata: { bookingId: booking.id } },
            { idempotencyKey: `booking-refund-${intent}` },
          );
          refundedCents += refund.amount;
          firstRefundId ??= refund.id;
        }
      } catch (err) {
        if (err instanceof Stripe.errors.StripeInvalidRequestError && err.code === "charge_already_refunded") continue;
        console.error("[bookings/cancel] reembolso rechazado", { bookingId: booking.id, intent, err });
        return { ok: false, status: 502, error: "refund_failed" };
      }
    }
  }

  const now = nowIso();
  const { error: updateError } = await db
    .from("bookings")
    .update({
      status: "cancelled",
      cancelled_at: now,
      ...(params.refund ? { refunded_at: now, refund_amount_cents: refundedCents, stripe_refund_id: firstRefundId } : {}),
    })
    .eq("id", booking.id);
  if (updateError) throw updateError;

  if (params.refund && paidOrders?.length) {
    await db.from("upsell_orders").update({ status: "cancelled", refunded_at: now }).in("id", paidOrders.map((o) => o.id));
  }
  await db.from("upsell_orders").update({ status: "cancelled" }).eq("booking_id", booking.id).eq("status", "pending");
  if (booking.invoice_id) {
    await db.from("invoices").update({ status: "void" }).eq("id", booking.invoice_id).in("status", ["draft", "sent"]);
  }
  if (booking.slot_id) {
    await releaseHoldForSlot(db, booking.slot_id).catch((err) => console.error("[bookings/cancel] hold", err));
  }

  let emailed = false;
  if (params.notify && booking.customer_id) {
    const [studio, customer, landingPage, location, slot] = await Promise.all([
      fetchCreator(db, booking.creator_id),
      fetchCustomer(db, booking.customer_id),
      booking.landing_page_id ? fetchLandingPage(db, booking.landing_page_id) : null,
      booking.location_id ? fetchLocation(db, booking.location_id) : null,
      booking.slot_id ? fetchSlot(db, booking.slot_id) : null,
    ]);
    if (studio && customer) {
      emailed = await sendBookingCancellationEmail({
        studio,
        customer,
        landingPage,
        location,
        slot,
        locale: params.locale,
        refund: params.refund ? { amountCents: refundedCents, currency: booking.currency } : null,
      });
    }
  }
  return { ok: true, refundedCents, emailed, debitFailed };
}
