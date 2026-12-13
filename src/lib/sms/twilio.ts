import "server-only";

// Envío de SMS con Twilio (API REST, sin SDK). Mientras falten las claves,
// smsConfigured() es false y no se envía nada.
//
// Variables de entorno (Vercel → Settings → Environment Variables):
//   TWILIO_ACCOUNT_SID            AC…  (consola de Twilio)
//   TWILIO_AUTH_TOKEN             token de la cuenta (sensible)
//   TWILIO_MESSAGING_SERVICE_SID  MG…  (recomendado: maneja STOP y el remitente)
//   TWILIO_FROM_NUMBER            +1…  (alternativa si no hay Messaging Service)

export function smsConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      (process.env.TWILIO_MESSAGING_SERVICE_SID || process.env.TWILIO_FROM_NUMBER),
  );
}

export type SmsResult = { ok: true; id: string; segments: number | null } | { ok: false; error: string };

export async function sendSms(to: string, body: string): Promise<SmsResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const service = process.env.TWILIO_MESSAGING_SERVICE_SID;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || (!service && !from)) return { ok: false, error: "sms_not_configured" };

  const form = new URLSearchParams({ To: to, Body: body });
  if (service) form.set("MessagingServiceSid", service);
  else if (from) form.set("From", from);

  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as { sid?: string; num_segments?: string; message?: string; code?: number };
    if (!res.ok || !data.sid) {
      return { ok: false, error: `${res.status}${data.code ? ` ${data.code}` : ""}: ${data.message ?? "error"}`.slice(0, 500) };
    }
    const segments = Number(data.num_segments);
    return { ok: true, id: data.sid, segments: Number.isFinite(segments) ? segments : null };
  } catch (err) {
    return { ok: false, error: String((err as Error).message ?? err).slice(0, 500) };
  }
}
