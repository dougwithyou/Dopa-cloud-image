import { test } from "node:test";
import assert from "node:assert/strict";
import { LEGAL_EMAIL, legalFacts } from "./legal.ts";
import { PLANS, TRIAL_DAYS } from "./plans.ts";
import { RESERVED_STUDIO_SLUGS } from "./bookings/reserved.ts";

test("los textos legales toman precios y comisiones de los planes", () => {
  const f = legalFacts({ app: "Hi Dopa Cloud", site: "hidopacloud.com", graceDays: 14, updated: "3 de diciembre de 2026", jurisdiction: null });
  assert.equal(f.email, LEGAL_EMAIL);
  assert.equal(f.trialDays, TRIAL_DAYS);
  assert.equal(f.starterBookingFee, PLANS.entry.bookingFeePercent);
  assert.deepEqual(f.storeFees, { starter: PLANS.entry.storeFeePercent, pro: PLANS.medium.storeFeePercent, agency: PLANS.high.storeFeePercent });
  assert.equal(f.ai.agency, PLANS.high.aiCreditsMonthly);
  assert.equal(f.graceDays, 14);
  assert.deepEqual(f.free, { storageGb: 5, bookingFee: 5, storeFee: 15, graceDays: 30 });
});

test("un estudio no puede usar las direcciones de las páginas legales", () => {
  for (const slug of ["terminos", "privacidad", "terms", "privacy", "legal"]) assert.ok(RESERVED_STUDIO_SLUGS.has(slug), slug);
});
