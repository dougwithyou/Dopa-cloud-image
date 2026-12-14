import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingDeepLink, summarizeAvailability } from "./availability.ts";

const slots = [
  { id: "b", location_id: "L", start_time: "2027-06-21T21:00:00Z" },
  { id: "a", location_id: "L", start_time: "2027-06-21T20:00:00Z" },
  { id: "c", location_id: "L", start_time: "2027-06-28T03:30:00Z" }, // 27 de junio, 11:30 PM en Nueva York
];

test("agrupa por día del estudio y arma el mes", () => {
  const a = summarizeAvailability(slots, "es", "America/New_York");
  assert.equal(a.totalFree, 3);
  assert.deepEqual(a.days.map((d) => d.key), ["2027-06-21", "2027-06-27"]);
  assert.deepEqual(a.days[0].slots.map((s) => s.id), ["a", "b"]);
  assert.equal(a.days[0].weekday, "LUN");
  assert.equal(a.days[0].long, "21 de junio");
  assert.equal(a.month?.label, "Junio");
  assert.equal(a.month?.lead, 2); // 1 de junio de 2027 es martes
  assert.equal(a.month?.days, 30);
  assert.equal(summarizeAvailability([], "en", null).month, null);
});

test("enlace con fecha y hora", () => {
  assert.equal(bookingDeepLink("/s/x/reservar", { locationId: "L", date: "2027-06-21" }), "/s/x/reservar?location=L&date=2027-06-21");
  assert.equal(bookingDeepLink("/s/x/reservar?promo=A", { locationId: "L", date: "2027-06-21", slotId: "a" }), "/s/x/reservar?promo=A&location=L&date=2027-06-21&slot=a");
});
