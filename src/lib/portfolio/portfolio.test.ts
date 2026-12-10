import { test } from "node:test";
import assert from "node:assert/strict";
import { masonryColumns, moveInOrder, portfolioKeys, sectionSlug } from "./portfolio.ts";

test("sectionSlug: limpia acentos y evita repetidos", () => {
  assert.equal(sectionSlug("Quinceañeras", []), "quinceaneras");
  assert.equal(sectionSlug("Bodas", ["bodas"]), "bodas-2");
  assert.equal(sectionSlug("Bodas", ["bodas", "bodas-2"]), "bodas-3");
  assert.equal(sectionSlug("¡¡!!", []), "carpeta");
});

test("portfolioKeys: dentro de la carpeta del estudio", () => {
  const k = portfolioKeys("c1", "i1");
  assert.equal(k.thumb, "portfolio/c1/i1.thumb.webp");
  assert.equal(k.preview, "portfolio/c1/i1.preview.webp");
});

test("moveInOrder: mueve y respeta los bordes", () => {
  assert.deepEqual(moveInOrder(["a", "b", "c"], 1, -1), ["b", "a", "c"]);
  assert.deepEqual(moveInOrder(["a", "b", "c"], 2, 1), ["a", "b", "c"]);
  assert.deepEqual(moveInOrder(["a", "b", "c"], 0, -1), ["a", "b", "c"]);
});

test("masonryColumns: llena siempre la columna más baja", () => {
  const tall = { width: 2, height: 3 };
  const wide = { width: 3, height: 2 };
  const cols = masonryColumns([tall, wide, wide, tall], 2);
  assert.equal(cols.length, 2);
  // alta (1,5) → col 0; anchas (0,67 + 0,67) → col 1; la última va a la col 1 (1,33 < 1,5).
  assert.deepEqual(cols[0], [tall]);
  assert.deepEqual(cols[1], [wide, wide, tall]);
});
