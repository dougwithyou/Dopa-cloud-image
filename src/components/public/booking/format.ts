// Formato de fechas del flujo de reserva, siempre en la zona del estudio.
// La zona se fija una vez por página (un solo estudio por página) con
// setStudioTimeZone() antes de mostrar horarios.
import { DEFAULT_TIMEZONE, safeTimeZone, studioDateKey } from "@/lib/bookings/time";

let studioTz = DEFAULT_TIMEZONE;

export function setStudioTimeZone(tz: string | null | undefined): void {
  studioTz = safeTimeZone(tz);
}

export function getStudioTimeZone(): string {
  return studioTz;
}

/** Día del estudio para agrupar horarios. */
export function dateKey(iso: string): string {
  return studioDateKey(iso, studioTz);
}

export function formatDateLabel(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-US" : "en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: studioTz,
  }).format(new Date(iso));
}

export function formatTimeLabel(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: studioTz }).format(new Date(iso));
}

export function formatDateTimeLabel(iso: string, locale: string): string {
  return `${formatDateLabel(iso, locale)} · ${formatTimeLabel(iso)}`;
}
