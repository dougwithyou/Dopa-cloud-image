import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AvailabilitySlotRow,
  BookingLocale,
  BookingRow,
  CreatorRow,
  CustomerRow,
  DiscountCodeRow,
  HoldRow,
  LandingPageRow,
  LocationRow,
} from "@/types/database";
import { isDiscountUsable } from "@/lib/bookings/pricing";

// Lógica de servidor del módulo de Reservas (traída de Dopa Booking,
// src/app/api/_lib/payments.ts). Usa el cliente con service role: cada función
// filtra por creator_id o llega a él desde una fila ya verificada.

export type AdminDb = ReturnType<typeof createAdminClient>;

export function bookingsDb(): AdminDb {
  return createAdminClient();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function isHoldLive(hold: Pick<HoldRow, "released" | "expires_at">, at: number = Date.now()): boolean {
  return !hold.released && Date.parse(hold.expires_at) > at;
}

export function asLocale(value: string | null | undefined, fallback: BookingLocale = "en"): BookingLocale {
  return value === "es" || value === "en" ? value : fallback;
}

// ---------------------------------------------------------------------------
// Lecturas
// ---------------------------------------------------------------------------

export async function fetchCreator(db: AdminDb, id: string): Promise<CreatorRow | null> {
  const { data, error } = await db.from("creators").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchHold(db: AdminDb, id: string): Promise<HoldRow | null> {
  const { data, error } = await db.from("holds").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchSlot(db: AdminDb, id: string): Promise<AvailabilitySlotRow | null> {
  const { data, error } = await db.from("availability_slots").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchLocation(db: AdminDb, id: string): Promise<LocationRow | null> {
  const { data, error } = await db.from("locations").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchLandingPage(db: AdminDb, id: string): Promise<LandingPageRow | null> {
  const { data, error } = await db.from("landing_pages").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchBooking(db: AdminDb, id: string): Promise<BookingRow | null> {
  const { data, error } = await db.from("bookings").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchCustomer(db: AdminDb, id: string): Promise<CustomerRow | null> {
  const { data, error } = await db.from("customers").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// Disponibilidad y holds
// ---------------------------------------------------------------------------

export async function slotIsAvailable(db: AdminDb, slotId: string): Promise<boolean> {
  const { data, error } = await db.rpc("slot_is_available", { p_slot_id: slotId });
  if (error) throw error;
  return data === true;
}

export type HoldError = "slot_unavailable" | "landing_page_not_found";

/** Aparta el horario de forma atómica (create_booking_hold en Postgres). */
export async function createHold(
  db: AdminDb,
  params: {
    slotId: string;
    landingPageId: string;
    name: string;
    email: string;
    phone: string | null;
    locale: BookingLocale | null;
  },
): Promise<{ hold: HoldRow } | { error: HoldError }> {
  const { data, error } = await db.rpc("create_booking_hold", {
    p_slot_id: params.slotId,
    p_landing_page_id: params.landingPageId,
    p_client_name: params.name,
    p_client_email: params.email,
    p_client_phone: params.phone,
    p_locale: params.locale,
  });
  if (error) {
    if (error.message.includes("slot_unavailable")) return { error: "slot_unavailable" };
    if (error.message.includes("landing_page_not_found")) return { error: "landing_page_not_found" };
    throw error;
  }
  return { hold: data as HoldRow };
}

export async function releaseHold(db: AdminDb, holdId: string): Promise<void> {
  const { error } = await db.from("holds").update({ released: true }).eq("id", holdId).eq("released", false);
  if (error) throw error;
}

/** Libera el hold vigente de un horario (el más reciente sin liberar). */
export async function releaseHoldForSlot(db: AdminDb, slotId: string): Promise<void> {
  const { data, error } = await db
    .from("holds")
    .select("id")
    .eq("slot_id", slotId)
    .eq("released", false)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  const holdId = data?.[0]?.id;
  if (holdId) await releaseHold(db, holdId);
}

// ---------------------------------------------------------------------------
// Clientes (CRM de reservas)
// ---------------------------------------------------------------------------

/**
 * Crea o actualiza el cliente del creador por correo. Solo sobrescribe nombre
 * y teléfono si llegan con valor, para no borrar datos que ya teníamos.
 */
export async function upsertCustomer(
  db: AdminDb,
  params: { creatorId: string; email: string; name?: string | null; phone?: string | null },
): Promise<CustomerRow> {
  const email = params.email.trim().toLowerCase();
  const name = params.name?.trim() || null;
  const phone = params.phone?.trim() || null;

  const read = async () => {
    const { data, error } = await db
      .from("customers")
      .select("*")
      .eq("creator_id", params.creatorId)
      .eq("email", email)
      .maybeSingle();
    if (error) throw error;
    return data;
  };

  const existing = await read();
  if (existing) {
    const patch: Partial<CustomerRow> = {};
    if (name && name !== existing.name) patch.name = name;
    if (phone && phone !== existing.phone) patch.phone = phone;
    if (Object.keys(patch).length === 0) return existing;
    const { data, error } = await db.from("customers").update(patch).eq("id", existing.id).select("*").single();
    if (error) throw error;
    return data;
  }

  // Si existe un cliente con portal con el mismo correo, se enlazan.
  const { data: portalClient } = await db
    .from("clients")
    .select("id")
    .eq("creator_id", params.creatorId)
    .eq("email", email)
    .maybeSingle();

  const { data, error } = await db
    .from("customers")
    .insert({ creator_id: params.creatorId, email, name, phone, client_id: portalClient?.id ?? null })
    .select("*")
    .single();
  if (error) {
    // Carrera con otra petición sobre el índice único (creator_id, email).
    const raced = await read();
    if (raced) return raced;
    throw error;
  }
  return data;
}

// ---------------------------------------------------------------------------
// Descuentos
// ---------------------------------------------------------------------------

/**
 * Descuento automático: primero un código activo cuyo promo_param coincide con
 * ?promo=, si no el código que la landing aplica sola. Siempre del creador.
 */
export async function resolveAutoDiscount(
  db: AdminDb,
  params: { creatorId: string; promoParam?: string | null; landingPage: Pick<LandingPageRow, "discount_code_id"> },
): Promise<DiscountCodeRow | null> {
  const at = Date.now();
  const promo = params.promoParam?.trim();
  if (promo) {
    const { data, error } = await db
      .from("discount_codes")
      .select("*")
      .eq("creator_id", params.creatorId)
      .eq("promo_param", promo)
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    const match = (data ?? []).find((code) => isDiscountUsable(code, at));
    if (match) return match;
  }
  if (params.landingPage.discount_code_id) {
    const { data, error } = await db
      .from("discount_codes")
      .select("*")
      .eq("id", params.landingPage.discount_code_id)
      .eq("creator_id", params.creatorId)
      .maybeSingle();
    if (error) throw error;
    if (data && isDiscountUsable(data, at)) return data;
  }
  return null;
}

/**
 * Código que el cliente escribió (sin distinguir mayúsculas). Un código atado a
 * una landing solo sirve en esa landing.
 */
export async function resolveTypedDiscount(
  db: AdminDb,
  params: { creatorId: string; code: string; landingPageId: string },
): Promise<DiscountCodeRow | null> {
  const typed = params.code.trim();
  if (!typed) return null;
  const { data, error } = await db
    .from("discount_codes")
    .select("*")
    .eq("creator_id", params.creatorId)
    .ilike("code", typed.replace(/[\\%_]/g, (c) => `\\${c}`));
  if (error) throw error;
  const code = (data ?? []).find((c) => c.code.toLowerCase() === typed.toLowerCase());
  if (!code || !isDiscountUsable(code)) return null;
  if (code.landing_page_id && code.landing_page_id !== params.landingPageId) return null;
  return code;
}

// ---------------------------------------------------------------------------
// Confirmación
// ---------------------------------------------------------------------------

/**
 * Pasa una reserva a `confirmed` de forma idempotente (Stripe reintenta los
 * webhooks): marca el pago, libera el hold del horario, suma el uso del código
 * y devuelve la reserva si esta llamada fue la que la confirmó (para enviar los
 * correos una sola vez).
 */
export async function confirmBooking(
  db: AdminDb,
  params: { bookingId: string; paymentIntentId?: string | null; checkoutSessionId?: string | null },
): Promise<{ booking: BookingRow | null; alreadyConfirmed: boolean }> {
  const booking = await fetchBooking(db, params.bookingId);
  if (!booking) return { booking: null, alreadyConfirmed: false };

  if (booking.status === "confirmed") {
    if (params.paymentIntentId && !booking.stripe_payment_intent_id) {
      await db.from("bookings").update({ stripe_payment_intent_id: params.paymentIntentId }).eq("id", booking.id);
    }
    return { booking, alreadyConfirmed: true };
  }

  const patch: Partial<BookingRow> = { status: "confirmed", paid_at: booking.paid_at ?? nowIso() };
  if (params.paymentIntentId) patch.stripe_payment_intent_id = params.paymentIntentId;
  if (params.checkoutSessionId) patch.stripe_checkout_session_id = params.checkoutSessionId;

  // Transición protegida: dos entregas simultáneas del webhook no pueden
  // ejecutar los efectos dos veces.
  const { data, error } = await db
    .from("bookings")
    .update(patch)
    .eq("id", booking.id)
    .neq("status", "confirmed")
    .select("*");
  if (error) throw error;
  const confirmed = data?.[0];
  if (!confirmed) return { booking, alreadyConfirmed: true };

  if (confirmed.slot_id) {
    await releaseHoldForSlot(db, confirmed.slot_id).catch((err) =>
      console.error("[bookings] no se pudo liberar el hold", { slotId: confirmed.slot_id, err }),
    );
  }
  if (confirmed.discount_code_id) {
    const { error: incError } = await db.rpc("increment_discount_use", { p_discount_code_id: confirmed.discount_code_id });
    if (incError) console.error("[bookings] no se pudo sumar el uso del código", incError);
  }
  return { booking: confirmed, alreadyConfirmed: false };
}

/** Extras pagados de una reserva, con su nombre según idioma (para correos). */
export async function fetchPaidExtras(
  db: AdminDb,
  bookingId: string,
  locale: BookingLocale,
): Promise<{ name: string; quantity: number; amountCents: number; currency: string }[]> {
  try {
    const { data: orders, error } = await db
      .from("upsell_orders")
      .select("product_id, quantity, amount_cents, currency")
      .eq("booking_id", bookingId)
      .eq("status", "paid")
      .order("created_at", { ascending: true });
    if (error) throw error;
    if (!orders?.length) return [];
    const { data: products } = await db
      .from("booking_products")
      .select("id, name, name_es")
      .in("id", [...new Set(orders.map((o) => o.product_id))]);
    const byId = new Map((products ?? []).map((p) => [p.id, p]));
    return orders.map((o) => {
      const p = byId.get(o.product_id);
      return {
        name: (locale === "es" && p?.name_es?.trim()) || p?.name || "Extra",
        quantity: o.quantity,
        amountCents: o.amount_cents,
        currency: o.currency,
      };
    });
  } catch (err) {
    console.error("[bookings] no se pudieron leer los extras pagados", { bookingId, err });
    return [];
  }
}
