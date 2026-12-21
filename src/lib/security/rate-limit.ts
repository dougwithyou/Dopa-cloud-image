import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getLocale } from "@/i18n/server";

/*
 * Límite de intentos por IP en formularios y pagos públicos. Cada grupo
 * ("contact", "booking-hold"...) tiene sus ventanas: [intentos, segundos].
 * La IP se guarda como hash. Si la base de datos falla, deja pasar (un
 * problema nuestro no debe frenar a un cliente real) y lo deja en el registro.
 */

export type Window = readonly [limit: number, seconds: number];

const MIN = 60;
const HOUR = 3600;
const DAY = 86_400;

export const LIMITS = {
  contact: [[5, 10 * MIN], [20, DAY]],
  questionnaire: [[10, 10 * MIN], [40, DAY]],
  "session-request": [[5, 10 * MIN], [20, DAY]],
  "booking-hold": [[10, 10 * MIN], [40, DAY]],
  checkout: [[10, 10 * MIN], [40, DAY]],
  "discount-preview": [[30, 10 * MIN]],
  "contract-sign": [[10, 10 * MIN]],
  "gallery-gate": [[10, 10 * MIN], [60, DAY]],
  waitlist: [[5, 10 * MIN], [20, DAY]],
  ambassador: [[5, 10 * MIN], [10, DAY]],
  login: [[10, 10 * MIN], [50, DAY]],
  signup: [[5, HOUR], [20, DAY]],
  "password-reset": [[5, HOUR]],
  // Códigos de la verificación en dos pasos (al entrar y al activarla).
  mfa: [[8, 10 * MIN], [40, DAY]],
} as const satisfies Record<string, readonly Window[]>;

export type LimitBucket = keyof typeof LIMITS;

/** IP del cliente según Vercel (x-real-ip, o la primera de x-forwarded-for). */
export function clientIp(h: Headers): string {
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || "unknown";
}

export function ipKey(ip: string): string {
  const salt = process.env.SHARE_SECRET ?? "";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 40);
}

/** true si el intento está dentro del límite (y lo cuenta). */
export async function allowAttempt(bucket: LimitBucket, h: Headers): Promise<boolean> {
  const key = ipKey(clientIp(h));
  try {
    const db = createAdminClient();
    const results = await Promise.all(
      LIMITS[bucket].map(([limit, seconds]) =>
        db.rpc("rate_limit_hit", { p_bucket: `${bucket}:${seconds}`, p_key: key, p_limit: limit, p_window_seconds: seconds }),
      ),
    );
    for (const r of results) {
      if (r.error) throw r.error;
      if (r.data === false) {
        console.warn(`[rate-limit] ${bucket} bloqueado`);
        return false;
      }
    }
    return true;
  } catch (err) {
    console.error("[rate-limit]", bucket, err instanceof Error ? err.message : err);
    return true;
  }
}

/** Para rutas de la API: una respuesta 429 si se pasó del límite, o null. */
export async function limitRequest(bucket: LimitBucket, req: Request): Promise<NextResponse | null> {
  if (await allowAttempt(bucket, req.headers)) return null;
  return NextResponse.json({ error: "too_many" }, { status: 429, headers: { "Retry-After": "600" } });
}

/** Para server actions: true si se pasó del límite. */
export async function overLimit(bucket: LimitBucket): Promise<boolean> {
  return !(await allowAttempt(bucket, await headers()));
}

/** Mensaje para el usuario cuando se pasó del límite. */
export async function tooManyText(): Promise<string> {
  return (await getLocale()) === "en"
    ? "Too many attempts. Please wait a few minutes and try again."
    : "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.";
}
