import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { hasVariant, SHARE_CARD, shareCrop, socialFileName, variantKey, VARIANT_SPECS } from "./image-variants.ts";
import { renderShareCard, renderVariants } from "./image-render.ts";

test("la clave de cada versión vive en variants/, al lado del original", () => {
  const key = "creators/c1/projects/p1/photos/a1-boda.jpg";
  assert.equal(variantKey(key, "thumb"), "creators/c1/projects/p1/variants/a1-boda.jpg.thumb.webp");
  assert.equal(variantKey(key, "preview"), "creators/c1/projects/p1/variants/a1-boda.jpg.preview.webp");
  assert.equal(variantKey(key, "social"), "creators/c1/projects/p1/variants/a1-boda.jpg.social.jpg");
});

test("la versión para redes se llama como el original, en .jpg", () => {
  assert.equal(socialFileName("P1186628.JPG"), "P1186628.jpg");
  assert.equal(socialFileName("boda.final.heic"), "boda.final.jpg");
  assert.equal(socialFileName("sin-extension"), "sin-extension.jpg");
});

test("sabe qué versiones tiene cada foto", () => {
  const v1 = { kind: "photo", variants_at: "2026-12-05", variants_version: 1 };
  assert.ok(hasVariant(v1, "thumb") && hasVariant(v1, "preview"));
  assert.ok(!hasVariant(v1, "social"));
  assert.ok(hasVariant({ ...v1, variants_version: 2 }, "social"));
  assert.ok(!hasVariant({ ...v1, variants_at: null, variants_version: 2 }, "thumb"));
  assert.ok(!hasVariant({ ...v1, kind: "video", variants_version: 2 }, "thumb"));
});

test("una foto grande se reduce a 2048 px y 800 px, en WebP y mucho más liviana", async () => {
  const original = await sharp({ create: { width: 6000, height: 4000, channels: 3, background: "#c08050" } })
    .composite([{ input: Buffer.from(`<svg width="6000" height="4000"><circle cx="3000" cy="2000" r="1500" fill="#2050a0"/></svg>`) }])
    .jpeg({ quality: 95 })
    .toBuffer();
  const v = await renderVariants(original);
  const p = await sharp(v.preview).metadata();
  const t = await sharp(v.thumb).metadata();
  assert.equal(p.format, "webp");
  assert.deepEqual([p.width, p.height], [VARIANT_SPECS.preview.maxSize, 1365]);
  assert.deepEqual([t.width, t.height], [VARIANT_SPECS.thumb.maxSize, 533]);
  assert.ok(v.thumb.length < v.preview.length);
  assert.ok(v.preview.length < original.length / 5);
  const s = await sharp(v.social).metadata();
  assert.equal(s.format, "jpeg");
  assert.deepEqual([s.width, s.height], [VARIANT_SPECS.social.maxSize, 1333]);
  assert.equal(s.space, "srgb");
  assert.equal(s.exif, undefined);
});

test("endereza las fotos verticales según el EXIF", async () => {
  // Guardada apaisada (3000×2000) pero con orientación 6: se ve vertical.
  const rotated = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#888" } })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const t = await sharp((await renderVariants(rotated)).thumb).metadata();
  assert.deepEqual([t.width, t.height], [533, 800]);
});

test("no agranda las fotos pequeñas", async () => {
  const small = await sharp({ create: { width: 600, height: 400, channels: 3, background: "#fff" } }).png().toBuffer();
  const v = await renderVariants(small);
  assert.equal((await sharp(v.preview).metadata()).width, 600);
  assert.equal((await sharp(v.thumb).metadata()).width, 600);
  assert.equal((await sharp(v.social).metadata()).width, 600);
});

test("shareCrop: horizontal centrada; vertical hacia el tercio de arriba; nunca se sale", () => {
  assert.deepEqual(shareCrop(3000, 1000), { left: 548, top: 0, width: 1905, height: 1000 });
  assert.deepEqual(shareCrop(2000, 1333), { left: 0, top: 142, width: 2000, height: 1050 });
  assert.deepEqual(shareCrop(1333, 2000), { left: 0, top: 370, width: 1333, height: 700 });
  // Horizontal pero menos ancha que la vista previa: franja centrada.
  assert.deepEqual(shareCrop(400, 300), { left: 0, top: 45, width: 400, height: 210 });
  // Con punto de enfoque: la franja se centra ahí, sin salirse.
  assert.deepEqual(shareCrop(1333, 2000, { x: 50, y: 80 }), { left: 0, top: 1250, width: 1333, height: 700 });
  assert.deepEqual(shareCrop(1333, 2000, { x: 50, y: 10 }), { left: 0, top: 0, width: 1333, height: 700 });
  assert.deepEqual(shareCrop(3000, 1000, { x: 20, y: 50 }), { left: 0, top: 0, width: 1905, height: 1000 });
  assert.deepEqual(shareCrop(3000, 1000, { x: 90, y: 50 }), { left: 1095, top: 0, width: 1905, height: 1000 });
  const c = shareCrop(100, 5000);
  assert.ok(c.top >= 0 && c.top + c.height <= 5000);
});

test("renderShareCard: JPEG de 1200×630 liviano", async () => {
  const photo = await sharp({ create: { width: 1333, height: 2000, channels: 3, background: { r: 200, g: 120, b: 60 } } }).jpeg().toBuffer();
  const card = await renderShareCard(photo);
  const m = await sharp(card).metadata();
  assert.equal(m.format, "jpeg");
  assert.deepEqual([m.width, m.height], [SHARE_CARD.width, SHARE_CARD.height]);
  assert.ok(card.length < 300_000);
});
