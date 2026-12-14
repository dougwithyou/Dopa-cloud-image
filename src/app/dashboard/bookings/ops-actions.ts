"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { limitsFor } from "@/lib/plans";
import { getI18n } from "@/i18n/server";
import type { AvailabilitySlotRow, InvoiceRow } from "@/types/database";
import { cleanItems, invoiceNumberLabel, invoiceTotalCents, subtotalCents } from "@/lib/bookings/pricing";
import { markInvoicePaid, nextInvoiceNumber, reserveSlotForInvoice, sendInvoice, voidInvoice } from "@/lib/bookings/invoices";
import { bookingsDb, fetchCustomer, fetchLocation, fetchSlot, slotIsAvailable, upsertCustomer } from "@/lib/bookings/server";
import { sendBookingRescheduledEmail } from "@/lib/bookings/email/send";
import { studioDateTimeToIso } from "@/lib/bookings/time";
import { bookingStripeLocked, canDeleteBooking, manualPaymentUpdate } from "@/lib/bookings/booking-edit";

// Acciones del panel de Reservas que tocan datos que solo fija el servidor
// (números y estados de factura, reservas): usan service role, siempre
// filtrando por el creator_id de la sesión.

export type OpsState = { error?: string; message?: string } | null;

async function ctxOrLogin() {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  return ctx;
}

const Id = z.uuid();

function refresh() {
  revalidatePath("/dashboard/bookings", "layout");
}

// ---------------------------------------------------------------------------
// Facturas
// ---------------------------------------------------------------------------

const InvoiceInput = z.object({
  clientName: z.string().trim().max(160),
  clientEmail: z.email().max(254),
  clientPhone: z.string().trim().max(40),
  title: z.string().trim().min(1).max(200),
  notes: z.string().trim().max(4000),
  items: z.array(z.object({ description: z.string().max(300), quantity: z.number().int().min(1).max(1000), unit_cents: z.number().int().min(0).max(100_000_000) })).max(30),
  discountCents: z.number().int().min(0).max(100_000_000),
  dueDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  locale: z.enum(["en", "es"]),
  slotId: z.union([z.literal(""), Id]).optional(),
  send: z.boolean().optional(),
});
export type InvoiceInput = z.input<typeof InvoiceInput>;

export async function createInvoice(input: InvoiceInput): Promise<OpsState & { id?: string }> {
  const { creator } = await ctxOrLogin();
  const e = (await getI18n()).t.bookings.invoices.errors;
  const parsed = InvoiceInput.safeParse(input);
  if (!parsed.success) return { error: e.invalid };
  const p = parsed.data;
  const items = cleanItems(p.items);
  if (!items.length) return { error: e.invalid };
  const db = bookingsDb();

  try {
    const customer = await upsertCustomer(db, { creatorId: creator.id, email: p.clientEmail, name: p.clientName, phone: p.clientPhone });
    let invoice: InvoiceRow | null = null;
    for (let attempt = 0; attempt < 3 && !invoice; attempt++) {
      const number = await nextInvoiceNumber(db, creator.id);
      const { data, error } = await db
        .from("invoices")
        .insert({
          creator_id: creator.id,
          number,
          customer_id: customer.id,
          client_name: p.clientName || customer.name,
          client_email: p.clientEmail.toLowerCase(),
          client_phone: p.clientPhone || customer.phone,
          title: p.title,
          notes: p.notes || null,
          items,
          discount_cents: Math.min(p.discountCents, subtotalCents(items)),
          total_cents: invoiceTotalCents(items, p.discountCents),
          currency: "usd",
          status: "draft",
          due_date: p.dueDate || null,
          locale: p.locale,
        })
        .select("*")
        .single();
      if (error && error.code !== "23505") throw error;
      invoice = data;
    }
    if (!invoice) throw new Error("no se pudo asignar número de factura");

    if (p.slotId) {
      const reserved = await reserveSlotForInvoice(db, {
        creatorId: creator.id,
        slotId: p.slotId,
        customerId: customer.id,
        amountCents: invoice.total_cents,
        currency: invoice.currency,
        invoiceId: invoice.id,
        note: `${p.locale === "es" ? "Factura" : "Invoice"} ${invoiceNumberLabel(invoice.number)}`,
      });
      if ("error" in reserved) {
        await db.from("invoices").delete().eq("id", invoice.id);
        return { error: e.slot_unavailable };
      }
      const { data } = await db
        .from("invoices")
        .update({ booking_id: reserved.booking.id, slot_id: p.slotId, location_id: reserved.booking.location_id })
        .eq("id", invoice.id)
        .select("*")
        .single();
      invoice = data ?? invoice;
    }
    if (p.send) await sendInvoice(db, invoice);
    refresh();
    return { id: invoice.id };
  } catch (err) {
    console.error("[invoices] crear", err);
    return { error: e.generic };
  }
}

export async function updateInvoice(id: string, input: InvoiceInput): Promise<OpsState> {
  const { creator } = await ctxOrLogin();
  const t = (await getI18n()).t.bookings.invoices;
  const parsed = InvoiceInput.safeParse(input);
  if (!Id.safeParse(id).success || !parsed.success) return { error: t.errors.invalid };
  const p = parsed.data;
  const items = cleanItems(p.items);
  if (!items.length) return { error: t.errors.invalid };
  const db = bookingsDb();
  const { data: current } = await db.from("invoices").select("*").eq("id", id).eq("creator_id", creator.id).maybeSingle();
  if (!current) return { error: t.errors.generic };
  if (current.status === "paid" || current.status === "void") return { error: t.errors.not_editable };
  const total = invoiceTotalCents(items, p.discountCents);
  const { data: invoice, error } = await db
    .from("invoices")
    .update({
      client_name: p.clientName || null,
      client_email: p.clientEmail.toLowerCase(),
      client_phone: p.clientPhone || null,
      title: p.title,
      notes: p.notes || null,
      items,
      discount_cents: Math.min(p.discountCents, subtotalCents(items)),
      total_cents: total,
      due_date: p.dueDate || null,
      locale: p.locale,
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !invoice) return { error: t.errors.generic };
  if (invoice.booking_id) {
    await db.from("bookings").update({ amount_cents: total }).eq("id", invoice.booking_id).eq("status", "pending");
  }
  if (p.send) await sendInvoice(db, invoice);
  refresh();
  return { message: p.send ? t.sent : (await getI18n()).t.common.saved };
}

export async function invoiceAction(formData: FormData): Promise<void> {
  const { creator } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  const action = z.enum(["send", "mark_paid", "void"]).safeParse(formData.get("action"));
  if (!id.success || !action.success) return;
  const db = bookingsDb();
  const { data: invoice } = await db.from("invoices").select("*").eq("id", id.data).eq("creator_id", creator.id).maybeSingle();
  if (!invoice) return;
  if (action.data === "send" && invoice.status !== "paid" && invoice.status !== "void") await sendInvoice(db, invoice);
  if (action.data === "mark_paid" && limitsFor(creator.plan).manualPayments) {
    const method = formData.get("method") === "other" ? "other" : "cash";
    await markInvoicePaid(db, invoice.id, { method });
  }
  if (action.data === "void") await voidInvoice(db, invoice);
  refresh();
}

// ---------------------------------------------------------------------------
// Reprogramar
// ---------------------------------------------------------------------------

const RescheduleInput = z
  .object({
    bookingId: Id,
    slotId: Id.optional(),
    custom: z
      .object({
        locationId: Id,
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        start: z.string().regex(/^\d{2}:\d{2}$/),
        end: z.string().regex(/^\d{2}:\d{2}$/),
      })
      .optional(),
    notify: z.boolean(),
    locale: z.enum(["en", "es"]),
  })
  .refine((v) => Boolean(v.slotId) !== Boolean(v.custom));
export type RescheduleInput = z.input<typeof RescheduleInput>;

export async function rescheduleBooking(input: RescheduleInput): Promise<OpsState> {
  const { creator } = await ctxOrLogin();
  const r = (await getI18n()).t.bookings.reschedule;
  const parsed = RescheduleInput.safeParse(input);
  if (!parsed.success) return { error: r.errors.invalid_time };
  const p = parsed.data;
  const db = bookingsDb();
  const { data: booking } = await db.from("bookings").select("*").eq("id", p.bookingId).eq("creator_id", creator.id).maybeSingle();
  if (!booking || booking.status === "cancelled") return { error: r.errors.not_active };

  try {
    let target: AvailabilitySlotRow | null = null;
    if (p.slotId) {
      target = await fetchSlot(db, p.slotId);
      if (!target || target.creator_id !== creator.id || target.is_blocked || !(await slotIsAvailable(db, target.id))) {
        return { error: r.errors.slot_unavailable };
      }
    } else if (p.custom) {
      const c = p.custom;
      const start = studioDateTimeToIso(c.date, c.start, creator.timezone);
      const end = studioDateTimeToIso(c.date, c.end, creator.timezone);
      if (Date.parse(end) <= Date.parse(start) || Date.parse(start) <= Date.now()) return { error: r.errors.invalid_time };
      const location = await fetchLocation(db, c.locationId);
      if (!location || location.creator_id !== creator.id) return { error: r.errors.slot_unavailable };
      const { data: existing } = await db
        .from("availability_slots")
        .select("*")
        .eq("creator_id", creator.id)
        .eq("location_id", c.locationId)
        .eq("start_time", start)
        .maybeSingle();
      if (existing) {
        if (existing.is_blocked || !(await slotIsAvailable(db, existing.id))) return { error: r.errors.slot_unavailable };
        target = existing;
      } else {
        const { data, error } = await db
          .from("availability_slots")
          .insert({ creator_id: creator.id, location_id: c.locationId, start_time: start, end_time: end })
          .select("*")
          .single();
        if (error) throw error;
        target = data;
      }
    }
    if (!target) return { error: r.errors.generic };

    const previousSlot = booking.slot_id ? await fetchSlot(db, booking.slot_id) : null;
    const { error } = await db.from("bookings").update({ slot_id: target.id, location_id: target.location_id }).eq("id", booking.id);
    // 23505: otra reserva activa tomó ese horario en el mismo instante.
    if (error) return { error: error.code === "23505" ? r.errors.slot_unavailable : r.errors.generic };
    if (booking.invoice_id) {
      await db.from("invoices").update({ slot_id: target.id, location_id: target.location_id }).eq("id", booking.invoice_id);
    }
    if (p.notify && booking.customer_id) {
      const customer = await fetchCustomer(db, booking.customer_id);
      if (customer) {
        await sendBookingRescheduledEmail({
          studio: creator,
          to: customer.email,
          clientName: customer.name,
          location: await fetchLocation(db, target.location_id),
          slot: target,
          previousSlot,
          locale: p.locale,
        });
      }
    }
    refresh();
    return { message: r.done };
  } catch (err) {
    console.error("[bookings] reprogramar", err);
    return { error: r.errors.generic };
  }
}

// ---------------------------------------------------------------------------
// Reserva manual (WhatsApp, teléfono, en persona)
// ---------------------------------------------------------------------------

const ManualInput = z.object({
  clientName: z.string().trim().max(160),
  clientEmail: z.email().max(254),
  clientPhone: z.string().trim().max(40),
  landingPageId: z.union([z.literal(""), Id]),
  slotId: Id,
  amountCents: z.number().int().min(0).max(100_000_000),
  partySize: z.number().int().min(1).max(200).nullable(),
  payment: z.enum(["cash", "other", "pending"]),
  note: z.string().trim().max(1000),
});
export type ManualInput = z.input<typeof ManualInput>;

export async function createManualBooking(input: ManualInput): Promise<OpsState & { id?: string }> {
  const { creator } = await ctxOrLogin();
  const m = (await getI18n()).t.bookings.manual;
  if (!limitsFor(creator.plan).manualPayments) return { error: (await getI18n()).t.bookings.plan.manualBlocked };
  const parsed = ManualInput.safeParse(input);
  if (!parsed.success) return { error: m.errors.invalid };
  const p = parsed.data;
  const db = bookingsDb();
  const slot = await fetchSlot(db, p.slotId);
  if (!slot || slot.creator_id !== creator.id || slot.is_blocked || !(await slotIsAvailable(db, slot.id))) {
    return { error: m.errors.slot_unavailable };
  }
  try {
    const customer = await upsertCustomer(db, { creatorId: creator.id, email: p.clientEmail, name: p.clientName, phone: p.clientPhone });
    const paid = p.payment !== "pending";
    const { data, error } = await db
      .from("bookings")
      .insert({
        creator_id: creator.id,
        landing_page_id: p.landingPageId || null,
        location_id: slot.location_id,
        slot_id: slot.id,
        customer_id: customer.id,
        // Pendiente de pago igual ocupa el horario (como en Booking).
        status: paid ? "confirmed" : "pending",
        amount_cents: p.amountCents,
        party_size: p.partySize,
        payment_method: p.payment === "pending" ? "other" : p.payment,
        paid_at: paid ? new Date().toISOString() : null,
        admin_note: p.note || null,
        created_by_admin: true,
      })
      .select("id")
      .single();
    if (error) return { error: error.code === "23505" ? m.errors.slot_unavailable : m.errors.generic };
    refresh();
    return { id: data.id };
  } catch (err) {
    console.error("[bookings] reserva manual", err);
    return { error: m.errors.generic };
  }
}

// ---------------------------------------------------------------------------
// Editar y borrar una reserva
// ---------------------------------------------------------------------------

const EditInput = z.object({
  id: Id,
  status: z.enum(["pending", "confirmed"]),
  amountCents: z.number().int().min(0).max(100_000_000),
  method: z.enum(["cash", "other"]),
  paid: z.boolean(),
  note: z.string().trim().max(1000),
});
export type EditBookingInput = z.input<typeof EditInput>;

export async function updateBooking(input: EditBookingInput): Promise<OpsState> {
  const { creator } = await ctxOrLogin();
  const e = (await getI18n()).t.bookings.detail.edit;
  const parsed = EditInput.safeParse(input);
  if (!parsed.success) return { error: e.errors.invalid };
  const p = parsed.data;
  const db = bookingsDb();
  const { data: booking } = await db.from("bookings").select("*").eq("id", p.id).eq("creator_id", creator.id).maybeSingle();
  if (!booking) return { error: e.errors.generic };

  // Con tarjeta o ya cancelada solo se cambia la nota: el pago y el estado
  // los manejan Stripe y la tarjeta de cancelar.
  // En Starter no hay cobros manuales: tampoco se edita el pago a mano.
  const onlyNote = booking.status === "cancelled" || bookingStripeLocked(booking) || !limitsFor(creator.plan).manualPayments;
  const update = onlyNote
    ? { admin_note: p.note || null }
    : {
        ...manualPaymentUpdate(booking, p),
        amount_cents: p.amountCents,
        payment_method: p.method,
        admin_note: p.note || null,
      };
  const { error } = await db.from("bookings").update(update).eq("id", booking.id).eq("creator_id", creator.id);
  if (error) {
    console.error("[bookings] editar", error);
    return { error: e.errors.generic };
  }
  refresh();
  return { message: e.saved };
}

export async function deleteBooking(formData: FormData): Promise<void> {
  const { creator } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  const db = bookingsDb();
  const [{ data: booking }, { data: orders }] = await Promise.all([
    db.from("bookings").select("*").eq("id", id.data).eq("creator_id", creator.id).maybeSingle(),
    db.from("upsell_orders").select("status").eq("booking_id", id.data).eq("creator_id", creator.id),
  ]);
  if (!booking || !canDeleteBooking(booking, (orders ?? []).map((o) => o.status))) return;
  const { error } = await db.from("bookings").delete().eq("id", booking.id).eq("creator_id", creator.id);
  if (error) {
    console.error("[bookings] borrar", error);
    return;
  }
  refresh();
  redirect("/dashboard/bookings");
}

// ---------------------------------------------------------------------------
// Pedidos (extras pagados)
// ---------------------------------------------------------------------------

export async function setOrderDelivered(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  const delivered = formData.get("delivered") === "1";
  await supabase
    .from("upsell_orders")
    .update({ fulfilled_at: delivered ? new Date().toISOString() : null })
    .eq("id", id.data)
    .eq("status", "paid");
  refresh();
}

// ---------------------------------------------------------------------------
// CRM y solicitudes
// ---------------------------------------------------------------------------

export async function saveCustomerNotes(_prev: OpsState, formData: FormData): Promise<OpsState> {
  const { supabase } = await ctxOrLogin();
  const t = (await getI18n()).t;
  const id = Id.safeParse(formData.get("id"));
  const notes = z.string().max(10000).safeParse(String(formData.get("notes") ?? ""));
  if (!id.success || !notes.success) return { error: t.errors.invalidData };
  const { error } = await supabase.from("customers").update({ notes: notes.data.trim() || null }).eq("id", id.data);
  if (error) return { error: t.errors.couldNotSave };
  refresh();
  return { message: t.bookings.customers.saved };
}

export async function setRequestStatus(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  const status = z.enum(["new", "contacted", "closed"]).safeParse(formData.get("status"));
  if (!id.success || !status.success) return;
  await supabase.from("session_requests").update({ status: status.data }).eq("id", id.data);
  refresh();
}

// ---------------------------------------------------------------------------
// Formularios y cuestionarios
// ---------------------------------------------------------------------------

export async function setFormResponseStatus(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  const status = z.enum(["new", "read", "archived"]).safeParse(formData.get("status"));
  if (!id.success || !status.success) return;
  // RLS: solo las respuestas del propio estudio.
  await supabase.from("form_responses").update({ status: status.data }).eq("id", id.data);
  refresh();
  revalidatePath("/dashboard/clients");
}
