// Fechas y horas en la zona horaria de cada estudio (creators.timezone).
// Sin dependencias: usa Intl. Se prueba con node --test.
//
// Regla de Dopa Booking que se conserva: un horario siempre se muestra en la
// hora del estudio, nunca en la del dispositivo del cliente ni en la del
// servidor (UTC). Así el cliente que reserva "10:00" ve 10:00 en todos lados.

export const DEFAULT_TIMEZONE = "America/New_York";

export function safeTimeZone(tz: string | null | undefined): string {
  if (!tz) return DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

function intlLocale(locale: string): string {
  return locale === "es" ? "es-US" : "en-US";
}

/** "Saturday, November 14, 2026 at 2:00 PM" / "sábado, 14 de noviembre de 2026, 2:00 p. m." */
export function formatSlotDateTime(iso: string, locale: string, tz: string | null | undefined): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: safeTimeZone(tz),
  }).format(new Date(iso));
}

/** "Nov 14, 2026" */
export function formatStudioDate(iso: string, locale: string, tz: string | null | undefined): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    dateStyle: "medium",
    timeZone: safeTimeZone(tz),
  }).format(new Date(iso));
}

/** "2:00 PM" */
export function formatStudioTime(iso: string, locale: string, tz: string | null | undefined): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    timeZone: safeTimeZone(tz),
  }).format(new Date(iso));
}

type Parts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function zonedParts(date: Date, tz: string): Parts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute"), second: get("second") };
}

/** Día del calendario en la zona del estudio: "2026-11-14". */
export function studioDateKey(iso: string | Date, tz: string | null | undefined): string {
  const p = zonedParts(typeof iso === "string" ? new Date(iso) : iso, safeTimeZone(tz));
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** Diferencia (ms) entre la hora de pared en `tz` y UTC en ese instante. */
function offsetMs(date: Date, tz: string): number {
  const p = zonedParts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Convierte una fecha y hora de pared del estudio ("2026-11-14", "10:00") a ISO
 * UTC. Respeta el cambio de horario (DST): calcula el desfase dos veces.
 */
export function studioDateTimeToIso(dateKey: string, time: string, tz: string | null | undefined): string {
  const zone = safeTimeZone(tz);
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  if (![y, m, d, hh, mm].every(Number.isFinite)) throw new Error("Fecha u hora inválida");
  const wall = Date.UTC(y, m - 1, d, hh, mm, 0);
  let guess = wall - offsetMs(new Date(wall), zone);
  guess = wall - offsetMs(new Date(guess), zone);
  return new Date(guess).toISOString();
}
