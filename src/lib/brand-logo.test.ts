import { test } from "node:test";
import assert from "node:assert/strict";
import { isDarkColor, pickLogo } from "./brand-logo.ts";

test("logo según el fondo", () => {
  const both = { logoUrl: "https://x/claro.png", logoDarkUrl: "https://x/oscuro.png" };
  assert.equal(pickLogo(both, "light"), "https://x/claro.png");
  assert.equal(pickLogo(both, "dark"), "https://x/oscuro.png");
  // Sin logo para oscuro: el principal también en fondos oscuros.
  assert.equal(pickLogo({ logoUrl: "https://x/claro.png", logoDarkUrl: null }, "dark"), "https://x/claro.png");
  // Solo el de oscuro: en fondos claros se muestra el nombre (sería invisible).
  assert.equal(pickLogo({ logoUrl: null, logoDarkUrl: "https://x/oscuro.png" }, "light"), null);
  assert.equal(pickLogo({ logoUrl: null }, "dark"), null);
});

test("fondos oscuros de las paletas", () => {
  assert.equal(isDarkColor("#111111"), true);
  assert.equal(isDarkColor("#faf8f4"), false);
  assert.equal(isDarkColor("#ffffff"), false);
  assert.equal(isDarkColor("#3b2a1f"), true);
  assert.equal(isDarkColor("nada"), false);
});
