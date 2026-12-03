import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMonth, formatSchedule, initialMonth, parseSchedule, shiftMonth } from "./post-schedule.ts";

test("valida la fecha y la hora del formulario", () => {
  assert.deepEqual(parseSchedule("2026-12-24", "10:30"), { date: "2026-12-24", time: "10:30" });
  assert.deepEqual(parseSchedule("2026-12-24", ""), { date: "2026-12-24", time: null });
  assert.deepEqual(parseSchedule("", "10:30"), { date: null, time: null });
  assert.deepEqual(parseSchedule(null, null), { date: null, time: null });
  assert.equal(parseSchedule("2026-02-30", ""), null);
  assert.equal(parseSchedule("24/12/2026", ""), null);
  assert.equal(parseSchedule("2026-12-24", "25:00"), null);
  assert.deepEqual(parseSchedule("2026-12-24", "09:05:00"), { date: "2026-12-24", time: "09:05" });
});

test("muestra la fecha sin correrse de día", () => {
  assert.equal(formatSchedule("2026-12-24", null, "en-US"), "Thu, Dec 24");
  assert.equal(formatSchedule("2026-12-24", "18:30:00", "en-US"), "Thu, Dec 24 · 6:30 PM");
  assert.match(formatSchedule("2026-12-24", null, "es-MX"), /jue.*24.*dic/);
});

test("arma el mes empezando en lunes, con los posts en su día y por hora", () => {
  // Diciembre de 2026 empieza en martes: una casilla de relleno.
  const posts = [
    { id: "a", date: "2026-12-24", time: null },
    { id: "b", date: "2026-12-24", time: "09:00:00" },
    { id: "c", date: "2026-11-30", time: null },
    { id: "d", date: null, time: null },
  ];
  const cells = buildMonth("2026-12", posts);
  assert.equal(cells.length % 7, 0);
  assert.equal(cells[0].date, null);
  assert.equal(cells[1].date, "2026-12-01");
  const day24 = cells.find((c) => c.date === "2026-12-24");
  assert.deepEqual(day24?.items.map((p) => p.id), ["b", "a"]);
  assert.equal(cells.flatMap((c) => c.items).length, 2);
});

test("cambia de mes y elige el mes inicial", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(initialMonth(["2026-11-02", "2027-01-10"], "2026-12-03"), "2027-01");
  assert.equal(initialMonth(["2026-11-02"], "2026-12-03"), "2026-11");
  assert.equal(initialMonth([], "2026-12-03"), "2026-12");
});
