import "server-only";
import { clientIp } from "@/lib/security/rate-limit";

/*
 * Captcha invisible de Cloudflare Turnstile. Mientras no existan las claves
 * (TURNSTILE_SECRET_KEY y NEXT_PUBLIC_TURNSTILE_SITE_KEY) no se pide nada.
 * Con las claves puestas, un formulario sin token válido se rechaza. Si
 * Cloudflare no responde, deja pasar (los límites de intentos siguen activos).
 */

export const TURNSTILE_FIELD = "cf-turnstile-response";

export function turnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export async function passesTurnstile(token: unknown, h: Headers): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  if (typeof token !== "string" || !token || token.length > 4096) return false;
  try {
    const form = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
    const ip = clientIp(h);
    if (ip !== "unknown") form.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) console.warn("[turnstile] rechazado", (data["error-codes"] ?? []).join(","));
    return data.success === true;
  } catch (err) {
    console.error("[turnstile] sin respuesta", err instanceof Error ? err.message : err);
    return true;
  }
}

/** Mensaje para el usuario cuando no pasó la comprobación. */
export function captchaText(locale: string): string {
  return locale === "en"
    ? "We couldn't verify you're not a robot. Please try again."
    : "No pudimos comprobar que no eres un robot. Inténtalo de nuevo.";
}
