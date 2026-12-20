import "server-only";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { feeAdjustment, refundPlan, type RefundFeesPaidBy } from "@/lib/bookings/charge";
import { stripeFeeCents } from "@/lib/bookings/pricing";

// Comisiones de Stripe en los cobros con destino (Stripe Connect). Stripe le
// cobra su procesamiento a la plataforma; todo lo que cobre (tarjetas locales o
// extranjeras) lo paga el fotógrafo, y Hi Dopa Cloud solo se queda con su porcentaje.

const id = (v: string | { id: string } | null | undefined) => (v ? (typeof v === "string" ? v : v.id) : null);

/** Comisión real de Stripe de un cobro (procesamiento + impuestos sobre la comisión). */
function actualStripeFee(bt: Stripe.BalanceTransaction): number {
  return bt.fee_details.filter((f) => f.type === "stripe_fee" || f.type === "tax").reduce((sum, f) => sum + f.amount, 0);
}

async function connectedCharge(paymentIntentId: string): Promise<Stripe.Charge | null> {
  const pi = await stripe().paymentIntents.retrieve(paymentIntentId, {
    expand: ["latest_charge.balance_transaction", "latest_charge.transfer"],
  });
  const charge = pi.latest_charge;
  if (!charge || typeof charge === "string" || !charge.transfer) return null; // modo directo
  return charge;
}

/**
 * Después de un pago: cuadra la comisión de Stripe estimada con la real. Si
 * Stripe cobró más, se le retira la diferencia al fotógrafo; si cobró menos,
 * se le devuelve. Idempotente por cobro.
 */
export async function settleStripeFee(paymentIntentId: string): Promise<void> {
  const charge = await connectedCharge(paymentIntentId);
  if (!charge) return;
  const bt = charge.balance_transaction;
  if (!bt || typeof bt === "string") {
    console.warn("[bookings/fees] cobro sin balance_transaction todavía", { charge: charge.id });
    return;
  }
  // La estimación está en la moneda del cobro; solo se compara en la misma moneda.
  if (bt.currency !== charge.currency) {
    console.warn("[bookings/fees] moneda distinta, sin ajuste", { charge: charge.id, charge_currency: charge.currency, bt: bt.currency });
    return;
  }
  const adjust = feeAdjustment(actualStripeFee(bt), stripeFeeCents(charge.amount));
  if (!adjust) return;
  const metadata = { reason: "stripe_fee_adjustment", charge: charge.id };
  if (adjust.kind === "reverse_transfer") {
    const transfer = id(charge.transfer);
    if (!transfer) return;
    await stripe().transfers.createReversal(transfer, { amount: adjust.cents, metadata }, { idempotencyKey: `fee-adjust-${charge.id}` });
  } else {
    const fee = id(charge.application_fee);
    if (!fee) return;
    await stripe().applicationFees.createRefund(fee, { amount: adjust.cents, metadata }, { idempotencyKey: `fee-adjust-${charge.id}` });
  }
}

let platformAccount: Promise<string> | null = null;
function platformAccountId(): Promise<string> {
  platformAccount ??= stripe()
    .accounts.retrieveCurrent()
    .then((a) => a.id)
    .catch((err) => {
      platformAccount = null;
      throw err;
    });
  return platformAccount;
}

/**
 * Reembolsa un cobro con destino sin devolver comisiones (ni la de Stripe ni
 * la de Hi Dopa Cloud). El fotógrafo elige quién las asume (ver refundPlan).
 * Devuelve lo que recibió el cliente.
 */
export async function refundConnectedPayment(
  paymentIntentId: string,
  feesPaidBy: RefundFeesPaidBy,
  metadata: Stripe.MetadataParam,
): Promise<{ refundedCents: number; refundId: string | null; debitFailed: boolean }> {
  const charge = await connectedCharge(paymentIntentId);
  if (!charge || typeof charge.transfer === "string" || !charge.transfer) throw new Error("not_a_connected_charge");
  if (charge.refunded) return { refundedCents: 0, refundId: null, debitFailed: false };
  const transfer = charge.transfer;
  const plan = refundPlan(charge.amount, transfer.amount - transfer.amount_reversed, feesPaidBy);
  const key = `booking-refund-${paymentIntentId}`;

  // 1. El fotógrafo devuelve lo que recibió.
  if (plan.reverseCents > 0) {
    await stripe().transfers.createReversal(transfer.id, { amount: plan.reverseCents, metadata }, { idempotencyKey: `${key}-reverse` });
  }
  // 2. Si él asume las comisiones, se le descuentan además de su saldo.
  let debitFailed = false;
  if (plan.debitCents > 0) {
    try {
      await stripe().transfers.create(
        { amount: plan.debitCents, currency: charge.currency, destination: await platformAccountId(), metadata: { ...metadata, reason: "refund_fees" } },
        { stripeAccount: transfer.destination as string, idempotencyKey: `${key}-debit` },
      );
    } catch (err) {
      debitFailed = true;
      console.error("[bookings/fees] no se pudo descontar las comisiones al fotógrafo", { paymentIntentId, err });
    }
  }
  // 3. El cliente recibe su dinero.
  const refund = await stripe().refunds.create(
    { payment_intent: paymentIntentId, amount: plan.refundCents, reason: "requested_by_customer", metadata },
    { idempotencyKey: `${key}-${feesPaidBy}` },
  );
  return { refundedCents: refund.amount, refundId: refund.id, debitFailed };
}
