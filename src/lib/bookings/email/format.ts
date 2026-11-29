import type { BookingLocale as Locale } from "@/types/database";
import { DEFAULT_TIMEZONE, formatSlotDateTime as formatInZone } from "@/lib/bookings/time";

// Zona horaria del estudio para las plantillas. Las plantillas se arman de forma
// síncrona dentro de withStudioTimeZone(), así que no se mezcla entre peticiones.
let currentTimeZone = DEFAULT_TIMEZONE;

export function withStudioTimeZone<T>(timeZone: string | null | undefined, build: () => T): T {
  const previous = currentTimeZone;
  currentTimeZone = timeZone || DEFAULT_TIMEZONE;
  try {
    return build();
  } finally {
    currentTimeZone = previous;
  }
}

export function formatSlotDateTime(startTimeIso: string, locale: Locale): string {
  return formatInZone(startTimeIso, locale, currentTimeZone);
}

export function formatCurrency(amountCents: number, currency: string, locale: Locale): string {
  return new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountCents / 100);
}

export function resolveLocale(locale: string | null | undefined): Locale {
  return locale === "es" ? "es" : "en";
}
