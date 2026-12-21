// npm run test:unit
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applicationFeeFor,
  bookingChargeTarget,
  bookingSessionKind,
  paymentIntentData,
  feeAdjustment,
  refundPlan,
  sessionMetadata,
  type ChargeCreator,
} from "./charge.ts";
import { applyDiscount, invoiceTotalCents, isDiscountUsable, platformFeeCents, quoteBooking, stripeFeeCents } from "./pricing.ts";
import { formatStudioTime, studioDateKey, studioDateTimeToIso } from "./time.ts";

const connected: ChargeCreator = {
  booking_direct_charges: false,
  stripe_connect_account_id: "acct_123",
  connect_payouts_enabled: true,
  booking_platform_fee_percent: 5,
};

test("destino del cobro: Connect, directo o sin Stripe", () => {
  assert.deepEqual(bookingChargeTarget(connected), { mode: "connect", destination: "acct_123", feePercent: 5 });
  assert.deepEqual(bookingChargeTarget({ ...connected, booking_direct_charges: true }), { mode: "direct" });
  assert.equal(bookingChargeTarget({ ...connected, connect_payouts_enabled: false }), null);
  assert.equal(bookingChargeTarget({ ...connected, stripe_connect_account_id: null }), null);
});

test("cargo con destino: transferencia y comisión de la plataforma", () => {
  const target = bookingChargeTarget(connected)!;
  const data = paymentIntentData(target, 15000, { metadata: { kind: "booking" } });
  assert.deepEqual(data.transfer_data, { destination: "acct_123" });
  // 5 % (750) + lo que cobra Stripe: 2.9 % (435) + 30¢.
  assert.equal(data.application_fee_amount, 1215);
  assert.equal(applicationFeeFor(target, 15000), 1215);
});

test("Pro y Agencia (0 %): solo se descuenta la comisión de Stripe", () => {
  const target = bookingChargeTarget({ ...connected, booking_platform_fee_percent: 0 })!;
  const data = paymentIntentData(target, 15000, { metadata: {} });
  assert.equal(data.application_fee_amount, 435 + 30);
  assert.deepEqual(data.transfer_data, { destination: "acct_123" });
});

test("modo directo: sin transferencia ni comisión", () => {
  const data = paymentIntentData({ mode: "direct" }, 15000, { metadata: { kind: "booking" }, description: "x" });
  assert.equal("transfer_data" in data, false);
  assert.equal("application_fee_amount" in data, false);
  assert.equal(data.description, "x");
});

test("la comisión real de Stripe la paga el fotógrafo (tarjetas extranjeras incluidas)", () => {
  assert.deepEqual(feeAdjustment(220, 175), { kind: "reverse_transfer", cents: 45 }); // cobró más
  assert.deepEqual(feeAdjustment(160, 175), { kind: "refund_fee", cents: 15 }); // cobró menos
  assert.equal(feeAdjustment(175, 175), null);
});

test("reembolso sin devolver comisiones: las asume el fotógrafo o el cliente", () => {
  // Anticipo de $50: al fotógrafo le llegaron $47.20 ($2.80 de comisiones).
  assert.deepEqual(refundPlan(5000, 4720, "client"), { refundCents: 4720, reverseCents: 4720, debitCents: 0 });
  assert.deepEqual(refundPlan(5000, 4720, "photographer"), { refundCents: 5000, reverseCents: 4720, debitCents: 280 });
  assert.deepEqual(refundPlan(5000, 9999, "photographer"), { refundCents: 5000, reverseCents: 5000, debitCents: 0 });
});

test("el webhook reconoce solo sus sesiones (ignora Dopa Booking y otras apps)", () => {
  assert.equal(bookingSessionKind(sessionMetadata("booking", { bookingId: "b1" }) as Record<string, string>), "booking");
  assert.equal(bookingSessionKind({ app: "dopa-booking", type: "booking", bookingId: "b1" }), null);
  assert.equal(bookingSessionKind({ kind: "print_order" }), null);
  assert.equal(bookingSessionKind({ app: "hi-dopa-cloud", kind: "otra" }), null);
  assert.equal(bookingSessionKind(null), null);
});

test("metadata omite vacíos y recorta a 500 caracteres", () => {
  const m = sessionMetadata("invoice", { invoiceId: "i1", bookingId: null, long: "x".repeat(600) }) as Record<string, string>;
  assert.equal(m.app, "hi-dopa-cloud");
  assert.equal(m.kind, "invoice");
  assert.equal("bookingId" in m, false);
  assert.equal(m.long.length, 500);
});

test("total de la reserva: personas extra, descuento solo a la sesión, extras", () => {
  const rule = { included_people: 5, extra_person_price_cents: 3000, max_people: 12 };
  const q = quoteBooking({ basePriceCents: 15000, discount: { type: "percent", value: 50, currency: "usd" }, partySize: 7, rule, extrasCents: 4500 });
  assert.equal(q.sessionCents, 7500);
  assert.equal(q.extraPeopleCount, 2);
  assert.equal(q.extraPeopleCents, 6000);
  assert.equal(q.bookingCents, 13500);
  assert.equal(q.totalCents, 18000);
  const free = quoteBooking({ basePriceCents: 15000, discount: { type: "percent", value: 100, currency: "usd" }, partySize: 3, rule });
  assert.equal(free.totalCents, 0);
  assert.equal(applyDiscount(1000, { type: "fixed", value: 5000, currency: "usd" }), 0);
});

test("código de descuento usable: activo, vigente y con usos", () => {
  const base = { is_active: true, expires_at: null, max_uses: null, times_used: 0 };
  assert.equal(isDiscountUsable(base), true);
  assert.equal(isDiscountUsable({ ...base, is_active: false }), false);
  assert.equal(isDiscountUsable({ ...base, expires_at: "2000-01-01T00:00:00Z" }), false);
  assert.equal(isDiscountUsable({ ...base, max_uses: 2, times_used: 2 }), false);
});

test("comisión de plataforma acotada a 0–30 %, más lo que cobra Stripe", () => {
  assert.equal(platformFeeCents(10000, 5), 500 + 290 + 30);
  assert.equal(platformFeeCents(10000, 99), 3000 + 290 + 30);
  assert.equal(platformFeeCents(10000, -1), 290 + 30);
  assert.equal(platformFeeCents(10000, 0), 290 + 30); // solo Stripe
  assert.equal(platformFeeCents(0, 2.1), 0);
  assert.equal(platformFeeCents(20, 2.1), 20); // nunca más que el pago
  assert.equal(invoiceTotalCents([{ description: "a", quantity: 2, unit_cents: 1000 }], 500), 1500);
});

test("hora del estudio: 10:00 en Nueva York se guarda y se muestra como 10:00", () => {
  // Noviembre (EST, UTC−5) y julio (EDT, UTC−4): respeta el cambio de horario.
  assert.equal(studioDateTimeToIso("2026-11-14", "10:00", "America/New_York"), "2026-11-14T15:00:00.000Z");
  assert.equal(studioDateTimeToIso("2026-07-04", "10:00", "America/New_York"), "2026-07-04T14:00:00.000Z");
  assert.equal(studioDateTimeToIso("2026-11-14", "10:00", "America/Los_Angeles"), "2026-11-14T18:00:00.000Z");
  assert.match(formatStudioTime("2026-11-14T15:00:00.000Z", "en", "America/New_York"), /^10:00\sAM$/);
  // La reserva de Adriana: 19:00Z = 2:00 PM en Nueva York, sábado 14.
  assert.match(formatStudioTime("2026-11-14T19:00:00.000Z", "en", "America/New_York"), /^2:00\sPM$/);
  assert.equal(studioDateKey("2026-11-15T03:30:00.000Z", "America/New_York"), "2026-11-14");
  assert.equal(studioDateKey("2026-11-15T03:30:00.000Z", "Inválida/Zona"), "2026-11-14");
});

// ---------------------------------------------------------------------------
// Sesiones de Stripe Checkout
// ---------------------------------------------------------------------------
import { bookingSessionParams, invoiceSessionParams, upsellSessionParams } from "./session-params.ts";
import type { BookingProductRow } from "../../types/database.ts";

const page = { headline_en: "Christmas Minis", headline_es: "Minis de Navidad", included_people: 5, extra_person_price_cents: 3000 };
const product = {
  id: "p1", creator_id: "c1", name: "Photo book", name_es: "Álbum", description: null, description_es: null,
  price_cents: 4500, currency: "usd", images: [], is_active: true, created_at: "", updated_at: "",
} satisfies BookingProductRow;

test("sesión de reserva con Connect: líneas, destino, comisión y metadata", () => {
  const target = bookingChargeTarget(connected)!;
  const rule = { included_people: 5, extra_person_price_cents: 3000, max_people: 12 };
  const quote = quoteBooking({ basePriceCents: 15000, discount: null, partySize: 7, rule, extrasCents: 4500 });
  const p = bookingSessionParams({
    target, bookingId: "b1", creatorId: "c1", locale: "es", customerEmail: "ana@x.com", page,
    whenWhere: "Jardín — sábado", currency: "usd", quote,
    extras: [{ product, quantity: 1, amountCents: 4500 }], orderIds: ["o1", "o2"],
    successUrl: "https://app/reserva/b1", cancelUrl: "https://app/estudio/xmas", now: 1_000_000_000_000,
  });
  assert.equal(p.mode, "payment");
  assert.equal(p.line_items?.length, 3);
  assert.equal(p.line_items?.[0].price_data?.product_data?.name, "Minis de Navidad");
  assert.equal(p.line_items?.[1].quantity, 2);
  assert.equal(p.line_items?.[2].price_data?.product_data?.name, "Álbum");
  assert.deepEqual(p.payment_intent_data?.transfer_data, { destination: "acct_123" });
  assert.equal(p.payment_intent_data?.application_fee_amount, platformFeeCents(quote.totalCents, 5));
  assert.equal(p.metadata?.app, "hi-dopa-cloud");
  assert.equal(p.metadata?.kind, "booking");
  assert.equal(p.metadata?.bookingId, "b1");
  assert.equal(p.metadata?.upsellOrderIds, "o1,o2");
  assert.equal(p.success_url, "https://app/reserva/b1?session_id={CHECKOUT_SESSION_ID}");
  assert.equal(p.expires_at, 1_000_000_000 + 30 * 60);
  assert.equal(p.payment_method_options?.card?.request_three_d_secure, "any");
});

test("sesión con la sesión 100 % gratis solo cobra personas extra", () => {
  const rule = { included_people: 5, extra_person_price_cents: 3000, max_people: 12 };
  const quote = quoteBooking({ basePriceCents: 15000, discount: { type: "percent", value: 100, currency: "usd" }, partySize: 6, rule });
  const p = bookingSessionParams({
    target: { mode: "direct" }, bookingId: "b1", creatorId: "c1", locale: "en", customerEmail: "a@x.com", page,
    whenWhere: "x", currency: "usd", quote, extras: [], orderIds: [], successUrl: "s", cancelUrl: "c",
  });
  assert.equal(p.line_items?.length, 1);
  assert.equal(p.line_items?.[0].price_data?.unit_amount, 3000);
  assert.equal("transfer_data" in (p.payment_intent_data ?? {}), false);
  assert.equal("upsellOrderIds" in (p.metadata ?? {}), false);
});

test("sesión de extras y de factura llevan su tipo y destino", () => {
  const target = bookingChargeTarget(connected)!;
  const u = upsellSessionParams({
    target, bookingId: "b1", creatorId: "c1", locale: "en", currency: "usd",
    extras: [{ product, quantity: 2, amountCents: 9000 }], orderIds: ["o1"], successUrl: "s", cancelUrl: "c",
  });
  assert.equal(u.metadata?.kind, "booking_upsell");
  assert.equal(u.payment_intent_data?.application_fee_amount, 450 + 261 + 30);
  const inv = invoiceSessionParams({
    target: { mode: "direct" },
    invoice: {
      id: "i1", creator_id: "c1", number: 42, title: "Boda", currency: "usd", locale: "es", client_email: "a@x.com", booking_id: null,
      items: [{ description: "Cobertura", quantity: 1, unit_cents: 100000 }, { description: "Álbum", quantity: 2, unit_cents: 5000 }],
      discount_cents: 10000, total_cents: 100000,
    },
    payUrl: "https://app/factura/t",
  });
  assert.equal(inv.metadata?.kind, "invoice");
  assert.equal(inv.metadata?.invoiceId, "i1");
  assert.equal(inv.line_items?.length, 1, "con descuento se cobra una línea por el total");
  assert.equal(inv.line_items?.[0].price_data?.unit_amount, 100000);
  assert.match(String(inv.line_items?.[0].price_data?.product_data?.name), /^Factura #0042 — Boda/);
  assert.equal(inv.success_url, "https://app/factura/t?paid=1");
  assert.equal(u.payment_method_options?.card?.request_three_d_secure, "any");
  assert.equal(inv.payment_method_options?.card?.request_three_d_secure, "any");
});

// ---------------------------------------------------------------------------
// Horarios en lote
// ---------------------------------------------------------------------------
import { generateSlots, weekdayOf } from "./slots.ts";

test("horarios en lote: sábados de 10 a 13 cada hora, en la hora del estudio", () => {
  const slots = generateSlots({
    startDate: "2026-11-01", endDate: "2026-11-30", weekdays: [6],
    dayStart: "10:00", dayEnd: "13:00", durationMinutes: 60, timeZone: "America/New_York",
  });
  assert.equal(slots.length, 4 * 3, "4 sábados × 3 horarios");
  assert.equal(slots[0].start_time, "2026-11-07T15:00:00.000Z");
  assert.equal(slots[0].end_time, "2026-11-07T16:00:00.000Z");
  assert.equal(weekdayOf("2026-11-14"), 6);
});

test("horarios en lote: cruza el cambio de horario sin correrse", () => {
  // 1 de noviembre de 2026 termina el horario de verano en EE. UU.
  const slots = generateSlots({
    startDate: "2026-10-31", endDate: "2026-11-01", weekdays: [0, 6],
    dayStart: "10:00", dayEnd: "11:00", durationMinutes: 60, timeZone: "America/New_York",
  });
  assert.deepEqual(slots.map((s) => s.start_time), ["2026-10-31T14:00:00.000Z", "2026-11-01T15:00:00.000Z"]);
});

test("horarios en lote: no crea uno que no cabe y rechaza rangos inválidos", () => {
  const base = { startDate: "2026-11-07", endDate: "2026-11-07", weekdays: [6], timeZone: "America/New_York" };
  assert.equal(generateSlots({ ...base, dayStart: "10:00", dayEnd: "11:30", durationMinutes: 60 }).length, 1);
  assert.equal(generateSlots({ ...base, dayStart: "12:00", dayEnd: "10:00", durationMinutes: 60 }).length, 0);
  assert.equal(generateSlots({ ...base, dayStart: "10:00", dayEnd: "12:00", durationMinutes: 0 }).length, 0);
});

// ---------------------------------------------------------------------------
// Carritos abandonados
// ---------------------------------------------------------------------------
import { abandonedCarts } from "./abandoned.ts";

test("carritos abandonados: ventana de 45 min a 48 h, vencidos, uno por estudio y correo", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  const ago = (min: number) => new Date(now - min * 60_000).toISOString();
  const hold = (id: string, creator: string, email: string | null, createdMin: number, extra: Partial<{ expires: string; sent: string }> = {}) => ({
    id,
    creator_id: creator,
    client_email: email,
    created_at: ago(createdMin),
    expires_at: extra.expires ?? ago(createdMin - 15),
    abandoned_email_sent_at: extra.sent ?? null,
  });
  const carts = abandonedCarts(
    [
      hold("a1", "A", "Ana@x.com", 120),
      hold("a2", "A", "ana@x.com", 60),
      hold("b1", "B", "ana@x.com", 90),
      hold("young", "A", "z@x.com", 30),
      hold("old", "A", "o@x.com", 49 * 60),
      hold("live", "A", "l@x.com", 60, { expires: new Date(now + 60_000).toISOString() }),
      hold("done", "A", "d@x.com", 60, { sent: ago(10) }),
      hold("noemail", "A", null, 60),
    ],
    now,
  );
  assert.equal(carts.length, 2, "Ana en el estudio A (2 holds) y en el B");
  const a = carts.find((c) => c.creatorId === "A")!;
  assert.equal(a.email, "ana@x.com");
  assert.equal(a.latest.id, "a2");
  assert.equal(a.earliest.id, "a1");
  assert.equal(a.holds.length, 2);
});

test("Starter: 2.1 % + Stripe en cada pago (anticipo y saldo por separado)", () => {
  // Anticipo de $50: 2.1 % = $1.05; Stripe 2.9 % + 30¢ = $1.75.
  assert.equal(platformFeeCents(5000, 2.1), 105 + 175);
  // Saldo de $250: 2.1 % = $5.25; Stripe = $7.55.
  assert.equal(platformFeeCents(25000, 2.1), 525 + 755);
  assert.equal(stripeFeeCents(5000), 175);
  assert.equal(stripeFeeCents(0), 0);
});
