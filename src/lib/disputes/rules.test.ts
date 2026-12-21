import { test } from "node:test";
import assert from "node:assert/strict";
import { chargeSourceFromMetadata, efwAction, reversibleCents, shouldPauseCreator } from "./rules.ts";

test("origen del cobro por metadata", () => {
  assert.deepEqual(chargeSourceFromMetadata({ kind: "print_order", order_id: "o1" }), { source: "print_order", id: "o1" });
  assert.deepEqual(chargeSourceFromMetadata({ app: "hi-dopa-cloud", kind: "booking", bookingId: "b1" }), { source: "booking", id: "b1" });
  assert.deepEqual(chargeSourceFromMetadata({ app: "hi-dopa-cloud", kind: "booking_upsell", bookingId: "b1" }), { source: "booking_upsell", id: "b1" });
  assert.deepEqual(chargeSourceFromMetadata({ app: "hi-dopa-cloud", kind: "invoice", invoiceId: "i1" }), { source: "invoice", id: "i1" });
  assert.equal(chargeSourceFromMetadata({ kind: "booking", bookingId: "b1" }), null, "otra app en la misma cuenta");
  assert.equal(chargeSourceFromMetadata({}), null);
  assert.equal(chargeSourceFromMetadata(null), null);
});

test("al fotógrafo se le retira como mucho lo que recibió", () => {
  assert.equal(reversibleCents({ amount: 9200, amount_reversed: 0 }, 10000), 9200);
  assert.equal(reversibleCents({ amount: 9200, amount_reversed: 200 }, 10000), 9000);
  assert.equal(reversibleCents({ amount: 9200, amount_reversed: 0 }, 5000), 5000, "disputa parcial");
  assert.equal(reversibleCents({ amount: 9200, amount_reversed: 9200 }, 10000), 0);
});

test("pausa desde la segunda disputa", () => {
  assert.equal(shouldPauseCreator(1), false);
  assert.equal(shouldPauseCreator(2), true);
});

test("alerta de fraude: cuándo se reembolsa", () => {
  const base = { actionable: true, refunded: false, disputed: false };
  assert.equal(efwAction({ ...base, source: "booking" }), "refund");
  assert.equal(efwAction({ ...base, source: "invoice" }), "refund");
  assert.equal(efwAction({ ...base, actionable: false, source: "booking" }), "notify");
  assert.equal(efwAction({ ...base, disputed: true, source: "booking" }), "notify");
  assert.equal(efwAction({ ...base, refunded: true, source: "booking" }), "notify");
  assert.equal(efwAction({ ...base, source: "subscription" }), "notify");
  assert.equal(efwAction({ ...base, source: "print_order", printStatus: "review" }), "refund");
  assert.equal(efwAction({ ...base, source: "print_order", printStatus: "in_production" }), "notify");
});
