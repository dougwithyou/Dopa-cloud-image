import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { variantKey, VARIANT_SPECS } from "./image-variants.ts";
import { renderVariants } from "./image-render.ts";

test("la clave de cada versión vive en variants/, al lado del original", () => {
  const key = "creators/c1/projects/p1/photos/a1-boda.jpg";
  assert.equal(variantKey(key, "thumb"), "creators/c1/projects/p1/variants/a1-boda.jpg.thumb.webp");
  assert.equal(variantKey(key, "preview"), "creators/c1/projects/p1/variants/a1-boda.jpg.preview.webp");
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
});
