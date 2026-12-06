import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeGalleryActivity, type StatsEvent } from "./gallery-stats.ts";

const assets = [
  { id: "a1", file_name: "IMG_1.jpg" },
  { id: "a2", file_name: "IMG_2.jpg" },
  { id: "a3", file_name: "IMG_3.jpg" },
];
const people = [
  { key: "c:cli", kind: "client" as const, name: "Ana", email: "ana@x.com" },
  { key: "l:lead", kind: "lead" as const, name: "Luis", email: "luis@x.com", registeredAt: "2026-12-01T10:00:00Z" },
  { key: "l:nadie", kind: "lead" as const, name: "Zoe", email: "zoe@x.com", registeredAt: "2026-11-01T10:00:00Z" },
];
const ev = (e: Partial<StatsEvent>): StatsEvent => ({
  client_id: null,
  lead_id: null,
  kind: "download",
  scope: "one",
  quality: "print",
  method: "files",
  asset_ids: [],
  file_count: 0,
  created_at: "2026-12-02T10:00:00Z",
  ...e,
});

test("favoritas y descargas por persona y por foto", () => {
  const s = summarizeGalleryActivity({
    assets,
    people,
    favorites: [
      { asset_id: "a3", client_id: "cli", lead_id: null, created_at: "2026-12-03T10:00:00Z" },
      { asset_id: "a1", client_id: "cli", lead_id: null, created_at: "2026-12-03T10:00:00Z" },
      { asset_id: "a1", client_id: null, lead_id: "lead", created_at: "2026-12-02T09:00:00Z" },
      { asset_id: "borrada", client_id: "cli", lead_id: null, created_at: "2026-12-03T10:00:00Z" },
    ],
    events: [
      ev({ client_id: "cli", kind: "view", scope: null, quality: null, method: null, created_at: "2026-12-03T09:00:00Z" }),
      ev({ client_id: "cli", scope: "all", quality: "social", method: "zip", asset_ids: ["a1", "a2", "a3"], file_count: 3, created_at: "2026-12-04T10:00:00Z" }),
      ev({ lead_id: "lead", scope: "one", asset_ids: ["a2", "borrada"], file_count: 2 }),
      ev({ lead_id: "lead", scope: "one", asset_ids: ["a2"], file_count: 1, created_at: "2026-12-02T11:00:00Z" }),
    ],
  });

  const ana = s.people.find((p) => p.key === "c:cli")!;
  assert.deepEqual(ana.favorites, ["a1", "a3"], "en el orden de la galería y sin las borradas");
  assert.deepEqual(ana.downloaded, ["a1", "a2", "a3"]);
  assert.deepEqual(ana.downloadedAll, { at: "2026-12-04T10:00:00Z", quality: "social" });
  assert.equal(ana.views, 1);
  assert.equal(ana.lastSeen, "2026-12-04T10:00:00Z");

  const luis = s.people.find((p) => p.key === "l:lead")!;
  assert.deepEqual(luis.downloaded, ["a2"]);
  assert.equal(luis.downloadedAll, null);
  assert.equal(luis.downloads.length, 2);
  assert.equal(luis.downloads[0].created_at, "2026-12-02T11:00:00Z", "historial del más nuevo al más viejo");

  assert.deepEqual(
    s.photos.map((p) => [p.id, p.favorites, p.downloads]),
    [
      ["a1", 2, 1],
      ["a2", 0, 3],
      ["a3", 1, 1],
    ],
  );
  assert.deepEqual(s.totals, { viewers: 3, favoritedPhotos: 2, downloadedFiles: 3, downloadedAll: 1 }, "Zoe se registró: la vio");
  assert.deepEqual(
    s.people.map((p) => p.name),
    ["Ana", "Luis", "Zoe"],
    "por actividad más reciente",
  );
});

test("el cliente que nunca entró no cuenta como visita", () => {
  const s = summarizeGalleryActivity({ assets, people: [people[0]], favorites: [], events: [] });
  assert.equal(s.totals.viewers, 0);
  assert.equal(s.people[0].lastSeen, null);
});

test("galería sin actividad", () => {
  const s = summarizeGalleryActivity({ assets, people: [], favorites: [], events: [] });
  assert.deepEqual(s.totals, { viewers: 0, favoritedPhotos: 0, downloadedFiles: 0, downloadedAll: 0 });
  assert.equal(s.photos.every((p) => p.favorites === 0 && p.downloads === 0), true);
});

test("actividad de alguien que ya no está en la lista solo cuenta por foto", () => {
  const s = summarizeGalleryActivity({
    assets,
    people: [],
    favorites: [{ asset_id: "a2", client_id: null, lead_id: "x", created_at: "2026-12-01T00:00:00Z" }],
    events: [ev({ lead_id: "x", asset_ids: ["a1"], file_count: 1 })],
  });
  assert.equal(s.people.length, 0);
  assert.deepEqual(s.totals, { viewers: 0, favoritedPhotos: 1, downloadedFiles: 1, downloadedAll: 0 });
});
