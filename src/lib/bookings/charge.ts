// Dónde se cobra una reserva, un extra o una factura. Funciones puras (se
// prueban con node --test); las llamadas a Stripe viven en ./stripe.ts.
//
// Todas las sesiones de Checkout se crean en la cuenta de Stripe de la
// plataforma:
//   * connect: cargo con destino a la cuenta Express del fotógrafo
//     (transfer_data.destination) y comisión opcional de la plataforma
//     (application_fee_amount). El dinero llega al fotógrafo al instante y los
//     eventos llegan al webhook de la plataforma.
//   * direct: el estudio dueño de la plataforma (Dopa) cobra con la propia
//     cuenta de la plataforma, sin transferencia. Solo el servidor activa
//     creators.booking_direct_charges.
import type Stripe from "stripe";
import type { CreatorRow } from "../../types/database.ts";
import { platformFeeCents } from "./pricing.ts";

/** Marca de las sesiones de este sistema: el webhook ignora las de otras apps
 * que comparten la cuenta de Stripe (Dopa Booking, otros proyectos). */
export const APP_METADATA_KEY = "app";
export const APP_METADATA_VALUE = "hi-dopa-cloud";

export type BookingSessionKind = "booking" | "booking_upsell" | "invoice";

export type ChargeTarget =
  | { mode: "direct" }
  | { mode: "connect"; destination: string; feePercent: number };

export type ChargeCreator = Pick<
  CreatorRow,
  "booking_direct_charges" | "stripe_connect_account_id" | "connect_payouts_enabled" | "booking_platform_fee_percent"
>;

/** null = el fotógrafo todavía no puede cobrar (Stripe sin conectar). */
export function bookingChargeTarget(creator: ChargeCreator): ChargeTarget | null {
  if (creator.booking_direct_charges) return { mode: "direct" };
  if (creator.stripe_connect_account_id && creator.connect_payouts_enabled) {
    return {
      mode: "connect",
      destination: creator.stripe_connect_account_id,
      feePercent: Number(creator.booking_platform_fee_percent) || 0,
    };
  }
  return null;
}

/** payment_intent_data para la sesión de Checkout según el destino. */
export function paymentIntentData(
  target: ChargeTarget,
  totalCents: number,
  extra: { description?: string; metadata: Stripe.MetadataParam },
): Stripe.Checkout.SessionCreateParams.PaymentIntentData {
  const base: Stripe.Checkout.SessionCreateParams.PaymentIntentData = {
    metadata: extra.metadata,
    ...(extra.description ? { description: extra.description.slice(0, 1000) } : {}),
  };
  if (target.mode === "direct") return base;
  const fee = platformFeeCents(totalCents, target.feePercent);
  return {
    ...base,
    transfer_data: { destination: target.destination },
    ...(fee > 0 ? { application_fee_amount: fee } : {}),
  };
}

/** Comisión que cobra la plataforma sobre el total (0 en modo directo). */
export function applicationFeeFor(target: ChargeTarget, totalCents: number): number {
  return target.mode === "connect" ? platformFeeCents(totalCents, target.feePercent) : 0;
}

/** Cuenta que recibe el dinero (se guarda en la reserva/factura). */
export function chargeAccountId(target: ChargeTarget): string | null {
  return target.mode === "connect" ? target.destination : null;
}

/**
 * Ajuste después del pago: la comisión de Stripe se estimó al crear el cobro
 * (2.9 % + 30¢) y la real puede ser otra (p. ej. tarjeta extranjera). La
 * diferencia también la paga el fotógrafo:
 *   - Stripe cobró más → se le retira la diferencia de la transferencia.
 *   - Stripe cobró menos → se le devuelve esa parte de la comisión.
 */
export type FeeAdjustment = { kind: "reverse_transfer" | "refund_fee"; cents: number } | null;

export function feeAdjustment(actualStripeCents: number, estimatedStripeCents: number): FeeAdjustment {
  const diff = Math.round(actualStripeCents) - Math.round(estimatedStripeCents);
  if (diff > 0) return { kind: "reverse_transfer", cents: diff };
  if (diff < 0) return { kind: "refund_fee", cents: -diff };
  return null;
}

/** Quién asume las comisiones (de Stripe y de Hi Dopa Cloud) al reembolsar. Nunca se devuelven. */
export type RefundFeesPaidBy = "photographer" | "client";

/**
 * Cómo se reparte el reembolso de un cobro con destino. `netTransferredCents`
 * es lo que le llegó al fotógrafo (transferencia menos lo ya revertido); la
 * diferencia con el total son las comisiones que pagó.
 *   - client: el cliente recibe el total menos las comisiones; el fotógrafo
 *     devuelve exactamente lo que recibió.
 *   - photographer: el cliente recibe el total; el fotógrafo devuelve lo que
 *     recibió y además se le descuentan las comisiones de su saldo.
 */
export function refundPlan(
  totalCents: number,
  netTransferredCents: number,
  feesPaidBy: RefundFeesPaidBy,
): { refundCents: number; reverseCents: number; debitCents: number } {
  const net = Math.max(0, Math.min(totalCents, netTransferredCents));
  const fees = totalCents - net;
  return feesPaidBy === "client"
    ? { refundCents: net, reverseCents: net, debitCents: 0 }
    : { refundCents: totalCents, reverseCents: net, debitCents: fees };
}

/** Metadata común de las sesiones de reservas. */
export function sessionMetadata(
  kind: BookingSessionKind,
  values: Record<string, string | undefined | null>,
): Stripe.MetadataParam {
  const metadata: Stripe.MetadataParam = { [APP_METADATA_KEY]: APP_METADATA_VALUE, kind };
  for (const [key, value] of Object.entries(values)) {
    if (value) metadata[key] = value.slice(0, 500);
  }
  return metadata;
}

/** ¿La sesión la creó el módulo de reservas de esta app? */
export function bookingSessionKind(metadata: Stripe.Metadata | null | undefined): BookingSessionKind | null {
  if (metadata?.[APP_METADATA_KEY] !== APP_METADATA_VALUE) return null;
  const kind = metadata.kind;
  return kind === "booking" || kind === "booking_upsell" || kind === "invoice" ? kind : null;
}
