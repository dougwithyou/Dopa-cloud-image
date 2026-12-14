import { test } from "node:test";
import assert from "node:assert/strict";
import { paymentDue, paymentReminderText, sessionReminderText, smsIncluded, toE164 } from "./reminders.ts";

test("teléfonos a formato internacional según el país del estudio", () => {
  assert.equal(toE164("+57 300 123 4567", "America/New_York"), "+573001234567");
  assert.equal(toE164("0057 300 123 4567", "America/New_York"), "+573001234567");
  assert.equal(toE164("300 123 4567", "America/Bogota"), "+573001234567");
  assert.equal(toE164("57 300 123 4567", "America/Bogota"), "+573001234567");
  assert.equal(toE164("(555) 555-1234", "America/New_York"), "+15555551234");
  assert.equal(toE164("1-555-555-1234", "America/Chicago"), "+15555551234");
  assert.equal(toE164("55 1234 5678", "America/Mexico_City"), "+525512345678");
  // Sin "+" y en un país que no se conoce: no se adivina.
  assert.equal(toE164("612345678", "Asia/Tokyo"), null);
  assert.equal(toE164("12345", "America/New_York"), null);
  assert.equal(toE164("", "America/Bogota"), null);
  assert.equal(toE164(null, "America/Bogota"), null);
});

test("solo planes pagos con la suscripción al día y el aviso encendido", () => {
  const base = { plan: "entry" as const, subscription_status: "active", sms_reminders_enabled: true };
  assert.equal(smsIncluded(base), true);
  assert.equal(smsIncluded({ ...base, plan: "high" }), true);
  assert.equal(smsIncluded({ ...base, plan: "free" }), false);
  assert.equal(smsIncluded({ ...base, subscription_status: "trialing" }), true);
  assert.equal(smsIncluded({ ...base, subscription_status: "canceled" }), false);
  assert.equal(smsIncluded({ ...base, subscription_status: "past_due" }), false);
  assert.equal(smsIncluded({ ...base, sms_reminders_enabled: false }), false);
});

test("textos cortos en el idioma del cliente, con STOP", () => {
  const es = sessionReminderText({ lang: "es", studio: "Hi Dopa Studio", when: "sábado 19 dic, 10:00 a. m.", place: "Parque", url: "https://x.co/r/1" });
  assert.match(es, /^Hi Dopa Studio: te recordamos tu sesión el sábado 19 dic, 10:00 a\. m\. en Parque\./);
  assert.match(es, /STOP/);
  const en = sessionReminderText({ lang: "en", studio: "Luna", when: "Sat, Dec 19, 10:00 AM" });
  assert.equal(en, "Luna: reminder of your session on Sat, Dec 19, 10:00 AM. Reply STOP to opt out.");
  const pay = paymentReminderText({ lang: "es", studio: "Luna", amount: "$150.00", due: "20 dic 2026", url: "https://x.co/f/t" });
  assert.match(pay, /tu pago de \$150\.00 vence el 20 dic 2026\. Paga aquí: https:\/\/x\.co\/f\/t/);
  assert.ok(es.length <= 320 && pay.length <= 320);
});

test("recordatorio de pago: vence hoy, mañana o pasado en la fecha del estudio", () => {
  // 03:00 UTC del 14 = noche del 13 en Bogotá.
  const now = new Date("2026-12-14T03:00:00Z");
  assert.equal(paymentDue("2026-12-13", now, "America/Bogota"), true);
  assert.equal(paymentDue("2026-12-15", now, "America/Bogota"), true);
  assert.equal(paymentDue("2026-12-16", now, "America/Bogota"), false);
  assert.equal(paymentDue("2026-12-12", now, "America/Bogota"), false);
  assert.equal(paymentDue(null, now, "America/Bogota"), false);
});
