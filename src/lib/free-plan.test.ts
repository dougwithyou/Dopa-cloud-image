import { test } from "node:test";
import assert from "node:assert/strict";
import { freePlanStep, pickOldestToDelete, purgeDate } from "./free-plan.ts";

const DAY = 86_400_000;
const down = new Date("2027-01-01T10:00:00Z");
const at = (days: number) => new Date(down.getTime() + days * DAY);

test("el borrado es a los 30 días, o 7 días después del aviso si salió tarde", () => {
  assert.equal(purgeDate(down).toISOString(), at(30).toISOString());
  assert.equal(purgeDate(down, at(23)).toISOString(), at(30).toISOString());
  assert.equal(purgeDate(down, at(27)).toISOString(), at(34).toISOString());
});

test("se espera, se avisa 7 días antes y se borra solo después del aviso", () => {
  assert.equal(freePlanStep({ downgradedAt: down, warnedAt: null, now: at(10) }), "wait");
  assert.equal(freePlanStep({ downgradedAt: down, warnedAt: null, now: at(23) }), "warn");
  // Si nunca se avisó, a los 30 días se avisa (no se borra sin aviso).
  assert.equal(freePlanStep({ downgradedAt: down, warnedAt: null, now: at(31) }), "warn");
  assert.equal(freePlanStep({ downgradedAt: down, warnedAt: at(23), now: at(29) }), "wait");
  // El cron puede correr unos minutos antes que el día anterior.
  assert.equal(freePlanStep({ downgradedAt: down, warnedAt: at(23), now: new Date(at(30).getTime() - 600_000) }), "purge");
  assert.equal(freePlanStep({ downgradedAt: down, warnedAt: at(31), now: at(35) }), "wait");
  assert.equal(freePlanStep({ downgradedAt: down, warnedAt: at(31), now: at(38) }), "purge");
});

test("borra los más antiguos hasta quedar dentro del límite", () => {
  const files = [
    { id: "c", size_bytes: 300, created_at: "2026-03-01T00:00:00Z" },
    { id: "a", size_bytes: 500, created_at: "2026-01-01T00:00:00Z" },
    { id: "b", size_bytes: 200, created_at: "2026-02-01T00:00:00Z" },
  ];
  assert.deepEqual(pickOldestToDelete(files, 1000, 1000), []);
  assert.deepEqual(pickOldestToDelete(files, 1000, 600).map((f) => f.id), ["a"]);
  assert.deepEqual(pickOldestToDelete(files, 1000, 400).map((f) => f.id), ["a", "b"]);
  assert.deepEqual(pickOldestToDelete(files, 1000, 0).map((f) => f.id), ["a", "b", "c"]);
});
