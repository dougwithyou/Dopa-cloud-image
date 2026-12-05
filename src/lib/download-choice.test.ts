import { test } from "node:test";
import assert from "node:assert/strict";
import { hrefWithQuality, pickFile, zipFileName, type DownloadableMedia } from "./download-choice.ts";

const photo: DownloadableMedia = {
  id: "a1",
  kind: "photo",
  file_name: "P1186628.JPG",
  size_bytes: 30_000_000,
  url: "https://r2/original",
  socialUrl: "https://r2/social",
};

test("para impresión entrega el original con su tamaño exacto", () => {
  assert.deepEqual(pickFile(photo, "print"), {
    url: "https://r2/original",
    fileName: "P1186628.JPG",
    size: 30_000_000,
    approxSize: 30_000_000,
  });
});

test("para redes entrega el JPEG de 2000 px, sin tamaño exacto", () => {
  const f = pickFile(photo, "social");
  assert.equal(f.url, "https://r2/social");
  assert.equal(f.fileName, "P1186628.jpg");
  assert.equal(f.size, undefined);
  assert.ok(f.approxSize > 0 && f.approxSize < photo.size_bytes);
});

test("para redes, los videos y las fotos sin esa versión van en original", () => {
  assert.equal(pickFile({ ...photo, socialUrl: undefined }, "social").url, "https://r2/original");
  assert.equal(pickFile({ ...photo, kind: "video", file_name: "clip.mov" }, "social").fileName, "clip.mov");
});

test("enlace y nombre del ZIP según la calidad", () => {
  assert.equal(hrefWithQuality("/api/assets/a1/download", "print"), "/api/assets/a1/download");
  assert.equal(hrefWithQuality("/api/assets/a1/download", "social"), "/api/assets/a1/download?v=social");
  assert.equal(hrefWithQuality("/x?y=1", "social"), "/x?y=1&v=social");
  assert.equal(zipFileName("fall-nelly", "print", "redes"), "fall-nelly.zip");
  assert.equal(zipFileName("fall-nelly", "social", "redes"), "fall-nelly-redes.zip");
});
