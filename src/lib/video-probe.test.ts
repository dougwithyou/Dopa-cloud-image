import { test } from "node:test";
import assert from "node:assert/strict";
import { codecName, probeVideo, type RangeReader } from "./video-probe.ts";

function box(type: string, ...body: Uint8Array[]): Uint8Array {
  const size = 8 + body.reduce((n, b) => n + b.byteLength, 0);
  const out = new Uint8Array(size);
  new DataView(out.buffer).setUint32(0, size);
  out.set(new TextEncoder().encode(type), 4);
  let at = 8;
  for (const b of body) {
    out.set(b, at);
    at += b.byteLength;
  }
  return out;
}

function hdlr(handler: string): Uint8Array {
  const body = new Uint8Array(24);
  body.set(new TextEncoder().encode(handler), 8);
  return box("hdlr", body);
}

function stsd(fourcc: string, width: number, height: number): Uint8Array {
  // VisualSampleEntry mínima: 86 bytes.
  const entry = new Uint8Array(86);
  const view = new DataView(entry.buffer);
  view.setUint32(0, 86);
  entry.set(new TextEncoder().encode(fourcc), 4);
  view.setUint16(32, width);
  view.setUint16(34, height);
  const head = new Uint8Array(8);
  new DataView(head.buffer).setUint32(4, 1);
  return box("stsd", head, entry);
}

function trak(handler: string, fourcc: string, width: number, height: number): Uint8Array {
  return box("trak", box("mdia", hdlr(handler), box("minf", box("stbl", stsd(fourcc, width, height)))));
}

function file(moovFirst: boolean, ...traks: Uint8Array[]): Uint8Array {
  const parts = [box("ftyp", new Uint8Array(8)), box("mdat", new Uint8Array(1000))];
  const moov = box("moov", ...traks);
  parts.splice(moovFirst ? 1 : 2, 0, moov);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

function reader(bytes: Uint8Array): RangeReader {
  return async (offset, length) => bytes.subarray(offset, offset + length);
}

async function probe(bytes: Uint8Array) {
  return probeVideo(reader(bytes), bytes.byteLength);
}

test("acepta H.264 hasta 4K, con el moov al principio o al final", async () => {
  for (const first of [true, false]) {
    const r = await probe(file(first, trak("soun", "mp4a", 0, 0), trak("vide", "avc1", 3840, 2160)));
    assert.deepEqual(r, { ok: true, codec: "H.264", width: 3840, height: 2160 });
  }
  assert.equal((await probe(file(true, trak("vide", "avc3", 2160, 3840)))).ok, true);
  assert.equal((await probe(file(true, trak("vide", "avc1", 4096, 2160)))).ok, true);
});

test("rechaza HEVC, ProRes y otros códecs con su nombre", async () => {
  assert.deepEqual(await probe(file(true, trak("vide", "hvc1", 1920, 1080))), {
    ok: false,
    reason: "codec",
    codec: "HEVC (H.265)",
    fourcc: "hvc1",
  });
  const prores = await probe(file(false, trak("vide", "apch", 1920, 1080)));
  assert.equal(prores.ok === false && prores.reason === "codec" && prores.codec, "ProRes");
  assert.equal(codecName("aprn"), "ProRes RAW");
  assert.equal(codecName("xyz1"), "xyz1");
});

test("rechaza más de 4K", async () => {
  const r = await probe(file(true, trak("vide", "avc1", 7680, 4320)));
  assert.deepEqual(r, { ok: false, reason: "resolution", codec: "H.264", width: 7680, height: 4320 });
  assert.equal((await probe(file(true, trak("vide", "avc1", 4096, 2304)))).ok, false);
});

test("sin pista de video o sin moov no se puede leer", async () => {
  assert.deepEqual(await probe(file(true, trak("soun", "mp4a", 0, 0))), { ok: false, reason: "no_video" });
  const noMoov = new Uint8Array([...box("ftyp", new Uint8Array(8)), ...box("mdat", new Uint8Array(50))]);
  assert.deepEqual(await probe(noMoov), { ok: false, reason: "unreadable" });
  assert.deepEqual(await probe(new Uint8Array([1, 2, 3])), { ok: false, reason: "unreadable" });
});
