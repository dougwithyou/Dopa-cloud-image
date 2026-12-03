/**
 * Fecha de publicación de los posts del feed. Es la fecha "de pared" de la
 * marca (sin zona horaria): "2026-12-24" y, opcionalmente, "10:30".
 * Funciones puras, para el panel y para la vista del cliente.
 */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export interface PostSchedule {
  date: string | null;
  time: string | null;
}

/** Valida lo que llega del formulario. Hora sin fecha se descarta. Null si es inválido. */
export function parseSchedule(date: unknown, time: unknown): PostSchedule | null {
  const d = typeof date === "string" ? date.trim() : "";
  const t = typeof time === "string" ? time.trim() : "";
  if (!d) return { date: null, time: null };
  if (!DATE_RE.test(d) || !isRealDate(d)) return null;
  if (!t) return { date: d, time: null };
  if (!TIME_RE.test(t)) return null;
  return { date: d, time: t.slice(0, 5) };
}

function isRealDate(d: string): boolean {
  const [y, m, day] = d.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day;
}

/** "HH:MM" a partir de lo que guarda Postgres ("10:30:00"). */
export function shortTime(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : "";
}

function utcDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

/** "mié 24 dic · 10:30" / "Wed, Dec 24 · 10:30". */
export function formatSchedule(date: string, time: string | null | undefined, intlLocale: string): string {
  const day = new Intl.DateTimeFormat(intlLocale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(utcDate(date));
  const t = shortTime(time);
  if (!t) return day;
  const [h, min] = t.split(":").map(Number);
  const clock = new Intl.DateTimeFormat(intlLocale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, 0, 1, h, min)),
  );
  return `${day} · ${clock}`;
}

/** Clave de mes "YYYY-MM". */
export function monthKey(date: string): string {
  return date.slice(0, 7);
}

/** Mes siguiente o anterior de una clave "YYYY-MM". */
export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Nombre del mes: "diciembre de 2026" / "December 2026". */
export function monthLabel(key: string, intlLocale: string): string {
  return new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric", timeZone: "UTC" }).format(utcDate(`${key}-01`));
}

/** Iniciales de los días, empezando en lunes. */
export function weekdayLabels(intlLocale: string): string[] {
  // 2024-01-01 fue lunes.
  return Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(intlLocale, { weekday: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i, 12))),
  );
}

export interface CalendarDay<T> {
  /** "YYYY-MM-DD", o null para las casillas de relleno. */
  date: string | null;
  day: number | null;
  items: T[];
}

/**
 * Casillas de un mes (semanas de lunes a domingo) con los elementos de cada
 * día, ordenados por hora (los que no tienen hora van al final del día).
 */
export function buildMonth<T extends { date: string | null; time?: string | null }>(key: string, items: T[]): CalendarDay<T>[] {
  const [y, m] = key.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // lunes = 0
  const cells: CalendarDay<T>[] = Array.from({ length: lead }, () => ({ date: null, day: null, items: [] }));
  for (let d = 1; d <= days; d++) {
    const date = `${key}-${String(d).padStart(2, "0")}`;
    const dayItems = items
      .filter((it) => it.date === date)
      .sort((a, b) => (shortTime(a.time) || "99").localeCompare(shortTime(b.time) || "99"));
    cells.push({ date, day: d, items: dayItems });
  }
  while (cells.length % 7 !== 0) cells.push({ date: null, day: null, items: [] });
  return cells;
}

/** Mes que se abre primero: el del próximo post desde hoy; si no hay, el del último. */
export function initialMonth(dates: string[], today: string): string {
  const sorted = [...dates].sort();
  const next = sorted.find((d) => d >= today);
  return monthKey(next ?? sorted[sorted.length - 1] ?? today);
}

/** Fecha local de hoy "YYYY-MM-DD". */
export function todayLocal(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
