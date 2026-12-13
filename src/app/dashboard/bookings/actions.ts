"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { generateSlots, MAX_SLOTS_PER_BATCH } from "@/lib/bookings/slots";
import { safeTimeZone, studioDateTimeToIso } from "@/lib/bookings/time";
import { RESERVED_SUBDOMAINS } from "@/lib/domains/host";
import { MAX_QUESTIONS, parseQuestions, questionId } from "@/lib/forms/questionnaire";
import type { QuestionnaireQuestion } from "@/types/database";

// Acciones del panel de Reservas. Escriben con el cliente de la sesión: RLS
// garantiza que cada creador solo toca sus filas.

export type ActionState = { error?: string; message?: string } | null;

async function ctxOrLogin() {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  return ctx;
}

async function texts() {
  return (await getI18n()).t;
}

const Id = z.uuid();
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable();

// ---------------------------------------------------------------------------
// Locaciones
// ---------------------------------------------------------------------------

const LocationForm = z.object({
  name: z.string().trim().min(1).max(160),
  address: optionalText(240),
  city: optionalText(120),
  state: optionalText(60),
});

function locationFields(formData: FormData) {
  return LocationForm.safeParse({
    name: formData.get("name") ?? "",
    address: formData.get("address") ?? "",
    city: formData.get("city") ?? "",
    state: formData.get("state") ?? "",
  });
}

export async function createLocation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const parsed = locationFields(formData);
  if (!parsed.success) return { error: t.errors.invalidData };
  const { error } = await supabase.from("locations").insert({ creator_id: creator.id, ...parsed.data });
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return { message: t.common.saved };
}

export async function updateLocation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await ctxOrLogin();
  const t = await texts();
  const id = Id.safeParse(formData.get("id"));
  const parsed = locationFields(formData);
  if (!id.success || !parsed.success) return { error: t.errors.invalidData };
  const { error } = await supabase.from("locations").update(parsed.data).eq("id", id.data);
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return { message: t.common.saved };
}

export async function setLocationActive(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("locations").update({ is_active: formData.get("active") === "true" }).eq("id", id.data);
  revalidatePath("/dashboard/bookings", "layout");
}

export async function deleteLocation(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("locations").delete().eq("id", id.data);
  revalidatePath("/dashboard/bookings", "layout");
}

// ---------------------------------------------------------------------------
// Horarios
// ---------------------------------------------------------------------------

const DateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Time = z.string().regex(/^\d{2}:\d{2}$/);

export async function createSlot(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const a = (await texts()).bookings.availability;
  const parsed = z
    .object({ locationId: Id, date: DateKey, start: Time, end: Time })
    .safeParse({
      locationId: formData.get("locationId"),
      date: formData.get("date"),
      start: formData.get("start"),
      end: formData.get("end"),
    });
  if (!parsed.success) return { error: a.invalidTime };
  const { locationId, date, start, end } = parsed.data;
  // Hora de pared del estudio → UTC (nunca la del navegador ni la del servidor).
  const startIso = studioDateTimeToIso(date, start, creator.timezone);
  const endIso = studioDateTimeToIso(date, end, creator.timezone);
  if (Date.parse(endIso) <= Date.parse(startIso)) return { error: a.invalidTime };
  if (Date.parse(startIso) <= Date.now()) return { error: a.pastTime };
  const { error } = await supabase
    .from("availability_slots")
    .insert({ creator_id: creator.id, location_id: locationId, start_time: startIso, end_time: endIso });
  if (error) return { error: (await texts()).errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return { message: a.created(1) };
}

export async function createSlotsInBulk(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const a = (await texts()).bookings.availability;
  const parsed = z
    .object({
      locationId: Id,
      startDate: DateKey,
      endDate: DateKey,
      weekdays: z.array(z.coerce.number().int().min(0).max(6)).min(1),
      dayStart: Time,
      dayEnd: Time,
      duration: z.coerce.number().int().min(5).max(1440),
    })
    .safeParse({
      locationId: formData.get("locationId"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      weekdays: formData.getAll("weekdays"),
      dayStart: formData.get("dayStart"),
      dayEnd: formData.get("dayEnd"),
      duration: formData.get("duration"),
    });
  if (!parsed.success) return { error: a.invalidTime };
  const p = parsed.data;
  if (p.endDate < p.startDate) return { error: a.invalidTime };

  const now = Date.now();
  const slots = generateSlots({
    startDate: p.startDate,
    endDate: p.endDate,
    weekdays: p.weekdays,
    dayStart: p.dayStart,
    dayEnd: p.dayEnd,
    durationMinutes: p.duration,
    timeZone: creator.timezone,
  }).filter((s) => Date.parse(s.start_time) > now);
  if (slots.length > MAX_SLOTS_PER_BATCH) return { error: a.tooMany(MAX_SLOTS_PER_BATCH) };
  if (slots.length === 0) return { error: a.noneGenerated };

  const { error } = await supabase
    .from("availability_slots")
    .insert(slots.map((s) => ({ ...s, creator_id: creator.id, location_id: p.locationId })));
  if (error) return { error: (await texts()).errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return { message: a.created(slots.length) };
}

export async function setSlotBlocked(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("availability_slots").update({ is_blocked: formData.get("blocked") === "true" }).eq("id", id.data);
  revalidatePath("/dashboard/bookings", "layout");
}

export async function deleteSlot(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await ctxOrLogin();
  const t = await texts();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return { error: t.errors.invalidData };
  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("slot_id", id.data)
    .in("status", ["pending", "confirmed"]);
  if ((count ?? 0) > 0) return { error: t.bookings.availability.cantDeleteBooked };
  const { error } = await supabase.from("availability_slots").delete().eq("id", id.data);
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return null;
}

// ---------------------------------------------------------------------------
// Ajustes
// ---------------------------------------------------------------------------

export async function updateBookingSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const s = t.bookings.settings;

  const slugRaw = String(formData.get("bookingSlug") ?? "").trim().toLowerCase();
  if (slugRaw && !/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(slugRaw)) return { error: s.slugInvalid };
  if (slugRaw && RESERVED_SUBDOMAINS.has(slugRaw)) return { error: s.slugTaken };

  const tz = String(formData.get("timezone") ?? "").trim();
  if (!tz || safeTimeZone(tz) !== tz) return { error: s.invalidTimezone };

  const email = z.union([z.literal(""), z.email().max(254)]);
  const notification = email.safeParse(String(formData.get("notificationEmail") ?? "").trim().toLowerCase());
  const replyTo = email.safeParse(String(formData.get("replyToEmail") ?? "").trim().toLowerCase());
  if (!notification.success || !replyTo.success) return { error: s.invalidEmail };

  const hold = z.coerce.number().int().min(5).max(60).safeParse(formData.get("holdMinutes"));
  const pixel = z.union([z.literal(""), z.string().regex(/^\d{5,20}$/)]).safeParse(String(formData.get("pixel") ?? "").trim());
  if (!hold.success || !pixel.success) return { error: t.errors.invalidData };

  const { error } = await supabase
    .from("creators")
    .update({
      booking_slug: slugRaw || null,
      timezone: tz,
      booking_notification_email: notification.data || null,
      booking_reply_to_email: replyTo.data || null,
      hold_duration_minutes: hold.data,
      meta_pixel_id: pixel.data || null,
    })
    .eq("id", creator.id);
  if (error) return { error: error.code === "23505" ? s.slugTaken : t.errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return { message: s.saved };
}

/**
 * Formulario de contacto (sitio web y bio-site) y cuestionario después de
 * reservar: activarlos y editar las preguntas. `questions` vacío o "default"
 * vuelve a las predeterminadas.
 */
export async function updateFormsSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const f = t.bookings.forms;
  const raw = String(formData.get("questions") ?? "");
  let questions: QuestionnaireQuestion[] | null = null;
  if (raw && raw !== "default") {
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return { error: f.invalid };
    }
    const list = z
      .array(z.object({ id: z.string().max(40).optional(), label: z.string(), long: z.boolean(), required: z.boolean() }))
      .max(MAX_QUESTIONS)
      .safeParse(json);
    if (!list.success) return { error: f.invalid };
    const taken = new Set<string>();
    const cleaned = list.data
      .map((q) => ({ ...q, label: q.label.trim() }))
      .filter((q) => q.label)
      .map((q) => {
        const id = q.id && /^[a-z0-9_-]{1,40}$/.test(q.id) && !taken.has(q.id) ? q.id : questionId(q.label, taken);
        taken.add(id);
        return { id, label: q.label, long: q.long, required: q.required };
      });
    if (cleaned.length === 0) questions = null;
    else {
      questions = parseQuestions(cleaned);
      if (!questions) return { error: f.invalid };
    }
  }
  const { error } = await supabase
    .from("creators")
    .update({
      contact_form_enabled: formData.get("contactForm") === "on",
      questionnaire_enabled: formData.get("questionnaire") === "on",
      questionnaire_questions: questions,
    })
    .eq("id", creator.id);
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard/bookings", "layout");
  return { message: f.saved };
}

/** Recordatorios por SMS a los clientes (incluidos en los planes pagos). */
export async function updateSmsSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const { error } = await supabase
    .from("creators")
    .update({ sms_reminders_enabled: formData.get("smsReminders") === "on" })
    .eq("id", creator.id);
  if (error) return { error: t.errors.couldNotSave };
  revalidatePath("/dashboard/bookings/settings");
  return { message: t.bookings.sms.saved };
}
