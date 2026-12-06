// Estadísticas de una galería para el fotógrafo: favoritas y descargas por
// persona y por foto. Funciones puras (sin imports), probadas con node.

export type StatsPerson = { key: string; kind: "client" | "lead"; name: string; email: string | null; registeredAt?: string | null };
export type StatsAsset = { id: string; file_name: string };
export type StatsFavorite = { asset_id: string; client_id: string | null; lead_id: string | null; created_at: string };
export type StatsEvent = {
  client_id: string | null;
  lead_id: string | null;
  kind: "view" | "download";
  scope: "all" | "favorites" | "one" | null;
  quality: "print" | "social" | null;
  method: "zip" | "files" | "photos" | null;
  asset_ids: string[];
  file_count: number;
  created_at: string;
};

export type PersonStats = StatsPerson & {
  views: number;
  lastSeen: string | null;
  /** Favoritas que siguen en la galería, en el orden de la galería. */
  favorites: string[];
  /** Archivos distintos descargados que siguen en la galería. */
  downloaded: string[];
  /** Última vez que usó "Descargar todo". */
  downloadedAll: { at: string; quality: "print" | "social" } | null;
  downloads: StatsEvent[];
};

export type PhotoStats = StatsAsset & { favorites: number; downloads: number };

export type GalleryStats = {
  totals: { viewers: number; favoritedPhotos: number; downloadedFiles: number; downloadedAll: number };
  people: PersonStats[];
  photos: PhotoStats[];
};

export function personKey(row: { client_id: string | null; lead_id: string | null }): string {
  return row.client_id ? `c:${row.client_id}` : `l:${row.lead_id}`;
}

const latest = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);

export function summarizeGalleryActivity(input: {
  assets: StatsAsset[];
  people: StatsPerson[];
  favorites: StatsFavorite[];
  events: StatsEvent[];
}): GalleryStats {
  const order = new Map(input.assets.map((a, i) => [a.id, i]));
  const byOrder = (ids: Iterable<string>) => [...new Set(ids)].filter((id) => order.has(id)).sort((a, b) => order.get(a)! - order.get(b)!);

  const people = new Map<string, PersonStats>();
  const ensure = (key: string): PersonStats | null => people.get(key) ?? null;
  for (const p of input.people) {
    // Un visitante del enlace entró al registrarse (también antes de que existieran las visitas).
    people.set(p.key, { ...p, views: 0, lastSeen: p.registeredAt ?? null, favorites: [], downloaded: [], downloadedAll: null, downloads: [] });
  }

  const favCount = new Map<string, number>();
  const favsByPerson = new Map<string, string[]>();
  for (const f of input.favorites) {
    if (!order.has(f.asset_id)) continue;
    favCount.set(f.asset_id, (favCount.get(f.asset_id) ?? 0) + 1);
    const key = personKey(f);
    favsByPerson.set(key, [...(favsByPerson.get(key) ?? []), f.asset_id]);
    const p = ensure(key);
    if (p) p.lastSeen = latest(p.lastSeen, f.created_at);
  }

  const dlCount = new Map<string, number>();
  const dlByPerson = new Map<string, string[]>();
  const events = [...input.events].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  for (const e of events) {
    const p = ensure(personKey(e));
    if (e.kind === "view") {
      if (p) {
        p.views++;
        p.lastSeen = latest(p.lastSeen, e.created_at);
      }
      continue;
    }
    for (const id of new Set(e.asset_ids)) if (order.has(id)) dlCount.set(id, (dlCount.get(id) ?? 0) + 1);
    if (!p) continue;
    p.lastSeen = latest(p.lastSeen, e.created_at);
    p.downloads.push(e);
    dlByPerson.set(p.key, [...(dlByPerson.get(p.key) ?? []), ...e.asset_ids]);
    if (e.scope === "all" && !p.downloadedAll) p.downloadedAll = { at: e.created_at, quality: e.quality ?? "print" };
  }

  for (const p of people.values()) {
    p.favorites = byOrder(favsByPerson.get(p.key) ?? []);
    p.downloaded = byOrder(dlByPerson.get(p.key) ?? []);
  }

  const list = [...people.values()].sort((a, b) => {
    const x = a.lastSeen ?? "";
    const y = b.lastSeen ?? "";
    return x === y ? a.name.localeCompare(b.name) : x < y ? 1 : -1;
  });

  const photos = input.assets.map((a) => ({ ...a, favorites: favCount.get(a.id) ?? 0, downloads: dlCount.get(a.id) ?? 0 }));

  return {
    totals: {
      viewers: list.filter((p) => p.lastSeen).length,
      favoritedPhotos: photos.filter((p) => p.favorites > 0).length,
      downloadedFiles: photos.filter((p) => p.downloads > 0).length,
      downloadedAll: list.filter((p) => p.downloadedAll).length,
    },
    people: list,
    photos,
  };
}
