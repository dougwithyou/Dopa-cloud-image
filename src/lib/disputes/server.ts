import "server-only";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyPlatformAdmins } from "@/lib/admin/alerts";
import { sendCreatorRiskNotice, type CreatorRiskNotice } from "@/lib/email";
import { appUrl } from "@/lib/env";
import { cancelBooking } from "@/lib/bookings/cancel";
import { failOrder, transferEarnings } from "@/lib/print-fulfillment";
import {
  REPEAT_WINDOW_DAYS,
  chargeSourceFromMetadata,
  efwAction,
  reversibleCents,
  shouldPauseCreator,
  sourceLabel,
} from "@/lib/disputes/rules";
import type { PaymentDisputeRow, PaymentDisputeSource, PrintOrderStatus } from "@/types/database";

// Disputas (contracargos) y alertas tempranas de fraude de Stripe.
//
//   * Disputa: se avisa a los administradores, se le retira al fotógrafo lo que
//     recibió por ese cobro (si se gana, se le devuelve) y, a partir de la
//     segunda disputa en 180 días, se pausan sus cobros nuevos.
//   * Alerta temprana (antes de que exista disputa): se reembolsa el cobro para
//     evitar el contracargo y su comisión, y se avisa a los administradores.
//
// La cuenta de Stripe se comparte con otras apps: solo se actúa sobre cobros
// que se pueden ligar a un registro de Hi Dopa Cloud.

const admin = () => createAdminClient();
const idOf = (v: string | { id: string } | null | undefined) => (v ? (typeof v === "string" ? v : v.id) : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Resolved = {
  charge: Stripe.Charge;
  paymentIntentId: string | null;
  source: PaymentDisputeSource;
  sourceId: string | null;
  creatorId: string | null;
  printStatus: PrintOrderStatus | null;
  printTransferId: string | null;
};

/** Liga un cobro de Stripe con su reserva, extra, factura, pedido o suscripción. */
async function resolveCharge(chargeId: string): Promise<Resolved | null> {
  const charge = await stripe().charges.retrieve(chargeId, { expand: ["transfer", "payment_intent"] });
  const pi = charge.payment_intent && typeof charge.payment_intent === "object" ? charge.payment_intent : null;
  const paymentIntentId = idOf(charge.payment_intent);
  const base = { charge, paymentIntentId, printStatus: null, printTransferId: null };
  const db = admin();
  const meta = chargeSourceFromMetadata(pi?.metadata ?? charge.metadata);
  const id = meta?.id && UUID.test(meta.id) ? meta.id : null;

  if (meta?.source === "print_order") {
    const { data: order } = id
      ? await db.from("print_orders").select("id, creator_id, status, stripe_transfer_id").eq("id", id).maybeSingle()
      : await db.from("print_orders").select("id, creator_id, status, stripe_transfer_id").eq("stripe_charge_id", charge.id).maybeSingle();
    if (!order) return null;
    return { ...base, source: "print_order", sourceId: order.id, creatorId: order.creator_id, printStatus: order.status, printTransferId: order.stripe_transfer_id };
  }
  if (meta?.source === "booking" || meta?.source === "booking_upsell") {
    if (!id) return null;
    const { data: booking } = await db.from("bookings").select("id, creator_id").eq("id", id).maybeSingle();
    if (!booking) return null;
    return { ...base, source: meta.source, sourceId: booking.id, creatorId: booking.creator_id };
  }
  if (meta?.source === "invoice") {
    if (!id) return null;
    const { data: invoice } = await db.from("invoices").select("id, creator_id").eq("id", id).maybeSingle();
    if (!invoice) return null;
    return { ...base, source: "invoice", sourceId: invoice.id, creatorId: invoice.creator_id };
  }
  // Suscripción a Hi Dopa Cloud: el cliente de Stripe es el fotógrafo.
  const customer = idOf(charge.customer);
  if (!customer) return null;
  const { data: creator } = await db.from("creators").select("id").eq("stripe_customer_id", customer).maybeSingle();
  if (!creator) return null;
  return { ...base, source: "subscription", sourceId: null, creatorId: creator.id };
}

function money(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("es-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function stripeLink(livemode: boolean, path: string): string {
  return `https://dashboard.stripe.com/${livemode ? "" : "test/"}${path}`;
}

async function studioName(creatorId: string | null): Promise<string> {
  if (!creatorId) return "—";
  const { data } = await admin().from("creators").select("business_name").eq("id", creatorId).maybeSingle();
  return data?.business_name ?? "—";
}

async function loadRow(stripeObjectId: string): Promise<PaymentDisputeRow | null> {
  const { data } = await admin().from("payment_disputes").select("*").eq("stripe_object_id", stripeObjectId).maybeSingle();
  return data;
}

/**
 * Aviso por correo al fotógrafo (en su idioma; las respuestas llegan a
 * hola@hidopacloud.com). Nunca lanza. El estudio de la plataforma no lo recibe:
 * Doug ya recibe el aviso de administrador.
 */
export async function notifyCreator(creatorId: string | null, notice: CreatorRiskNotice): Promise<void> {
  if (!creatorId) return;
  try {
    const db = admin();
    const { data: creator } = await db
      .from("creators")
      .select("user_id, business_name, locale, booking_direct_charges")
      .eq("id", creatorId)
      .maybeSingle();
    if (!creator || creator.booking_direct_charges) return;
    const { data } = await db.auth.admin.getUserById(creator.user_id);
    const to = data.user?.email;
    if (!to) return;
    await sendCreatorRiskNotice({ to, businessName: creator.business_name, locale: creator.locale, notice });
  } catch (err) {
    console.error("[disputes] no se pudo avisar al fotógrafo", { creatorId, kind: notice.kind, err });
  }
}

/** Aviso de disputa al fotógrafo (no para suscripciones ni consultas sin contracargo). */
async function notifyCreatorOfDispute(r: Resolved, dispute: Stripe.Dispute, reversed: number | null): Promise<void> {
  if (r.source === "subscription" || isInquiry(dispute.status)) return;
  await notifyCreator(r.creatorId, {
    kind: "dispute",
    source: r.source,
    amount: money(dispute.amount, dispute.currency),
    reversed: reversed ? money(reversed, dispute.currency) : null,
    held: r.source === "print_order" && !r.printTransferId,
    dueBy: dispute.evidence_details?.due_by ? new Date(dispute.evidence_details.due_by * 1000) : null,
  });
}

/** En una consulta previa (warning_*) Stripe todavía no retiró el dinero. */
const isInquiry = (status: string) => status.startsWith("warning_");

/** Lo que recibió el fotógrafo por el cobro, como transferencia de Stripe (o null si no hubo). */
async function photographerTransfer(r: Resolved): Promise<Stripe.Transfer | null> {
  if (r.charge.transfer && typeof r.charge.transfer === "object") return r.charge.transfer;
  if (r.source === "print_order" && r.printTransferId) return stripe().transfers.retrieve(r.printTransferId);
  return null;
}

/** Retira al fotógrafo lo que recibió por un cobro en disputa (una sola vez). Devuelve lo retirado o null si falló. */
async function reverseForDispute(row: PaymentDisputeRow, r: Resolved, dispute: Stripe.Dispute): Promise<number | null> {
  if (row.reversed_cents > 0 || isInquiry(dispute.status)) return row.reversed_cents;
  try {
    const transfer = await photographerTransfer(r);
    if (!transfer) {
      // Pedido de la tienda aún sin pagar al fotógrafo: se retiene. La
      // transferencia no se crea mientras la disputa siga abierta o perdida.
      if (r.source === "print_order" && r.sourceId && r.printStatus === "paid") {
        await admin().from("print_orders").update({ status: "review" }).eq("id", r.sourceId).eq("status", "paid");
      }
      return 0;
    }
    const cents = reversibleCents(transfer, dispute.amount);
    if (cents <= 0) return 0;
    await stripe().transfers.createReversal(
      transfer.id,
      { amount: cents, metadata: { reason: "dispute", dispute: dispute.id } },
      { idempotencyKey: `dispute-reverse-${dispute.id}` },
    );
    await admin().from("payment_disputes").update({ reversed_cents: cents, updated_at: new Date().toISOString() }).eq("id", row.id);
    return cents;
  } catch (err) {
    console.error("[disputes] no se pudo retirar la transferencia", { dispute: dispute.id, err });
    return null;
  }
}

/** Desde la segunda disputa en la ventana, se pausan los cobros nuevos del fotógrafo. */
async function pauseIfRepeat(creatorId: string): Promise<boolean> {
  const db = admin();
  // El estudio de la plataforma (cobra con su propia cuenta) no se pausa.
  const { data: creator } = await db.from("creators").select("booking_direct_charges").eq("id", creatorId).maybeSingle();
  if (!creator || creator.booking_direct_charges) return false;
  const since = new Date(Date.now() - REPEAT_WINDOW_DAYS * 86_400_000).toISOString();
  const { count } = await db
    .from("payment_disputes")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creatorId)
    .eq("kind", "dispute")
    .neq("source", "subscription")
    .gte("created_at", since);
  if (!shouldPauseCreator(count ?? 0)) return false;
  const { data } = await db
    .from("creators")
    .update({ charges_paused_at: new Date().toISOString(), charges_paused_reason: `${count} disputas en ${REPEAT_WINDOW_DAYS} días` })
    .eq("id", creatorId)
    .is("charges_paused_at", null)
    .select("id")
    .maybeSingle();
  return Boolean(data);
}

/** Registra la disputa (si es nueva) y devuelve la fila y el cobro resuelto. */
async function ensureDispute(dispute: Stripe.Dispute): Promise<{ row: PaymentDisputeRow; r: Resolved; created: boolean } | null> {
  const chargeId = idOf(dispute.charge);
  if (!chargeId) return null;
  const r = await resolveCharge(chargeId);
  if (!r) return null; // cobro de otra app en la misma cuenta
  const existing = await loadRow(dispute.id);
  if (existing) return { row: existing, r, created: false };
  const { error } = await admin()
    .from("payment_disputes")
    .upsert(
      {
        kind: "dispute",
        stripe_object_id: dispute.id,
        stripe_charge_id: chargeId,
        stripe_payment_intent_id: r.paymentIntentId,
        creator_id: r.creatorId,
        source: r.source,
        source_id: r.sourceId,
        amount_cents: dispute.amount,
        currency: dispute.currency,
        reason: dispute.reason,
        status: dispute.status,
        evidence_due_at: dispute.evidence_details?.due_by ? new Date(dispute.evidence_details.due_by * 1000).toISOString() : null,
      },
      { onConflict: "stripe_object_id", ignoreDuplicates: true },
    );
  if (error) throw error;
  const row = await loadRow(dispute.id);
  return row ? { row, r, created: true } : null;
}

export async function handleDisputeCreated(dispute: Stripe.Dispute): Promise<void> {
  const found = await ensureDispute(dispute);
  if (!found) return;
  const { row, r, created } = found;
  const reversed = await reverseForDispute(row, r, dispute);
  const paused = r.creatorId && r.source !== "subscription" ? await pauseIfRepeat(r.creatorId) : false;
  if (created) await notifyCreatorOfDispute(r, dispute, reversed);
  if (paused) await notifyCreator(r.creatorId, { kind: "paused" });
  const studio = await studioName(r.creatorId);
  const due = dispute.evidence_details?.due_by ? new Date(dispute.evidence_details.due_by * 1000) : null;
  await notifyPlatformAdmins({
    subject: `${isInquiry(dispute.status) ? "Consulta" : "Disputa"} de ${money(dispute.amount, dispute.currency)} — ${studio}`,
    title: isInquiry(dispute.status) ? "Nueva consulta de un banco (aún sin contracargo)" : "Nueva disputa (contracargo)",
    lines: [
      `${sourceLabel(r.source)} de ${studio}: ${money(dispute.amount, dispute.currency)}. Motivo: ${dispute.reason}.`,
      due ? `Fecha límite para enviar pruebas en Stripe: ${due.toLocaleDateString("es-US", { dateStyle: "long", timeZone: "UTC" })}.` : "",
      reversed === null
        ? "No se pudo retirar el dinero al fotógrafo: revísalo en Stripe."
        : reversed > 0
          ? `Se le retiraron ${money(reversed, dispute.currency)} al fotógrafo (se le devuelven si se gana la disputa).`
          : "",
      paused ? `Los cobros nuevos de ${studio} quedaron pausados por disputas repetidas. Puedes reanudarlos en Administración.` : "",
    ].filter(Boolean),
    link: { href: stripeLink(dispute.livemode, `disputes/${dispute.id}`), label: "Responder en Stripe" },
  });
}

export async function handleDisputeUpdated(dispute: Stripe.Dispute): Promise<void> {
  const known = await loadRow(dispute.id);
  if (!known) return handleDisputeCreated(dispute); // se perdió el evento de creación
  await admin()
    .from("payment_disputes")
    .update({
      status: dispute.status,
      reason: dispute.reason,
      evidence_due_at: dispute.evidence_details?.due_by ? new Date(dispute.evidence_details.due_by * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", known.id);
  // Una consulta que pasó a contracargo: ahora sí se retira el dinero.
  if (isInquiry(known.status) && !isInquiry(dispute.status) && known.reversed_cents === 0 && !known.closed_at) {
    const found = await ensureDispute(dispute);
    if (found) await notifyCreatorOfDispute(found.r, dispute, await reverseForDispute(found.row, found.r, dispute));
  }
}

export async function handleDisputeClosed(dispute: Stripe.Dispute): Promise<void> {
  let row = await loadRow(dispute.id);
  if (!row) {
    await handleDisputeCreated(dispute);
    row = await loadRow(dispute.id);
    if (!row) return;
  }
  const db = admin();
  await db
    .from("payment_disputes")
    .update({ status: dispute.status, closed_at: row.closed_at ?? new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", row.id);

  // Ganada: se le devuelve al fotógrafo lo que se le retiró.
  let restored = row.restored_cents;
  let restoreFailed = false;
  if (dispute.status === "won" && row.reversed_cents > 0 && row.restored_cents === 0) {
    try {
      const r = await resolveCharge(row.stripe_charge_id);
      const transfer = r ? await photographerTransfer(r) : null;
      const destination = idOf(transfer?.destination as string | { id: string } | null | undefined);
      if (!destination) throw new Error("sin cuenta de destino");
      await stripe().transfers.create(
        { amount: row.reversed_cents, currency: row.currency, destination, metadata: { reason: "dispute_won", dispute: dispute.id } },
        { idempotencyKey: `dispute-restore-${dispute.id}` },
      );
      restored = row.reversed_cents;
      await db.from("payment_disputes").update({ restored_cents: restored }).eq("id", row.id);
    } catch (err) {
      restoreFailed = true;
      console.error("[disputes] no se pudo devolver la transferencia", { dispute: dispute.id, err });
    }
  }
  // Pedido de la tienda entregado mientras la disputa seguía abierta: ahora se le paga.
  if (dispute.status === "won" && row.source === "print_order" && row.source_id) {
    const { data: order } = await db.from("print_orders").select("status").eq("id", row.source_id).maybeSingle();
    if (order?.status === "shipped") await transferEarnings(row.source_id).catch((e) => console.error("[disputes] transferencia del pedido", e));
  }

  if (isInquiry(row.status) && dispute.status === "warning_closed") return; // consulta cerrada sin contracargo
  const studio = await studioName(row.creator_id);
  const won = dispute.status === "won";
  if (!row.closed_at && row.source !== "subscription" && (won || dispute.status === "lost")) {
    const amount = money(row.amount_cents, row.currency);
    await notifyCreator(
      row.creator_id,
      won
        ? { kind: "won", source: row.source, amount, restored: restored > 0 ? money(restored, row.currency) : null }
        : { kind: "lost", source: row.source, amount },
    );
  }
  await notifyPlatformAdmins({
    subject: `Disputa ${won ? "ganada" : dispute.status === "lost" ? "perdida" : "cerrada"}: ${money(row.amount_cents, row.currency)} — ${studio}`,
    title: won ? "Disputa ganada" : dispute.status === "lost" ? "Disputa perdida" : "Disputa cerrada",
    lines: [
      `${sourceLabel(row.source)} de ${studio}: ${money(row.amount_cents, row.currency)}.`,
      won && restored > 0 ? `Se le devolvieron ${money(restored, row.currency)} al fotógrafo.` : "",
      restoreFailed ? "No se pudo devolver el dinero al fotógrafo: hazlo a mano desde Stripe." : "",
      !won && row.reversed_cents > 0 ? `El fotógrafo ya había devuelto ${money(row.reversed_cents, row.currency)}.` : "",
    ].filter(Boolean),
    link: { href: stripeLink(dispute.livemode, `disputes/${dispute.id}`), label: "Ver en Stripe" },
  });
}

export async function handleEarlyFraudWarning(efw: Stripe.Radar.EarlyFraudWarning): Promise<void> {
  const chargeId = idOf(efw.charge);
  if (!chargeId) return;
  const r = await resolveCharge(chargeId);
  if (!r) return;
  const db = admin();
  const prior = await loadRow(efw.id);
  if (prior && prior.status !== "pending") return; // ya se atendió
  const { charge } = r;
  const { error } = await db.from("payment_disputes").upsert(
    {
      kind: "early_fraud_warning",
      stripe_object_id: efw.id,
      stripe_charge_id: charge.id,
      stripe_payment_intent_id: r.paymentIntentId,
      creator_id: r.creatorId,
      source: r.source,
      source_id: r.sourceId,
      amount_cents: charge.amount,
      currency: charge.currency,
      reason: efw.fraud_type,
      status: "pending",
    },
    { onConflict: "stripe_object_id", ignoreDuplicates: true },
  );
  if (error) throw error;

  const action = efwAction({
    actionable: efw.actionable,
    refunded: charge.refunded,
    disputed: charge.disputed,
    source: r.source,
    printStatus: r.printStatus,
  });

  let refunded = 0;
  let reversed = 0;
  let failed = false;
  if (action === "refund") {
    try {
      if (r.source === "print_order" && r.sourceId) {
        await failOrder(r.sourceId, "El banco avisó de un posible fraude con la tarjeta; se reembolsó el pago.", "refunded");
        const { data: order } = await db.from("print_orders").select("status").eq("id", r.sourceId).maybeSingle();
        if (order?.status === "refunded") refunded = charge.amount - charge.amount_refunded;
        else failed = true;
      } else {
        // 1. El fotógrafo devuelve lo que recibió. 2. El cliente recibe el total (evita el contracargo).
        const transfer = await photographerTransfer(r);
        if (transfer) {
          const cents = reversibleCents(transfer, charge.amount);
          if (cents > 0) {
            await stripe().transfers.createReversal(
              transfer.id,
              { amount: cents, metadata: { reason: "early_fraud_warning", efw: efw.id } },
              { idempotencyKey: `efw-reverse-${efw.id}` },
            );
            reversed = cents;
          }
        }
        const refund = await stripe().refunds.create(
          { charge: charge.id, amount: charge.amount - charge.amount_refunded, reason: "fraudulent", metadata: { reason: "early_fraud_warning", efw: efw.id } },
          { idempotencyKey: `efw-refund-${efw.id}` },
        );
        refunded = refund.amount;
        await markRefundedRecords(r, refund);
      }
    } catch (err) {
      failed = true;
      console.error("[disputes] no se pudo reembolsar la alerta de fraude", { efw: efw.id, err });
    }
  }
  await db
    .from("payment_disputes")
    .update({ status: refunded > 0 ? "refunded" : "not_refunded", refunded_cents: refunded, reversed_cents: reversed, updated_at: new Date().toISOString() })
    .eq("stripe_object_id", efw.id);

  const studio = await studioName(r.creatorId);
  const amount = money(charge.amount, charge.currency);
  if (refunded > 0 && r.source !== "subscription") {
    await notifyCreator(r.creatorId, {
      kind: "fraud",
      source: r.source,
      amount,
      reversed: reversed > 0 ? money(reversed, charge.currency) : null,
      bookingCancelled: r.source === "booking",
    });
  }
  await notifyPlatformAdmins({
    subject: `Alerta de fraude: ${amount} — ${studio}${refunded > 0 ? " (reembolsado)" : ""}`,
    title: "Alerta temprana de fraude",
    lines: [
      `El banco avisó que la tarjeta de un cobro de ${studio} podría ser robada (${efw.fraud_type}). ${sourceLabel(r.source)}: ${amount}.`,
      refunded > 0
        ? `Se reembolsaron ${money(refunded, charge.currency)} para evitar un contracargo${reversed > 0 ? ` y se le retiraron ${money(reversed, charge.currency)} al fotógrafo` : ""}.`
        : failed
          ? "No se pudo reembolsar automáticamente: revísalo en Stripe."
          : r.source === "print_order"
            ? "El pedido ya está en el laboratorio o enviado: decide en Stripe si reembolsar."
            : charge.disputed
              ? "El cobro ya tiene una disputa: respóndela en Stripe."
              : "No se reembolsó (Stripe indica que ya no evitaría el contracargo o ya estaba reembolsado).",
      r.source === "booking" && refunded > 0 ? "La reserva quedó cancelada y el horario se liberó." : "",
    ].filter(Boolean),
    link: { href: r.paymentIntentId ? stripeLink(efw.livemode, `payments/${r.paymentIntentId}`) : appUrl("/dashboard/admin"), label: "Ver en Stripe" },
  });
}

/** Refleja en la base el reembolso por fraude de una reserva o sus extras. */
async function markRefundedRecords(r: Resolved, refund: Stripe.Refund): Promise<void> {
  const db = admin();
  const now = new Date().toISOString();
  if (r.source === "booking" && r.sourceId && r.creatorId) {
    const cancelled = await cancelBooking(db, {
      creatorId: r.creatorId,
      bookingId: r.sourceId,
      refund: false,
      feesPaidBy: "client",
      notify: false,
      locale: "es",
    });
    if (!cancelled.ok && cancelled.error !== "already_cancelled") console.error("[disputes] no se pudo cancelar la reserva", cancelled);
    await db.from("bookings").update({ refunded_at: now, refund_amount_cents: refund.amount, stripe_refund_id: refund.id }).eq("id", r.sourceId);
  }
  if (r.source === "booking_upsell" && r.paymentIntentId) {
    await db.from("upsell_orders").update({ status: "cancelled", refunded_at: now }).eq("stripe_payment_intent_id", r.paymentIntentId);
  }
}
