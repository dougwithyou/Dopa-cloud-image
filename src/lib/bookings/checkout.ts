import "server-only";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import type { BookingLocale, BookingProductRow, BookingRow, DiscountCodeRow } from "@/types/database";
import { applicationFeeFor, bookingChargeTarget, chargeAccountId } from "@/lib/bookings/charge";
import { quoteBooking } from "@/lib/bookings/pricing";
import { bookingSessionParams, upsellSessionParams, type ExtraLine } from "@/lib/bookings/session-params";
import { formatSlotDateTime } from "@/lib/bookings/time";
import { bookingConfirmationUrl, bookingExtrasUrl, landingUrl } from "@/lib/bookings/urls";
import { notifyBookingConfirmed } from "@/lib/bookings/notify";
import {
  confirmBooking,
  fetchBooking,
  fetchCreator,
  fetchHold,
  fetchLandingPage,
  fetchLocation,
  fetchSlot,
  isHoldLive,
  resolveAutoDiscount,
  resolveTypedDiscount,
  upsertCustomer,
  type AdminDb,
} from "@/lib/bookings/server";
import { studioLinks } from "@/lib/domains/urls";

// Flujos de pago del módulo de Reservas (traídos de Dopa Booking:
// /api/checkout y /api/upsell-checkout).

export type FlowResult = { ok: true; url: string } | { ok: false; status: number; error: string };

const fail = (status: number, error: string): FlowResult => ({ ok: false, status, error });

export const MAX_DISTINCT_ITEMS = 10;
export const MAX_ITEM_QUANTITY = 20;

/**
 * Valida los extras elegidos: junta ids repetidos, limita cantidades y exige
 * productos activos del mismo creador, con precio, en la moneda de la reserva
 * (una sesión de Checkout = una moneda).
 */
export async function resolveExtras(
  db: AdminDb,
  creatorId: string,
  currency: string | null,
  items: { productId: string; quantity: number }[],
): Promise<{ lines: ExtraLine[]; currency: string | null } | { error: "invalid_products" | "too_many_items" | "mixed_currency" }> {
  if (items.length === 0) return { lines: [], currency };
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, Math.min(MAX_ITEM_QUANTITY, (quantities.get(item.productId) ?? 0) + item.quantity));
  }
  if (quantities.size > MAX_DISTINCT_ITEMS) return { error: "too_many_items" };

  const { data, error } = await db
    .from("booking_products")
    .select("*")
    .eq("creator_id", creatorId)
    .eq("is_active", true)
    .in("id", [...quantities.keys()]);
  if (error) throw error;
  const products: BookingProductRow[] = data ?? [];
  if (products.length !== quantities.size || products.some((p) => p.price_cents <= 0)) return { error: "invalid_products" };
  const currencies = new Set(products.map((p) => (p.currency || "usd").toLowerCase()));
  if (currencies.size > 1 || (currency && !currencies.has(currency))) return { error: "mixed_currency" };

  return {
    currency: currency ?? [...currencies][0] ?? "usd",
    lines: products.map((product) => {
      const quantity = quantities.get(product.id) ?? 1;
      return { product, quantity, amountCents: product.price_cents * quantity };
    }),
  };
}

async function insertPendingOrders(
  db: AdminDb,
  booking: Pick<BookingRow, "id" | "creator_id">,
  lines: ExtraLine[],
  currency: string,
): Promise<string[]> {
  if (lines.length === 0) return [];
  const { data, error } = await db
    .from("upsell_orders")
    .insert(
      lines.map((line) => ({
        creator_id: booking.creator_id,
        booking_id: booking.id,
        product_id: line.product.id,
        quantity: line.quantity,
        amount_cents: line.amountCents,
        currency,
        status: "pending" as const,
      })),
    )
    .select("id");
  if (error) throw error;
  return (data ?? []).map((o) => o.id);
}

// ---------------------------------------------------------------------------
// Reserva (sesión + personas adicionales + extras en un solo pago)
// ---------------------------------------------------------------------------

export async function startBookingCheckout(
  db: AdminDb,
  input: {
    holdId: string;
    landingPageId: string;
    partySize: number;
    locale: BookingLocale;
    promoParam?: string | null;
    discountCode?: string | null;
    noDiscount?: boolean;
    items?: { productId: string; quantity: number }[];
  },
): Promise<FlowResult> {
  const hold = await fetchHold(db, input.holdId);
  if (!hold || !isHoldLive(hold) || !hold.client_email) return fail(409, "hold_expired");
  if (hold.landing_page_id && hold.landing_page_id !== input.landingPageId) return fail(409, "hold_expired");

  const [slot, page, creator] = await Promise.all([
    fetchSlot(db, hold.slot_id),
    fetchLandingPage(db, input.landingPageId),
    fetchCreator(db, hold.creator_id),
  ]);
  if (!slot || slot.is_blocked || !creator) return fail(409, "slot_unavailable");
  if (!page || page.creator_id !== creator.id || page.status !== "published") return fail(404, "landing_page_not_found");
  const location = await fetchLocation(db, slot.location_id);
  if (!location) return fail(409, "slot_unavailable");

  const target = bookingChargeTarget(creator);
  if (!target) return fail(400, "stripe_not_connected");
  // Cobros pausados por disputas repetidas (los reanuda un administrador).
  if (creator.charges_paused_at) return fail(403, "charges_paused");

  const basePriceCents = page.base_price_cents ?? 0;
  if (basePriceCents <= 0) return fail(400, "price_not_configured");
  if (input.partySize > page.max_people) return fail(400, "party_too_large");

  let discount: DiscountCodeRow | null = null;
  if (!input.noDiscount) {
    if (input.discountCode) {
      discount = await resolveTypedDiscount(db, { creatorId: creator.id, code: input.discountCode, landingPageId: page.id });
      if (!discount) return fail(400, "invalid_discount_code");
    } else {
      discount = await resolveAutoDiscount(db, { creatorId: creator.id, promoParam: input.promoParam, landingPage: page });
    }
  }

  const currency = (page.currency || "usd").toLowerCase();
  const extras = await resolveExtras(db, creator.id, currency, input.items ?? []);
  if ("error" in extras) return fail(400, extras.error);
  const extrasCents = extras.lines.reduce((sum, l) => sum + l.amountCents, 0);
  const quote = quoteBooking({ basePriceCents, discount, partySize: input.partySize, rule: page, extrasCents });

  const customer = await upsertCustomer(db, {
    creatorId: creator.id,
    email: hold.client_email,
    name: hold.client_name,
    phone: hold.client_phone,
  });

  // Reintento (el cliente volvió atrás y pagó de nuevo): se reutiliza su reserva
  // pendiente. Cualquier otra reserva activa en el horario gana.
  const { data: active, error: activeError } = await db
    .from("bookings")
    .select("*")
    .eq("slot_id", slot.id)
    .in("status", ["pending", "confirmed"])
    .limit(1);
  if (activeError) throw activeError;
  const existing = active?.[0] ?? null;
  if (existing && (existing.status !== "pending" || existing.customer_id !== customer.id || existing.landing_page_id !== page.id)) {
    return fail(409, "slot_unavailable");
  }

  const fields = {
    creator_id: creator.id,
    landing_page_id: page.id,
    location_id: location.id,
    slot_id: slot.id,
    customer_id: customer.id,
    status: "pending" as const,
    amount_cents: quote.bookingCents,
    party_size: input.partySize,
    extra_people_cents: quote.extraPeopleCents,
    currency,
    discount_code_id: discount?.id ?? null,
    payment_method: "stripe" as const,
    source_promo_param: input.promoParam?.trim() || null,
    created_by_admin: false,
    stripe_account_id: chargeAccountId(target),
    application_fee_cents: applicationFeeFor(target, quote.totalCents),
  };

  let booking: BookingRow;
  if (existing) {
    // Los extras de un intento anterior se descartan (se vuelven a elegir).
    await db.from("upsell_orders").update({ status: "cancelled" }).eq("booking_id", existing.id).eq("status", "pending");
    const { data, error } = await db.from("bookings").update(fields).eq("id", existing.id).eq("status", "pending").select("*").single();
    if (error) throw error;
    booking = data;
  } else {
    const { data, error } = await db.from("bookings").insert(fields).select("*").single();
    // 23505: el índice único de "una reserva activa por horario" la rechazó.
    if (error?.code === "23505") return fail(409, "slot_unavailable");
    if (error) throw error;
    booking = data;
  }

  const links = await studioLinks(creator);
  const successUrl = extras.lines.length > 0 ? bookingConfirmationUrl(links, booking.id) : bookingExtrasUrl(links, booking.id);

  // 100 % de descuento y sin extras: nada que cobrar, se confirma ya.
  if (quote.totalCents <= 0) {
    const result = await confirmBooking(db, { bookingId: booking.id });
    if (result.booking && !result.alreadyConfirmed) await notifyBookingConfirmed(db, result.booking, input.locale);
    return { ok: true, url: successUrl };
  }

  const orderIds = await insertPendingOrders(db, booking, extras.lines, currency);
  const whenWhere = `${location.name} — ${formatSlotDateTime(slot.start_time, input.locale, creator.timezone)}`;
  const params = bookingSessionParams({
    target,
    bookingId: booking.id,
    creatorId: creator.id,
    locale: input.locale,
    customerEmail: customer.email,
    page,
    whenWhere,
    currency,
    quote,
    extras: extras.lines,
    orderIds,
    successUrl,
    cancelUrl: landingUrl(links, page.slug),
  });

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.create(params);
  } catch (err) {
    // Que una reserva pendiente no se quede ocupando el horario.
    if (orderIds.length) await db.from("upsell_orders").update({ status: "cancelled" }).in("id", orderIds);
    await db.from("bookings").update({ status: "cancelled" }).eq("id", booking.id).eq("status", "pending");
    console.error("[bookings/checkout] Stripe rechazó la sesión", err);
    return fail(502, "stripe_session_failed");
  }
  if (orderIds.length) {
    await db.from("upsell_orders").update({ stripe_checkout_session_id: session.id }).in("id", orderIds);
  }
  await db.from("bookings").update({ stripe_checkout_session_id: session.id }).eq("id", booking.id);
  if (!session.url) return fail(502, "stripe_session_failed");
  return { ok: true, url: session.url };
}

// ---------------------------------------------------------------------------
// Extras después de pagar la reserva
// ---------------------------------------------------------------------------

export async function startUpsellCheckout(
  db: AdminDb,
  input: { bookingId: string; locale: BookingLocale; items: { productId: string; quantity: number }[] },
): Promise<FlowResult> {
  const booking = await fetchBooking(db, input.bookingId);
  if (!booking) return fail(404, "booking_not_found");
  if (booking.status !== "confirmed") return fail(409, "booking_not_confirmed");
  const creator = await fetchCreator(db, booking.creator_id);
  if (!creator) return fail(404, "booking_not_found");
  const target = bookingChargeTarget(creator);
  if (!target) return fail(400, "stripe_not_connected");
  // Cobros pausados por disputas repetidas (los reanuda un administrador).
  if (creator.charges_paused_at) return fail(403, "charges_paused");

  const extras = await resolveExtras(db, creator.id, null, input.items);
  if ("error" in extras) return fail(400, extras.error);
  if (extras.lines.length === 0) return fail(400, "invalid_products");
  const currency = extras.currency ?? "usd";

  const orderIds = await insertPendingOrders(db, booking, extras.lines, currency);
  const upsellLinks = await studioLinks(creator);
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.create(
      upsellSessionParams({
        target,
        bookingId: booking.id,
        creatorId: creator.id,
        locale: input.locale,
        currency,
        extras: extras.lines,
        orderIds,
        successUrl: bookingConfirmationUrl(upsellLinks, booking.id),
        cancelUrl: bookingExtrasUrl(upsellLinks, booking.id),
      }),
    );
  } catch (err) {
    await db.from("upsell_orders").update({ status: "cancelled" }).in("id", orderIds);
    console.error("[bookings/upsell] Stripe rechazó la sesión", err);
    return fail(502, "stripe_session_failed");
  }
  await db.from("upsell_orders").update({ stripe_checkout_session_id: session.id }).in("id", orderIds);
  if (!session.url) return fail(502, "stripe_session_failed");
  return { ok: true, url: session.url };
}
