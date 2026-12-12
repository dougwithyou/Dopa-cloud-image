// npm run test:unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { blocksPublishing, landingGaps } from "./readiness.ts";

const empty = {
  hero_image_url: null,
  gallery: [],
  base_price_cents: null,
  subheadline_en: "",
  subheadline_es: null,
  about_body_en: null,
  about_body_es: "  ",
};

test("una página vacía no se puede publicar", () => {
  const gaps = landingGaps(empty);
  assert.deepEqual(gaps, ["cover", "price", "description"]);
  assert.equal(blocksPublishing(gaps), true);
});

test("una foto de la galería sirve de portada", () => {
  assert.ok(!landingGaps({ ...empty, gallery: [{ url: "https://x/a.jpg" }] }).includes("cover"));
});

test("con portada se publica aunque falten precio o descripción", () => {
  const gaps = landingGaps({ ...empty, hero_image_url: "https://x/a.jpg" });
  assert.deepEqual(gaps, ["price", "description"]);
  assert.equal(blocksPublishing(gaps), false);
});

test("completa no tiene avisos", () => {
  assert.deepEqual(
    landingGaps({ ...empty, hero_image_url: "https://x/a.jpg", base_price_cents: 25000, about_body_es: "Sesión de una hora" }),
    [],
  );
});
