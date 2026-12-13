// Lectura mínima de un MP4/MOV (ISO BMFF / QuickTime) para saber el códec y la
// resolución de la pista de video sin descargar el archivo completo: se leen
// solo las cabeceras de las cajas de primer nivel y la caja `moov`.
// Puro: sirve en el navegador (Blob.slice) y en el servidor (rangos de R2).

/** Lee `length` bytes desde `offset` (puede devolver menos al final del archivo). */
export type RangeReader = (offset: number, length: number) => Promise<Uint8Array>;

/** Lado largo y lado corto máximos (4K: 3840×2160 o 4096×2160). */
export const MAX_VIDEO_LONG_SIDE = 4096;
export const MAX_VIDEO_SHORT_SIDE = 2160;
/** Un `moov` más grande que esto no es de un video normal. */
const MAX_MOOV_BYTES = 64 * 1024 * 1024;
/** Cajas de primer nivel a recorrer antes de rendirse. */
const MAX_TOP_BOXES = 4096;

export type VideoProbe =
  | { ok: true; codec: string; width: number; height: number }
  | { ok: false; reason: "unreadable" | "no_video" }
  | { ok: false; reason: "codec"; codec: string; fourcc: string }
  | { ok: false; reason: "resolution"; codec: string; width: number; height: number };

const H264 = new Set(["avc1", "avc2", "avc3", "avc4"]);

const CODEC_NAMES: Record<string, string> = {
  avc1: "H.264",
  avc2: "H.264",
  avc3: "H.264",
  avc4: "H.264",
  hvc1: "HEVC (H.265)",
  hev1: "HEVC (H.265)",
  dvh1: "Dolby Vision (HEVC)",
  dvhe: "Dolby Vision (HEVC)",
  apcn: "ProRes",
  apch: "ProRes",
  apcs: "ProRes",
  apco: "ProRes",
  ap4h: "ProRes",
  ap4x: "ProRes",
  aprn: "ProRes RAW",
  aprh: "ProRes RAW",
  av01: "AV1",
  vp08: "VP8",
  vp09: "VP9",
  mp4v: "MPEG-4",
  mjpa: "Motion JPEG",
  mjpb: "Motion JPEG",
  jpeg: "Motion JPEG",
  "dvc ": "DV",
  dvcp: "DV",
  dv5n: "DV",
  dv5p: "DV",
  avdn: "DNxHD",
  AVdn: "DNxHD",
  AVdh: "DNxHR",
  encv: "DRM",
};

/** Nombre legible del códec de un fourcc (p. ej. "hvc1" → "HEVC (H.265)"). */
export function codecName(fourcc: string): string {
  return CODEC_NAMES[fourcc] ?? fourcc.trim();
}

function fourcc(bytes: Uint8Array, at: number): string {
  return String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
}

interface Box {
  type: string;
  /** Inicio del contenido (después de la cabecera). */
  start: number;
  /** Fin de la caja (exclusivo). */
  end: number;
}

/** Cajas hijas dentro de [from, to) de un buffer. */
function children(view: DataView, bytes: Uint8Array, from: number, to: number): Box[] {
  const out: Box[] = [];
  let at = from;
  while (at + 8 <= to) {
    let size = view.getUint32(at);
    const type = fourcc(bytes, at + 4);
    let header = 8;
    if (size === 1) {
      if (at + 16 > to) break;
      size = Number(view.getBigUint64(at + 8));
      header = 16;
    } else if (size === 0) {
      size = to - at;
    }
    if (size < header || at + size > to) break;
    out.push({ type, start: at + header, end: at + size });
    at += size;
  }
  return out;
}

function child(view: DataView, bytes: Uint8Array, box: Box, type: string): Box | undefined {
  return children(view, bytes, box.start, box.end).find((b) => b.type === type);
}

interface Track {
  fourcc: string;
  width: number;
  height: number;
}

/** Pistas de video de un `moov` (contenido de la caja, sin cabecera). */
export function videoTracksFromMoov(moov: Uint8Array): Track[] {
  const view = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);
  const tracks: Track[] = [];
  for (const trak of children(view, moov, 0, moov.byteLength)) {
    if (trak.type !== "trak") continue;
    const mdia = child(view, moov, trak, "mdia");
    if (!mdia) continue;
    const hdlr = child(view, moov, mdia, "hdlr");
    // hdlr: versión/flags (4), pre_defined (4), handler_type (4).
    if (!hdlr || hdlr.start + 12 > hdlr.end || fourcc(moov, hdlr.start + 8) !== "vide") continue;
    const minf = child(view, moov, mdia, "minf");
    const stbl = minf && child(view, moov, minf, "stbl");
    const stsd = stbl && child(view, moov, stbl, "stsd");
    // stsd: versión/flags (4), entry_count (4), y luego la primera entrada.
    if (!stsd || stsd.start + 8 + 36 > stsd.end) continue;
    const entry = stsd.start + 8;
    const code = fourcc(moov, entry + 4);
    // VisualSampleEntry: cabecera (8), reservado (6), data_ref (2),
    // pre_defined/reservado (16), ancho (2), alto (2).
    let width = view.getUint16(entry + 32);
    let height = view.getUint16(entry + 34);
    if (!width || !height) {
      const dims = tkhdSize(view, moov, trak);
      if (dims) ({ width, height } = dims);
    }
    tracks.push({ fourcc: code, width, height });
  }
  return tracks;
}

/** Tamaño de presentación de la pista (16.16 en tkhd). */
function tkhdSize(view: DataView, bytes: Uint8Array, trak: Box): { width: number; height: number } | null {
  const tkhd = child(view, bytes, trak, "tkhd");
  if (!tkhd) return null;
  const at = tkhd.start + (bytes[tkhd.start] === 1 ? 88 : 76);
  if (at + 8 > tkhd.end) return null;
  return { width: view.getUint32(at) >>> 16, height: view.getUint32(at + 4) >>> 16 };
}

/** Decide si una pista cumple: H.264 y como máximo 4K. */
export function judgeTracks(tracks: Track[]): VideoProbe {
  if (tracks.length === 0) return { ok: false, reason: "no_video" };
  // La pista principal: la de mayor resolución.
  const main = [...tracks].sort((a, b) => b.width * b.height - a.width * a.height)[0];
  const codec = codecName(main.fourcc);
  const bad = tracks.find((t) => !H264.has(t.fourcc));
  if (bad) return { ok: false, reason: "codec", codec: codecName(bad.fourcc), fourcc: bad.fourcc };
  const long = Math.max(main.width, main.height);
  const short = Math.min(main.width, main.height);
  if (long > MAX_VIDEO_LONG_SIDE || short > MAX_VIDEO_SHORT_SIDE) {
    return { ok: false, reason: "resolution", codec, width: main.width, height: main.height };
  }
  return { ok: true, codec, width: main.width, height: main.height };
}

/**
 * Busca la caja `moov` recorriendo solo las cabeceras de primer nivel (el
 * `mdat` puede ir antes o después) y la lee completa.
 */
export async function readMoov(read: RangeReader, size: number): Promise<Uint8Array | null> {
  let at = 0;
  for (let i = 0; i < MAX_TOP_BOXES && at + 8 <= size; i++) {
    const head = await read(at, 16);
    if (head.byteLength < 8) return null;
    const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
    let boxSize = view.getUint32(0);
    const type = fourcc(head, 4);
    let header = 8;
    if (boxSize === 1) {
      if (head.byteLength < 16) return null;
      boxSize = Number(view.getBigUint64(8));
      header = 16;
    } else if (boxSize === 0) {
      boxSize = size - at;
    }
    if (boxSize < header) return null;
    if (type === "moov") {
      const length = Math.min(boxSize, size - at) - header;
      if (length <= 0 || length > MAX_MOOV_BYTES) return null;
      const body = await read(at + header, length);
      return body.byteLength === length ? body : null;
    }
    at += boxSize;
  }
  return null;
}

/** Revisa un MP4/MOV: códec H.264 y resolución hasta 4K. */
export async function probeVideo(read: RangeReader, size: number): Promise<VideoProbe> {
  try {
    const moov = await readMoov(read, size);
    if (!moov) return { ok: false, reason: "unreadable" };
    return judgeTracks(videoTracksFromMoov(moov));
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}

/** Lector de rangos para un archivo del navegador. */
export function blobReader(blob: Blob): RangeReader {
  return async (offset, length) => new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer());
}
