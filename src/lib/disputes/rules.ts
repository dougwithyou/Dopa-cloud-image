// Reglas de disputas y alertas tempranas de fraude. Funciones puras (se
// prueban con node --test); las llamadas a Stripe viven en ./server.ts.
import { APP_METADATA_KEY, APP_METADATA_VALUE } from "../bookings/charge.ts";
import type { PaymentDisputeSource, PrintOrderStatus } from "../../types/database.ts";

/** Disputas que pausan los cobros de un fotógrafo dentro de la ventana. */
export const REPEAT_DISPUTES = 2;
export const REPEAT_WINDOW_DAYS = 180;

export type ChargeSource = { source: Exclude<PaymentDisputeSource, "subscription">; id: string | null };

/** Origen de un cobro según la metadata de su PaymentIntent (null = de otra app o suscripción). */
export function chargeSourceFromMetadata(metadata: Record<string, string> | null | undefined): ChargeSource | null {
  if (!metadata) return null;
  if (metadata.kind === "print_order") return { source: "print_order", id: metadata.order_id || null };
  if (metadata[APP_METADATA_KEY] !== APP_METADATA_VALUE) return null;
  if (metadata.kind === "booking" || metadata.kind === "booking_upsell") return { source: metadata.kind, id: metadata.bookingId || null };
  if (metadata.kind === "invoice") return { source: "invoice", id: metadata.invoiceId || null };
  return null;
}

/** Lo que se le puede retirar al fotógrafo: nunca más de lo que recibió ni más de lo disputado. */
export function reversibleCents(transfer: { amount: number; amount_reversed: number }, disputedCents: number): number {
  return Math.max(0, Math.min(disputedCents, transfer.amount - transfer.amount_reversed));
}

export function shouldPauseCreator(disputesInWindow: number): boolean {
  return disputesInWindow >= REPEAT_DISPUTES;
}

/** Pedidos de la tienda que todavía no se mandaron al laboratorio. */
const PRINT_NOT_AT_LAB: PrintOrderStatus[] = ["pending_payment", "paid", "review"];

/**
 * Alerta temprana de fraude: se reembolsa solo si Stripe dice que aún sirve
 * (actionable), el cobro no tiene disputa ni reembolso, y no hay nada ya
 * producido (un pedido de impresiones en el laboratorio lo decide un
 * administrador). Las suscripciones solo se avisan.
 */
export function efwAction(input: {
  actionable: boolean;
  refunded: boolean;
  disputed: boolean;
  source: PaymentDisputeSource;
  printStatus?: PrintOrderStatus | null;
}): "refund" | "notify" {
  if (!input.actionable || input.refunded || input.disputed) return "notify";
  if (input.source === "subscription") return "notify";
  if (input.source === "print_order") return input.printStatus && PRINT_NOT_AT_LAB.includes(input.printStatus) ? "refund" : "notify";
  return "refund";
}

const SOURCE_LABEL: Record<PaymentDisputeSource, string> = {
  booking: "Reserva",
  booking_upsell: "Extras de una reserva",
  invoice: "Factura",
  print_order: "Pedido de la tienda",
  subscription: "Suscripción a Hi Dopa Cloud",
};

export function sourceLabel(source: PaymentDisputeSource): string {
  return SOURCE_LABEL[source];
}
