import "server-only";
import { stripe } from "@/lib/stripe";
import type { BookingRow, InvoiceRow, PaymentMethod } from "@/types/database";
import { bookingChargeTarget, chargeAccountId } from "@/lib/bookings/charge";
import { sendInvoiceEmail, sendInvoicePaidEmails } from "@/lib/bookings/email/send";
import { invoiceSessionParams } from "@/lib/bookings/session-params";
import { invoicePayUrl } from "@/lib/bookings/urls";
import { fetchCreator, fetchLocation, fetchSlot, nowIso, slotIsAvailable, type AdminDb } from "@/lib/bookings/server";
import type { FlowResult } from "@/lib/bookings/checkout";
import { studioLinks } from "@/lib/domains/urls";

// Facturas del módulo de Reservas (traídas de Dopa Booking, src/lib/invoices).

export async function fetchInvoiceByToken(db: AdminDb, token: string): Promise<InvoiceRow | null> {
  if (!/^[0-9a-f]{20,64}$/i.test(token)) return null;
  const { data, error } = await db.from("invoices").select("*").eq("token", token).maybeSingle();
  if (error) throw error;
  return data;
}

export async function nextInvoiceNumber(db: AdminDb, creatorId: string): Promise<number> {
  const { data, error } = await db.rpc("next_invoice_number", { p_creator_id: creatorId });
  if (error) throw error;
  return data;
}

/**
 * Aparta el horario de una factura con una reserva `pending` que el pago
 * confirma después (las landings lo muestran como ocupado). El índice único
 * "una reserva activa por horario" impide la doble reserva.
 */
export async function reserveSlotForInvoice(
  db: AdminDb,
  params: {
    creatorId: string;
    slotId: string;
    customerId: string;
    amountCents: number;
    currency: string;
    invoiceId: string;
    note: string;
  },
): Promise<{ booking: BookingRow } | { error: "slot_unavailable" }> {
  const slot = await fetchSlot(db, params.slotId);
  if (!slot || slot.is_blocked || slot.creator_id !== params.creatorId) return { error: "slot_unavailable" };
  if (!(await slotIsAvailable(db, slot.id))) return { error: "slot_unavailable" };
  const { data, error } = await db
    .from("bookings")
    .insert({
      creator_id: params.creatorId,
      location_id: slot.location_id,
      slot_id: slot.id,
      customer_id: params.customerId,
      status: "pending",
      amount_cents: params.amountCents,
      currency: params.currency,
      payment_method: "stripe",
      created_by_admin: true,
      invoice_id: params.invoiceId,
      admin_note: params.note,
    })
    .select("*")
    .single();
  if (error?.code === "23505") return { error: "slot_unavailable" };
  if (error) throw error;
  return { booking: data };
}

/**
 * Marca la factura pagada (webhook o "marcar como pagada"), confirma su reserva
 * y envía el recibo y el aviso al estudio. Idempotente.
 */
export async function markInvoicePaid(
  db: AdminDb,
  invoiceId: string,
  payment: { method: PaymentMethod; paymentIntentId?: string | null; checkoutSessionId?: string | null },
): Promise<{ alreadyPaid: boolean }> {
  const paidAt = nowIso();
  const { data, error } = await db
    .from("invoices")
    .update({
      status: "paid",
      paid_at: paidAt,
      ...(payment.paymentIntentId ? { stripe_payment_intent_id: payment.paymentIntentId } : {}),
      ...(payment.checkoutSessionId ? { stripe_checkout_session_id: payment.checkoutSessionId } : {}),
    })
    .eq("id", invoiceId)
    .in("status", ["draft", "sent"])
    .select("*");
  if (error) throw error;
  const invoice = data?.[0];
  if (!invoice) return { alreadyPaid: true };

  if (invoice.booking_id) {
    await db
      .from("bookings")
      .update({
        status: "confirmed",
        paid_at: paidAt,
        payment_method: payment.method,
        stripe_account_id: invoice.stripe_account_id,
        ...(payment.paymentIntentId ? { stripe_payment_intent_id: payment.paymentIntentId } : {}),
        ...(payment.checkoutSessionId ? { stripe_checkout_session_id: payment.checkoutSessionId } : {}),
      })
      .eq("id", invoice.booking_id)
      .neq("status", "cancelled");
  }

  try {
    const [studio, slot, location] = await Promise.all([
      fetchCreator(db, invoice.creator_id),
      invoice.slot_id ? fetchSlot(db, invoice.slot_id) : null,
      invoice.location_id ? fetchLocation(db, invoice.location_id) : null,
    ]);
    if (studio) await sendInvoicePaidEmails({ studio, invoice, location, slot });
  } catch (err) {
    console.error("[invoices] fallo al enviar los correos de pago", { invoiceId, err });
  }
  return { alreadyPaid: false };
}

/** Anula una factura sin pagar y cancela su reserva (libera el horario). */
export async function voidInvoice(db: AdminDb, invoice: Pick<InvoiceRow, "id" | "booking_id">): Promise<void> {
  await db.from("invoices").update({ status: "void" }).eq("id", invoice.id).in("status", ["draft", "sent"]);
  if (invoice.booking_id) {
    await db
      .from("bookings")
      .update({ status: "cancelled", cancelled_at: nowIso() })
      .eq("id", invoice.booking_id)
      .eq("status", "pending");
  }
}

/** Envía la factura al cliente y la marca como enviada. */
export async function sendInvoice(db: AdminDb, invoice: InvoiceRow): Promise<boolean> {
  const [studio, slot, location] = await Promise.all([
    fetchCreator(db, invoice.creator_id),
    invoice.slot_id ? fetchSlot(db, invoice.slot_id) : null,
    invoice.location_id ? fetchLocation(db, invoice.location_id) : null,
  ]);
  if (!studio) return false;
  const sent = await sendInvoiceEmail({ studio, invoice, location, slot, payUrl: invoicePayUrl(await studioLinks(studio), invoice.token) });
  await db
    .from("invoices")
    .update({ sent_at: nowIso(), ...(invoice.status === "draft" ? { status: "sent" as const } : {}) })
    .eq("id", invoice.id);
  return sent;
}

/** Sesión de Stripe para pagar una factura desde su enlace. */
export async function startInvoiceCheckout(db: AdminDb, token: string): Promise<FlowResult> {
  const invoice = await fetchInvoiceByToken(db, token);
  if (!invoice) return { ok: false, status: 404, error: "not_found" };
  if (invoice.status === "paid" || invoice.status === "void") return { ok: false, status: 409, error: `invoice_${invoice.status}` };
  if (invoice.total_cents < 50) return { ok: false, status: 409, error: "nothing_to_pay" };

  const creator = await fetchCreator(db, invoice.creator_id);
  const target = creator ? bookingChargeTarget(creator) : null;
  if (!target) return { ok: false, status: 400, error: "stripe_not_connected" };
  if (creator!.charges_paused_at) return { ok: false, status: 403, error: "charges_paused" };

  try {
    const session = await stripe().checkout.sessions.create(
      invoiceSessionParams({ target, invoice, payUrl: invoicePayUrl(await studioLinks(creator!), invoice.token) }),
    );
    if (!session.url) return { ok: false, status: 502, error: "stripe_session_failed" };
    await db
      .from("invoices")
      .update({ stripe_checkout_session_id: session.id, stripe_account_id: chargeAccountId(target) })
      .eq("id", invoice.id);
    return { ok: true, url: session.url };
  } catch (err) {
    console.error("[invoices/checkout] Stripe rechazó la sesión", err);
    return { ok: false, status: 502, error: "stripe_session_failed" };
  }
}
