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
 * Parámetros del reembolso. Con cargo con destino hay que revertir la
 * transferencia (y devolver la comisión) para que el dinero salga de la cuenta
 * del fotógrafo y no de la plataforma.
 */
export function refundParams(
  paymentIntent: string,
  connected: boolean,
  metadata: Stripe.MetadataParam,
): Stripe.RefundCreateParams {
  return {
    payment_intent: paymentIntent,
    reason: "requested_by_customer",
    metadata,
    ...(connected ? { reverse_transfer: true, refund_application_fee: true } : {}),
  };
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
