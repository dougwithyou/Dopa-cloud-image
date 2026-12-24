import { test } from "node:test";
import assert from "node:assert/strict";
import {
  codeFromInstagram,
  commissionFor,
  compCouponParams,
  founderCouponParams,
  normalizeCode,
  randomCode,
  suggestReferralCode,
  trialDaysFor,
  waitlistPositions,
} from "./program.ts";
import { PLANS } from "../plans.ts";

test("Prueba gratis: fundador 60, referido 30 como todos, normal la base", () => {
  assert.equal(trialDaysFor({ founder: true, referred: true }, 30), 60);
  assert.equal(trialDaysFor({ founder: false, referred: true }, 30), 30);
  assert.equal(trialDaysFor({ founder: false, referred: false }, 30), 30);
});

test("Cupón de fundador: precio de promoción para siempre", () => {
  const c = founderCouponParams(PLANS.medium);
  assert.equal(c.id, "hidopa_founder_medium_v1");
  assert.equal(c.amount_off, 2499 - 1799);
  assert.equal(c.duration, "forever");
  assert.deepEqual(c.applies_to.products, ["hidopa_cloud_medium"]);
});

test("Cupón de embajador: Starter y Pro; educador: todos", () => {
  assert.deepEqual(compCouponParams("ambassador").applies_to.products, ["hidopa_cloud_entry", "hidopa_cloud_medium"]);
  assert.deepEqual(compCouponParams("educator").applies_to.products, [
    "hidopa_cloud_entry",
    "hidopa_cloud_medium",
    "hidopa_cloud_high",
  ]);
  assert.equal(compCouponParams("educator").percent_off, 100);
});

test("Códigos: normaliza y valida", () => {
  assert.equal(normalizeCode(" ana-foto "), "ANAFOTO");
  assert.equal(normalizeCode("abc"), null);
  assert.equal(normalizeCode("x".repeat(21)), null);
  assert.equal(normalizeCode(null), null);
  assert.match(randomCode(8), /^[A-Z2-9]{8}$/);
});

test("Código sugerido: letras del nombre y dos números", () => {
  assert.equal(suggestReferralCode("Hi Dopa Studio", () => 0.5), "HIDOPAST55");
  assert.equal(suggestReferralCode("Ñoño Fotografía", () => 0), "NONOFOTO10");
  assert.equal(suggestReferralCode("@", () => 0), "FOTO10");
  assert.equal(codeFromInstagram("ana.foto_mx"), "ANAFOTOMX");
  assert.equal(codeFromInstagram("a"), null);
});

test("Lista de espera: cada referido adelanta 3 días", () => {
  const day = (d: number) => new Date(Date.UTC(2026, 0, d)).toISOString();
  const pos = waitlistPositions([
    { id: "a", created_at: day(1), referrals: 0 },
    { id: "b", created_at: day(3), referrals: 0 },
    { id: "c", created_at: day(5), referrals: 2 }, // 5 - 6 = día -1 → primero
    { id: "d", created_at: day(6), referrals: 1 }, // 6 - 3 = día 3 → empata con b, b se inscribió antes
  ]);
  assert.deepEqual([...pos.entries()].sort((x, y) => x[1] - y[1]).map(([id]) => id), ["c", "a", "b", "d"]);
  assert.equal(pos.get("c"), 1);
});

test("Comisión: porcentaje del pago durante 12 meses", () => {
  const first = new Date(Date.UTC(2026, 0, 15));
  assert.equal(commissionFor({ amountPaidCents: 1799, percent: 20, firstPaidAt: first, paidAt: first }), 360);
  assert.equal(
    commissionFor({ amountPaidCents: 1799, percent: 20, firstPaidAt: first, paidAt: new Date(Date.UTC(2026, 11, 15)) }),
    360,
  );
  assert.equal(
    commissionFor({ amountPaidCents: 1799, percent: 20, firstPaidAt: first, paidAt: new Date(Date.UTC(2027, 0, 15)) }),
    0,
  );
  assert.equal(commissionFor({ amountPaidCents: 0, percent: 20, firstPaidAt: first, paidAt: first }), 0);
});

test("referidos: la prueba gratis ($0) no da recompensa; el primer pago real sí", async () => {
  const { referralPaymentCounts } = await import("./program.ts");
  assert.equal(referralPaymentCounts({ amountPaidCents: 0, subscription: true }), false);
  assert.equal(referralPaymentCounts({ amountPaidCents: null, subscription: true }), false);
  assert.equal(referralPaymentCounts({ amountPaidCents: 2999, subscription: false }), false);
  assert.equal(referralPaymentCounts({ amountPaidCents: 2999, subscription: true }), true);
});

test("Web Analytics: sin consultas, sin áreas privadas y sin el código de la lista", async () => {
  const { analyticsUrl } = await import("../analytics/privacy.ts");
  assert.equal(analyticsUrl("https://hidopacloud.com/join?email=a%40b.com&ref=X"), "https://hidopacloud.com/join");
  assert.equal(analyticsUrl("https://hidopacloud.com/es#precios"), "https://hidopacloud.com/es");
  assert.equal(analyticsUrl("https://hidopacloud.com/join/status/ABCD1234?new=1"), "https://hidopacloud.com/join/status/[code]");
  assert.equal(analyticsUrl("https://hidopacloud.com/es/join/status/ABCD1234"), "https://hidopacloud.com/es/join/status/[code]");
  for (const p of ["/dashboard", "/dashboard/admin/lista", "/g/token123", "/contrato/abc", "/factura/x", "/pedido/y", "/r/z", "/portal", "/acceso/t", "/preview/website", "/es/dashboard"]) {
    assert.equal(analyticsUrl(`https://hidopacloud.com${p}`), null, p);
  }
  assert.equal(analyticsUrl("https://hidopacloud.com/hidopastudio"), "https://hidopacloud.com/hidopastudio");
  assert.equal(analyticsUrl("no es url"), null);
});
