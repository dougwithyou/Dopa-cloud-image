import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANS, PROMO_MONTHS, TRIAL_AI_CREDITS, aiCreditWindow, annualPriceCents, canAddLanding, formatAnnualMonthly, formatAnnualPrice, formatPrice, formatPromoPrice, isBillingInterval, planFromLookupKey, promoCouponParams } from "./plans.ts";

test("precios normales y de promoción", () => {
  assert.deepEqual(
    Object.values(PLANS).map((p) => [p.name, formatPromoPrice(p), formatPrice(p)]),
    [
      ["Starter", "$4.99", "$7.99"],
      ["Pro", "$17.99", "$24.99"],
      ["Agency", "$49.99", "$59.99"],
    ],
  );
});

test("el cupón descuenta la diferencia durante 3 meses, solo en su producto", () => {
  for (const plan of Object.values(PLANS)) {
    const c = promoCouponParams(plan);
    assert.equal(plan.priceCents - c.amount_off, plan.promoPriceCents);
    assert.equal(c.duration, "repeating");
    assert.equal(c.duration_in_months, PROMO_MONTHS);
    assert.deepEqual(c.applies_to.products, [plan.stripeProductId]);
    assert.equal(c.id, plan.promoCouponId);
  }
  assert.deepEqual(
    Object.values(PLANS).map((p) => promoCouponParams(p).amount_off),
    [300, 700, 1000],
  );
});

test("las suscripciones con el precio viejo siguen reconociendo su plan", () => {
  assert.equal(planFromLookupKey("hidopa_entry_monthly_v1"), "entry");
  assert.equal(planFromLookupKey("hidopa_entry_monthly_v2"), "entry");
  assert.equal(planFromLookupKey("hidopa_high_monthly_v1"), "high");
  assert.equal(planFromLookupKey("hidopa_medium_yearly_v1"), "medium");
  assert.equal(planFromLookupKey("otro"), null);
  assert.equal(planFromLookupKey(null), null);
});

test("Starter: 1 página de reserva, 2.1 % de comisión y sin cobros manuales", () => {
  const starter = PLANS.entry;
  assert.equal(canAddLanding(starter, 0), true);
  assert.equal(canAddLanding(starter, 1), false);
  assert.equal(starter.bookingFeePercent, 2.1);
  assert.equal(starter.manualPayments, false);
  assert.equal(starter.clientLimit, null);
});

test("Pro y Agencia: todo ilimitado y sin comisión por reserva", () => {
  for (const plan of [PLANS.medium, PLANS.high]) {
    assert.equal(canAddLanding(plan, 500), true);
    assert.equal(plan.bookingFeePercent, 0);
    assert.equal(plan.manualPayments, true);
    assert.equal(plan.clientLimit, null);
  }
  assert.ok(PLANS.high.storageBytes > PLANS.medium.storageBytes);
});

test("créditos de IA por plan, en la prueba y sin suscripción", () => {
  assert.deepEqual(Object.values(PLANS).map((p) => p.aiCreditsMonthly), [10, 50, 200]);
  const now = new Date("2026-12-15T10:00:00Z");
  const base = { created_at: "2026-12-01T08:00:00Z", trial_ends_at: "2026-12-31T08:00:00Z" };
  assert.deepEqual(aiCreditWindow({ ...base, plan: "high", subscription_status: "trialing" }, now), {
    limit: TRIAL_AI_CREDITS,
    since: "2026-12-01T08:00:00Z",
    resetsAt: "2026-12-31T08:00:00Z",
  });
  assert.deepEqual(aiCreditWindow({ ...base, plan: "medium", subscription_status: "active" }, now), {
    limit: 50,
    since: "2026-12-01T00:00:00.000Z",
    resetsAt: "2027-01-01T00:00:00.000Z",
  });
  assert.equal(aiCreditWindow({ ...base, plan: "entry", subscription_status: "past_due" }, now).limit, 10);
  assert.equal(aiCreditWindow({ ...base, plan: "high", subscription_status: "canceled" }, now).limit, 0);
  assert.equal(aiCreditWindow({ ...base, plan: "high", subscription_status: "incomplete" }, now).limit, 0);
});

test("plan anual: 10 meses del precio mensual (2 meses gratis)", () => {
  assert.equal(annualPriceCents(PLANS.entry), 7990);
  assert.equal(formatAnnualPrice(PLANS.medium), "$249.90");
  assert.equal(formatAnnualMonthly(PLANS.entry), "$6.65");
  assert.equal(isBillingInterval("year"), true);
  assert.equal(isBillingInterval("week"), false);
  assert.equal(PLANS.high.storageBytes, 2 * 1024 ** 4);
});
