// Reglas para editar y borrar una reserva desde el panel (funciones puras).

type BookingPaymentFields = {
  status: "pending" | "confirmed" | "cancelled";
  payment_method: "stripe" | "cash" | "other";
  paid_at: string | null;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
};

/**
 * Reserva cobrada (o en cobro) con tarjeta: el monto y el pago no se tocan a
 * mano, porque el reembolso y el webhook dependen de ellos.
 */
export function bookingStripeLocked(b: BookingPaymentFields): boolean {
  return b.payment_method === "stripe" && Boolean(b.paid_at || b.stripe_checkout_session_id || b.stripe_payment_intent_id);
}

/**
 * Se puede borrar si está cancelada, o si no tiene ni tuvo cobro con tarjeta
 * (ni de la reserva ni de sus extras): así no se pierde un pago por reembolsar
 * ni un pago que todavía está en curso.
 */
export function canDeleteBooking(b: BookingPaymentFields, orderStatuses: readonly string[]): boolean {
  if (b.status === "cancelled") return true;
  if (bookingStripeLocked(b)) return false;
  return !orderStatuses.some((s) => s === "paid" || s === "pending");
}

/** Estado y fecha de pago al guardar a mano: marcar pagada confirma la reserva. */
export function manualPaymentUpdate(
  current: { paid_at: string | null },
  input: { status: "pending" | "confirmed"; paid: boolean },
  now: Date = new Date(),
): { status: "pending" | "confirmed"; paid_at: string | null } {
  if (!input.paid) return { status: input.status, paid_at: null };
  return { status: "confirmed", paid_at: current.paid_at ?? now.toISOString() };
}
