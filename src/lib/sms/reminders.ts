// Recordatorios por SMS: a quién, cuándo y qué texto. Puro (sin red ni base de
// datos) para poder probarlo con node --test.

import { limitsFor, type PlanTier } from "../plans.ts";

/** Prefijo de país por zona horaria del estudio, para teléfonos sin "+". */
const TZ_COUNTRY: Record<string, string> = {
  "America/Bogota": "57",
  "America/Mexico_City": "52",
  "America/Monterrey": "52",
  "America/Cancun": "52",
  "America/Tijuana": "52",
  "America/Lima": "51",
  "America/Santiago": "56",
  "America/Argentina/Buenos_Aires": "54",
  "America/Buenos_Aires": "54",
  "America/Caracas": "58",
  "America/Guayaquil": "593",
  "America/Panama": "507",
  "America/Costa_Rica": "506",
  "America/Guatemala": "502",
  "America/El_Salvador": "503",
  "America/Tegucigalpa": "504",
  "America/Managua": "505",
  "America/Montevideo": "598",
  "America/Asuncion": "595",
  "America/La_Paz": "591",
  "America/Sao_Paulo": "55",
  "Europe/Madrid": "34",
};

/** Zonas del plan de numeración de Norteamérica (+1). */
function isNanpZone(tz: string): boolean {
  if (tz in TZ_COUNTRY) return false;
  return (
    tz.startsWith("US/") ||
    tz.startsWith("Canada/") ||
    tz === "Pacific/Honolulu" ||
    ["America/Puerto_Rico", "America/Santo_Domingo"].includes(tz) ||
    (tz.startsWith("America/") && !tz.startsWith("America/Argentina"))
  );
}

/**
 * Teléfono en formato internacional (+573001234567), o null si no se puede
 * saber el país con seguridad. Sin "+", se usa el país de la zona horaria
 * del estudio.
 */
export function toE164(raw: string | null | undefined, studioTimeZone: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  let full: string;
  if (trimmed.startsWith("+")) full = digits;
  else if (digits.startsWith("00")) full = digits.slice(2);
  else if (studioTimeZone in TZ_COUNTRY) {
    const cc = TZ_COUNTRY[studioTimeZone];
    full = digits.startsWith(cc) && digits.length > 10 ? digits : cc + digits.replace(/^0+/, "");
  } else if (isNanpZone(studioTimeZone)) {
    if (digits.length === 10) full = `1${digits}`;
    else if (digits.length === 11 && digits.startsWith("1")) full = digits;
    else return null;
  } else return null;
  // E.164: hasta 15 dígitos; menos de 8 no es un móvil real.
  if (full.length < 8 || full.length > 15 || full.startsWith("0")) return null;
  return `+${full}`;
}

/** ¿El plan y la suscripción incluyen los SMS? (los paga Hi Dopa Cloud). */
export function smsIncluded(creator: { plan: PlanTier; subscription_status: string; sms_reminders_enabled: boolean }): boolean {
  if (!creator.sms_reminders_enabled) return false;
  if (!limitsFor(creator.plan).smsReminders) return false;
  return creator.subscription_status === "active" || creator.subscription_status === "trialing";
}

/** Ventana del recordatorio de sesión: la sesión empieza entre 12 y 36 h desde ahora. */
export const SESSION_WINDOW_MIN_MS = 12 * 3600_000;
export const SESSION_WINDOW_MAX_MS = 36 * 3600_000;

/** Factura por vencer: vence hoy, mañana o pasado (fecha del estudio). */
export const PAYMENT_DAYS_AHEAD = 2;

type Lang = "en" | "es";

function clip(s: string, max: number): string {
  const clean = s.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/** Texto del recordatorio de la sesión (corto: 1–2 segmentos). */
export function sessionReminderText(p: {
  lang: Lang;
  studio: string;
  when: string;
  place?: string | null;
  url?: string | null;
}): string {
  const studio = clip(p.studio, 40);
  const place = p.place ? clip(p.place, 60) : null;
  if (p.lang === "en") {
    return [
      `${studio}: reminder of your session on ${p.when}${place ? ` at ${place}` : ""}.`,
      p.url ? `Details: ${p.url}` : null,
      "Reply STOP to opt out.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  return [
    `${studio}: te recordamos tu sesión el ${p.when}${place ? ` en ${place}` : ""}.`,
    p.url ? `Detalles: ${p.url}` : null,
    "Responde STOP para no recibir más.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Texto del recordatorio de pago de una factura. */
export function paymentReminderText(p: { lang: Lang; studio: string; amount: string; due: string; url: string }): string {
  const studio = clip(p.studio, 40);
  if (p.lang === "en") {
    return `${studio}: your payment of ${p.amount} is due ${p.due}. Pay here: ${p.url} Reply STOP to opt out.`;
  }
  return `${studio}: tu pago de ${p.amount} vence el ${p.due}. Paga aquí: ${p.url} Responde STOP para no recibir más.`;
}

/** Fecha (YYYY-MM-DD) en la zona del estudio. */
export function studioDate(date: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** ¿Una factura con esta fecha de vencimiento toca recordarla hoy? */
export function paymentDue(dueDate: string | null, now: Date, tz: string): boolean {
  if (!dueDate) return false;
  const today = studioDate(now, tz);
  const limit = studioDate(new Date(now.getTime() + PAYMENT_DAYS_AHEAD * 86_400_000), tz);
  return dueDate >= today && dueDate <= limit;
}
