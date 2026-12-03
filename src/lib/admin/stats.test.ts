import { test } from "node:test";
import assert from "node:assert/strict";
import { buildAdminStats, lastMonths } from "./stats.ts";

const now = new Date("2026-12-03T12:00:00Z");

test("últimos 12 meses, del más viejo al actual", () => {
  const m = lastMonths(now);
  assert.equal(m.length, 12);
  assert.equal(m[0], "2026-01");
  assert.equal(m[11], "2026-12");
  assert.deepEqual(lastMonths(new Date("2027-02-10T00:00:00Z"), 3), ["2026-12", "2027-01", "2027-02"]);
});

test("cuenta fotógrafos por plan y estado, registros por mes e ingresos", () => {
  const stats = buildAdminStats({
    now,
    creators: [
      { id: "a", plan: "high", subscription_status: "trialing", created_at: "2026-12-01T10:00:00Z" },
      { id: "b", plan: "entry", subscription_status: "active", created_at: "2026-11-15T10:00:00Z" },
      { id: "c", plan: "entry", subscription_status: "canceled", created_at: "2025-06-01T10:00:00Z" },
    ],
    sales: [
      { creatorId: "b", cents: 15000, at: "2026-12-02T10:00:00Z" },
      { creatorId: "b", cents: 5000, at: "2026-11-20T10:00:00Z" },
      { creatorId: "b", cents: 99999, at: "2025-11-20T10:00:00Z" }, // fuera de los 12 meses
    ],
    revenue: [
      { creatorId: "b", cents: 499, at: "2026-12-01T00:00:00Z", source: "subscriptions" },
      { creatorId: "b", cents: 1800, at: "2026-12-02T10:00:00Z", source: "booking_fees" },
      { creatorId: "b", cents: 600, at: "2026-11-20T10:00:00Z", source: "booking_fees" },
      { creatorId: null, cents: 300, at: "2026-10-01T10:00:00Z", source: "store" },
    ],
  });
  assert.equal(stats.creatorCount, 3);
  assert.equal(stats.newThisMonth, 1);
  assert.deepEqual(stats.byStatus, { trialing: 1, active: 1, past_due: 0, canceled: 1, incomplete: 0 });
  assert.equal(stats.byPlan.entry.active, 1);
  assert.equal(stats.byPlan.entry.canceled, 1);
  assert.equal(stats.byPlan.high.trialing, 1);
  assert.equal(stats.signups.at(-1)?.count, 1);
  assert.equal(stats.signups.at(-2)?.count, 1);
  assert.equal(stats.revenueThisMonth, 2299);
  assert.equal(stats.revenue12m, 3199);
  assert.deepEqual(stats.revenueBySource12m, { subscriptions: 499, booking_fees: 2400, store: 300 });
  assert.deepEqual(stats.revenueByMonth.at(-1), { month: "2026-12", subscriptions: 499, booking_fees: 1800, store: 0, total: 2299 });
  assert.equal(stats.salesThisMonth, 15000);
  assert.equal(stats.sales12m, 20000);
  assert.deepEqual(stats.perCreator.b, { sales12m: 20000, revenue12m: 2899 });
  assert.deepEqual(stats.perCreator.a, { sales12m: 0, revenue12m: 0 });
});
