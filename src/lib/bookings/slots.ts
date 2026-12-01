// Generación de horarios en lote (traída de Dopa Booking, AvailabilityManager).
// Función pura: las horas se interpretan en la zona horaria del estudio, nunca
// en la del navegador ni la del servidor. Se prueba con node --test.
import { studioDateTimeToIso } from "./time.ts";

export const MAX_SLOTS_PER_BATCH = 500;

export type SlotRange = { start_time: string; end_time: string };

function minutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function hhmm(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Días del calendario entre dos fechas "YYYY-MM-DD" (incluidas). */
export function dateKeysBetween(startKey: string, endKey: string): string[] {
  const out: string[] = [];
  const [y1, m1, d1] = startKey.split("-").map(Number);
  const [y2, m2, d2] = endKey.split("-").map(Number);
  const end = Date.UTC(y2, m2 - 1, d2);
  for (let t = Date.UTC(y1, m1 - 1, d1); t <= end && out.length <= 400; t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

/** Día de la semana (0 = domingo) de una fecha del calendario. */
export function weekdayOf(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export type BulkInput = {
  startDate: string;
  endDate: string;
  /** 0 = domingo … 6 = sábado */
  weekdays: number[];
  dayStart: string;
  dayEnd: string;
  durationMinutes: number;
  timeZone: string;
};

/**
 * Horarios consecutivos de `durationMinutes` entre dayStart y dayEnd, en los
 * días de la semana elegidos. Un horario que no cabe completo antes de dayEnd
 * no se crea.
 */
export function generateSlots(input: BulkInput): SlotRange[] {
  const duration = Math.round(input.durationMinutes);
  if (!Number.isFinite(duration) || duration < 5 || duration > 24 * 60) return [];
  const from = minutes(input.dayStart);
  const to = minutes(input.dayEnd);
  if (!(to > from)) return [];
  const days = new Set(input.weekdays);
  const out: SlotRange[] = [];
  for (const key of dateKeysBetween(input.startDate, input.endDate)) {
    if (!days.has(weekdayOf(key))) continue;
    for (let t = from; t + duration <= to; t += duration) {
      out.push({
        start_time: studioDateTimeToIso(key, hhmm(t), input.timeZone),
        end_time: studioDateTimeToIso(key, hhmm(t + duration), input.timeZone),
      });
      if (out.length > MAX_SLOTS_PER_BATCH) return out;
    }
  }
  return out;
}
