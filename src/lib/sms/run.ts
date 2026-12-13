import "server-only";
import type { BookingLocale, CreatorRow } from "@/types/database";
import { asLocale, bookingsDb, type AdminDb } from "@/lib/bookings/server";
import { formatSlotDateTime, formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { formatCents } from "@/lib/format-money";
import { bookingConfirmationUrl, invoicePayUrl } from "@/lib/bookings/urls";
import { studioLinks } from "@/lib/domains/urls";
import {
  paymentDue,
  paymentReminderText,
  sessionReminderText,
  SESSION_WINDOW_MAX_MS,
  SESSION_WINDOW_MIN_MS,
  smsIncluded,
  toE164,
} from "@/lib/sms/reminders";
import { sendSms, smsConfigured } from "@/lib/sms/twilio";

const BATCH = 300;

type Studio = Pick<
  CreatorRow,
  "id" | "business_name" | "plan" | "subscription_status" | "sms_reminders_enabled" | "timezone" | "locale" | "booking_slug"
>;

export interface SmsRunSummary {
  configured: boolean;
  sessionSent: number;
  paymentSent: number;
  failed: number;
  skipped: number;
}

async function loadStudios(db: AdminDb, ids: string[]): Promise<Map<string, Studio>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await db
    .from("creators")
    .select("id, business_name, plan, subscription_status, sms_reminders_enabled, timezone, locale, booking_slug")
    .in("id", [...new Set(ids)]);
  if (error) throw error;
  return new Map((data ?? []).map((c) => [c.id, c as Studio]));
}

async function loadPhones(db: AdminDb, ids: (string | null)[]): Promise<Map<string, string | null>> {
  const list = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (list.length === 0) return new Map();
  const { data, error } = await db.from("customers").select("id, phone").in("id", list);
  if (error) throw error;
  return new Map((data ?? []).map((c) => [c.id, c.phone]));
}

async function deliver(
  db: AdminDb,
  entry: { creatorId: string; kind: "session_reminder" | "payment_reminder"; bookingId?: string; invoiceId?: string; to: string; body: string },
): Promise<boolean> {
  const result = await sendSms(entry.to, entry.body);
  const { error } = await db.from("sms_messages").insert({
    creator_id: entry.creatorId,
    kind: entry.kind,
    booking_id: entry.bookingId ?? null,
    invoice_id: entry.invoiceId ?? null,
    to_phone: entry.to,
    body: entry.body.slice(0, 640),
    status: result.ok ? "sent" : "failed",
    provider_id: result.ok ? result.id : null,
    segments: result.ok ? result.segments : null,
    error: result.ok ? null : result.error,
  });
  if (error) console.error("[sms] registro", error);
  if (!result.ok) console.error("[sms] envío", entry.kind, result.error);
  return result.ok;
}

/** Recordatorio de la sesión: reservas confirmadas que empiezan en 12–36 h. */
async function sessionReminders(db: AdminDb, now: Date, sum: SmsRunSummary): Promise<void> {
  const { data: slots, error } = await db
    .from("availability_slots")
    .select("id, start_time, location_id")
    .gte("start_time", new Date(now.getTime() + SESSION_WINDOW_MIN_MS).toISOString())
    .lt("start_time", new Date(now.getTime() + SESSION_WINDOW_MAX_MS).toISOString())
    .limit(BATCH);
  if (error) throw error;
  if (!slots?.length) return;
  const slotById = new Map(slots.map((s) => [s.id, s]));

  const { data: bookings, error: bErr } = await db
    .from("bookings")
    .select("id, creator_id, customer_id, slot_id, location_id, locale")
    .in("slot_id", [...slotById.keys()])
    .eq("status", "confirmed")
    .is("session_sms_sent_at", null)
    .is("cancelled_at", null)
    .limit(BATCH);
  if (bErr) throw bErr;
  if (!bookings?.length) return;

  const [studios, phones] = await Promise.all([
    loadStudios(db, bookings.map((b) => b.creator_id)),
    loadPhones(db, bookings.map((b) => b.customer_id)),
  ]);
  const locationIds = [...new Set(bookings.map((b) => b.location_id ?? slotById.get(b.slot_id!)?.location_id).filter(Boolean))] as string[];
  const { data: locations } = locationIds.length
    ? await db.from("locations").select("id, name").in("id", locationIds)
    : { data: [] as { id: string; name: string }[] };
  const placeById = new Map((locations ?? []).map((l) => [l.id, l.name]));

  for (const b of bookings) {
    const studio = studios.get(b.creator_id);
    const slot = b.slot_id ? slotById.get(b.slot_id) : undefined;
    const tz = safeTimeZone(studio?.timezone);
    const to = toE164(b.customer_id ? phones.get(b.customer_id) : null, tz);
    if (!studio || !slot || !smsIncluded(studio) || !to) {
      sum.skipped++;
      continue;
    }
    // Se marca antes de enviar: si el envío falla, no se repite en bucle.
    const { data: claimed } = await db
      .from("bookings")
      .update({ session_sms_sent_at: now.toISOString() })
      .eq("id", b.id)
      .is("session_sms_sent_at", null)
      .select("id")
      .maybeSingle();
    if (!claimed) continue;
    const lang: BookingLocale = asLocale(b.locale, asLocale(studio.locale, "es"));
    const links = await studioLinks(studio);
    const body = sessionReminderText({
      lang,
      studio: studio.business_name,
      when: formatSlotDateTime(slot.start_time, lang, tz),
      place: placeById.get(b.location_id ?? slot.location_id) ?? null,
      url: studio.booking_slug ? bookingConfirmationUrl(links, b.id) : null,
    });
    if (await deliver(db, { creatorId: studio.id, kind: "session_reminder", bookingId: b.id, to, body })) sum.sessionSent++;
    else sum.failed++;
  }
}

/** Recordatorio de pago: facturas enviadas sin pagar que vencen hoy o en 2 días. */
async function paymentReminders(db: AdminDb, now: Date, sum: SmsRunSummary): Promise<void> {
  const day = 86_400_000;
  const from = new Date(now.getTime() - day).toISOString().slice(0, 10);
  const to = new Date(now.getTime() + 3 * day).toISOString().slice(0, 10);
  const { data: invoices, error } = await db
    .from("invoices")
    .select("id, creator_id, customer_id, client_phone, total_cents, currency, due_date, token, locale")
    .eq("status", "sent")
    .is("paid_at", null)
    .is("payment_sms_sent_at", null)
    .gte("due_date", from)
    .lte("due_date", to)
    .limit(BATCH);
  if (error) throw error;
  if (!invoices?.length) return;

  const [studios, phones] = await Promise.all([
    loadStudios(db, invoices.map((i) => i.creator_id)),
    loadPhones(db, invoices.map((i) => i.customer_id)),
  ]);

  for (const inv of invoices) {
    const studio = studios.get(inv.creator_id);
    const tz = safeTimeZone(studio?.timezone);
    const phone = inv.client_phone || (inv.customer_id ? phones.get(inv.customer_id) : null);
    const toPhone = toE164(phone, tz);
    if (!studio || !studio.booking_slug || !smsIncluded(studio) || !toPhone || !paymentDue(inv.due_date, now, tz)) {
      sum.skipped++;
      continue;
    }
    const { data: claimed } = await db
      .from("invoices")
      .update({ payment_sms_sent_at: now.toISOString() })
      .eq("id", inv.id)
      .is("payment_sms_sent_at", null)
      .select("id")
      .maybeSingle();
    if (!claimed) continue;
    const lang = asLocale(inv.locale, asLocale(studio.locale, "es"));
    const links = await studioLinks(studio);
    const body = paymentReminderText({
      lang,
      studio: studio.business_name,
      amount: formatCents(inv.total_cents, inv.currency, lang),
      // La fecha de vencimiento es un día del calendario: se muestra tal cual.
      due: formatStudioDate(`${inv.due_date}T12:00:00Z`, lang, "UTC"),
      url: invoicePayUrl(links, inv.token),
    });
    if (await deliver(db, { creatorId: studio.id, kind: "payment_reminder", invoiceId: inv.id, to: toPhone, body })) sum.paymentSent++;
    else sum.failed++;
  }
}

/** Envía los recordatorios del día. Sin claves de Twilio no hace nada. */
export async function runSmsReminders(now = new Date()): Promise<SmsRunSummary> {
  const sum: SmsRunSummary = { configured: smsConfigured(), sessionSent: 0, paymentSent: 0, failed: 0, skipped: 0 };
  if (!sum.configured) return sum;
  const db = bookingsDb();
  await sessionReminders(db, now, sum);
  await paymentReminders(db, now, sum);
  return sum;
}
