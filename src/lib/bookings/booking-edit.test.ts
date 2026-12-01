import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { bookingStripeLocked, canDeleteBooking, manualPaymentUpdate } from "./booking-edit.ts";
import { RESERVED_STUDIO_SLUGS } from "./reserved.ts";

const base = { status: "confirmed", payment_method: "cash", paid_at: null, stripe_checkout_session_id: null, stripe_payment_intent_id: null } as const;

test("una reserva en efectivo se edita y se borra", () => {
  assert.equal(bookingStripeLocked(base), false);
  assert.equal(canDeleteBooking(base, []), true);
});

test("una reserva con tarjeta (pagada o con pago en curso) no se edita ni se borra", () => {
  const paid = { ...base, payment_method: "stripe", paid_at: "2026-12-01T00:00:00Z", stripe_payment_intent_id: "pi_1" } as const;
  const inCheckout = { ...base, status: "pending", payment_method: "stripe", stripe_checkout_session_id: "cs_1" } as const;
  assert.equal(bookingStripeLocked(paid), true);
  assert.equal(canDeleteBooking(paid, []), false);
  assert.equal(canDeleteBooking(inCheckout, []), false);
  // Cancelada (con o sin reembolso) ya se puede borrar.
  assert.equal(canDeleteBooking({ ...paid, status: "cancelled" }, ["paid"]), true);
});

test("extras pagados o en pago bloquean el borrado", () => {
  assert.equal(canDeleteBooking(base, ["paid"]), false);
  assert.equal(canDeleteBooking(base, ["pending"]), false);
  assert.equal(canDeleteBooking(base, ["cancelled"]), true);
});

test("marcar pagada confirma y conserva la fecha de pago anterior", () => {
  const now = new Date("2026-12-02T10:00:00Z");
  assert.deepEqual(manualPaymentUpdate({ paid_at: null }, { status: "pending", paid: true }, now), { status: "confirmed", paid_at: now.toISOString() });
  assert.deepEqual(manualPaymentUpdate({ paid_at: "2026-11-30T00:00:00.000Z" }, { status: "confirmed", paid: true }, now), { status: "confirmed", paid_at: "2026-11-30T00:00:00.000Z" });
  assert.deepEqual(manualPaymentUpdate({ paid_at: "2026-11-30T00:00:00.000Z" }, { status: "pending", paid: false }, now), { status: "pending", paid_at: null });
});

test("toda carpeta pública de src/app está reservada como dirección de estudio", () => {
  const dirs = readdirSync(new URL("../../app", import.meta.url), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("[") && !d.name.startsWith("_"))
    .flatMap((d) =>
      d.name.startsWith("(")
        ? readdirSync(new URL(`../../app/${d.name}`, import.meta.url), { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name)
        : [d.name],
    );
  const missing = dirs.filter((name) => !RESERVED_STUDIO_SLUGS.has(name));
  assert.deepEqual(missing, []);
});
