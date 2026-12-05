import { test } from "node:test";
import assert from "node:assert/strict";
import { initialIcon, platformMetadata, studioIcons, studioMetadata } from "./studio-meta.ts";

test("ícono con la inicial del estudio, escapado", () => {
  const icon = initialIcon("estudio Ana");
  assert.ok(icon.startsWith("data:image/svg+xml,"));
  assert.match(decodeURIComponent(icon), />E<\/text>/);
  assert.doesNotMatch(decodeURIComponent(initialIcon("<script>")), /<script>/);
  assert.match(decodeURIComponent(initialIcon("")), />·<\/text>/);
});

test("íconos: el logo si existe; si no, la inicial; sin estudio, ninguno", () => {
  assert.deepEqual(studioIcons({ name: "Ana", logoUrl: "https://x/logo.png" }), { icon: "https://x/logo.png", apple: "https://x/logo.png" });
  const initial = studioIcons({ name: "Ana", logoUrl: null }) as { icon: string };
  assert.match(decodeURIComponent(initial.icon), />A<\/text>/);
  assert.equal(studioIcons(null), undefined);
});

test("título de cliente sin la marca de la plataforma", () => {
  const m = studioMetadata("Boda", { name: "Estudio Ana", logoUrl: null }, { robots: { index: false } });
  assert.deepEqual(m.title, { absolute: "Boda · Estudio Ana" });
  assert.deepEqual(m.robots, { index: false });
  const neutral = studioMetadata("Acceso", null);
  assert.deepEqual(neutral.title, { absolute: "Acceso" });
  assert.equal("icons" in neutral, false);
  assert.doesNotMatch(JSON.stringify(m), /Hi Dopa/);
});

test("las páginas de la plataforma llevan su sufijo e ícono", () => {
  assert.deepEqual(platformMetadata.title, { default: "Hi Dopa Cloud", template: "%s · Hi Dopa Cloud" });
  assert.deepEqual(platformMetadata.icons, { icon: "/icon.svg", apple: "/apple-icon.png" });
});
