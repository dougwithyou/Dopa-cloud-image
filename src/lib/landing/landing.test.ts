// npm run test:unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SECTION_ORDER, resolveSectionOrder } from "./sections.ts";
import { DEFAULT_THEME_COLORS, THEME_PRESETS, getThemePreset, themeToStyle } from "./theme.ts";
import { TEMPLATE_OPTIONS, getTemplate } from "./templates.ts";
import { pickText } from "./copy.ts";

test("orden de secciones: respeta lo guardado y agrega las que faltan en su lugar", () => {
  assert.deepEqual(resolveSectionOrder(null), DEFAULT_SECTION_ORDER);
  // Filas viejas sin "extras": entra justo después de "about".
  assert.deepEqual(resolveSectionOrder(["about", "gallery", "testimonials", "closer"]), ["about", "extras", "gallery", "testimonials", "closer"]);
  // Duplicados y claves desconocidas se descartan.
  assert.deepEqual(resolveSectionOrder(["closer", "closer", "bogus"]), DEFAULT_SECTION_ORDER);
});

test("paletas: todas completas, Navidad existe y el estilo usa variables CSS", () => {
  for (const preset of THEME_PRESETS) {
    assert.deepEqual(Object.keys(preset.colors).sort(), Object.keys(DEFAULT_THEME_COLORS).sort(), preset.name);
  }
  assert.equal(getThemePreset("Christmas Eve")?.colors.clay, "#a3212b");
  assert.deepEqual(themeToStyle({ clay: "#111111", parchment_dim: "#222222" }), { "--clay": "#111111", "--parchment-dim": "#222222" });
  assert.deepEqual(themeToStyle(null), {});
});

test("plantillas: Navidad trae paleta (sin nieve que tape el texto) y textos iniciales en ambos idiomas", () => {
  const xmas = getTemplate("christmas");
  assert.ok(xmas?.theme && xmas.decoration === undefined && xmas.booking === "spots");
  assert.match(xmas!.starterCopy!.headline_es, /\*\*magia\*\*/);
  assert.equal(new Set(TEMPLATE_OPTIONS.map((t) => t.value)).size, TEMPLATE_OPTIONS.length);
  assert.equal(getTemplate("nope"), undefined);
});

test("textos bilingües: cae al otro idioma si falta", () => {
  assert.equal(pickText("es", "Hello", ""), "Hello");
  assert.equal(pickText("en", null, "Hola"), "Hola");
  assert.equal(pickText("es", "Hello", "Hola"), "Hola");
});

import { LANDING_SLUG, slugify } from "./slug.ts";

test("dirección de landing: sin acentos ni espacios", () => {
  assert.equal(slugify("Minis de Navidad 2026!"), "minis-de-navidad-2026");
  assert.equal(slugify("  Quinceañera  Ñandú "), "quinceanera-nandu");
  assert.ok(LANDING_SLUG.test(slugify("Sesión — Familia")));
  assert.equal(LANDING_SLUG.test("Con Espacios"), false);
  assert.equal(LANDING_SLUG.test("-mal"), false);
});

test("cada plantilla de reserva (menos General) trae su propia paleta", () => {
  const themed = TEMPLATE_OPTIONS.filter((o) => o.value !== "general");
  for (const o of themed) assert.ok(o.theme && Object.keys(o.theme).length === 7, o.value);
  const looks = new Set(themed.map((o) => JSON.stringify(o.theme)));
  assert.equal(looks.size, themed.length);
  // Cada una con su forma de reservar y sus fotos de ejemplo (nunca de un fotógrafo).
  assert.equal(new Set(TEMPLATE_OPTIONS.map((o) => o.booking)).size, TEMPLATE_OPTIONS.length);
  for (const o of TEMPLATE_OPTIONS) assert.ok(o.sample.photos.every((p) => p.startsWith("/template-samples/")), o.value);
});
