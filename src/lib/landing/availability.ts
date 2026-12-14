// Resumen de los horarios libres de una página de reserva para mostrarlos en
// su portada (fechas, horas, calendario o cupos, según la plantilla).
// Funciones puras: el servidor trae los horarios y aquí se agrupan por día en
// la zona horaria del estudio. Se prueba con node --test.

import { formatStudioTime, studioDateKey } from "../bookings/time.ts";

export type FreeSlot = { id: string; location_id: string; start_time: string };

export type OpenSlot = { id: string; locationId: string; time: string };
export type OpenDay = {
  /** YYYY-MM-DD en la zona del estudio. */
  key: string;
  /** "SÁB" / "SAT" */
  weekday: string;
  day: number;
  /** "sábado 21" / "Saturday 21" */
  label: string;
  /** "21 de junio" / "June 21" */
  long: string;
  slots: OpenSlot[];
};
export type OpenMonth = {
  /** "Junio" / "June" */
  label: string;
  /** Huecos antes del día 1 (semana que empieza en domingo). */
  lead: number;
  days: number;
  /** Prefijo YYYY-MM- para armar las claves de cada día. */
  prefix: string;
};
export type Availability = { days: OpenDay[]; totalFree: number; month: OpenMonth | null };

const intl = (locale: string) => (locale === "es" ? "es-US" : "en-US");
const noonUtc = (key: string) => new Date(`${key}T12:00:00Z`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Agrupa los horarios libres por día (máx. `maxDays` días) y arma el mes del primero. */
export function summarizeAvailability(slots: FreeSlot[], locale: string, tz: string | null | undefined, maxDays = 31): Availability {
  const sorted = [...slots].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const byDay = new Map<string, OpenSlot[]>();
  for (const s of sorted) {
    const key = studioDateKey(s.start_time, tz);
    const list = byDay.get(key) ?? [];
    list.push({ id: s.id, locationId: s.location_id, time: formatStudioTime(s.start_time, locale, tz) });
    byDay.set(key, list);
  }
  const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl(locale), { ...opts, timeZone: "UTC" });
  const wd = fmt({ weekday: "short" });
  const wdLong = fmt({ weekday: "long" });
  const long = fmt({ day: "numeric", month: "long" });
  const days: OpenDay[] = [...byDay.entries()].slice(0, maxDays).map(([key, list]) => {
    const d = noonUtc(key);
    const day = Number(key.slice(8, 10));
    return {
      key,
      weekday: wd.format(d).replace(".", "").toUpperCase(),
      day,
      label: `${wdLong.format(d)} ${day}`,
      long: long.format(d),
      slots: list,
    };
  });

  let month: OpenMonth | null = null;
  if (days.length) {
    const [y, m] = days[0].key.split("-").map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1, 12));
    month = {
      label: cap(fmt({ month: "long" }).format(first)),
      lead: first.getUTCDay(),
      days: new Date(Date.UTC(y, m, 0, 12)).getUTCDate(),
      prefix: days[0].key.slice(0, 8),
    };
  }
  return { days, totalFree: slots.length, month };
}

/** Enlace al flujo de reserva con la fecha (y la hora) ya elegidas. */
export function bookingDeepLink(bookHref: string, pick: { locationId: string; date: string; slotId?: string }): string {
  const params = new URLSearchParams({ location: pick.locationId, date: pick.date });
  if (pick.slotId) params.set("slot", pick.slotId);
  return `${bookHref}${bookHref.includes("?") ? "&" : "?"}${params.toString()}`;
}
