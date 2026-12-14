import "server-only";
import { blocksPublishing, landingGaps } from "@/lib/landing/readiness";
import { cookies } from "next/headers";
import type { BookingProductRow, CreatorRow, DiscountCodeRow, LandingPageRow, LocationRow } from "@/types/database";
import { applyDiscount, isDiscountUsable, productCopy } from "@/lib/bookings/pricing";
import { bookingsDb, resolveAutoDiscount } from "@/lib/bookings/server";
import { RESERVED_STUDIO_SLUGS } from "@/lib/bookings/reserved";
import { allowedOnHost } from "@/lib/domains/request";
import type { FreeSlot } from "@/lib/landing/availability";

// Lecturas de las páginas públicas de Reservas (landing, catálogo, reserva,
// confirmación). anon no puede leer las tablas: todo pasa por el servidor con
// service role y filtros explícitos por estudio y estado publicado.

export const VISITOR_COOKIE = "hd_vid";

export type PublicStudio = Pick<
  CreatorRow,
  "id" | "business_name" | "booking_slug" | "timezone" | "meta_pixel_id" | "locale" | "brand_logo_url" | "brand_logo_dark_url"
>;

/** Estudio por su dirección pública, solo si puede recibir reservas. */
export async function loadStudio(slug: string): Promise<PublicStudio | null> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug) || RESERVED_STUDIO_SLUGS.has(slug)) return null;
  const db = bookingsDb();
  const { data } = await db
    .from("creators")
    .select("id, business_name, booking_slug, timezone, meta_pixel_id, locale, brand_logo_url, brand_logo_dark_url")
    .eq("booking_slug", slug)
    .maybeSingle();
  if (!data) return null;
  const { data: open } = await db.rpc("creator_bookings_open", { p_creator_id: data.id });
  return open ? data : null;
}

export async function loadPublishedLanding(studioId: string, slug: string): Promise<LandingPageRow | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const { data } = await bookingsDb()
    .from("landing_pages")
    .select("*")
    .eq("creator_id", studioId)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return data && presentable(data) ? data : null;
}

/** Una landing publicada sin portada (de antes de exigirla) no se muestra: sería un bloque vacío. */
function presentable(page: LandingPageRow) {
  return !blocksPublishing(landingGaps({ ...page, gallery: page.gallery as { url?: string }[] }));
}

export type StudioHome = Pick<
  CreatorRow,
  | "brand_logo_url"
  | "home_title_es"
  | "home_title_en"
  | "home_lead_es"
  | "home_lead_en"
  | "home_cover_url"
  | "home_cover_focal_x"
  | "home_cover_focal_y"
  | "home_show_request"
  | "home_instagram"
  | "home_whatsapp"
  | "home_email"
  | "home_website"
  | "contact_form_enabled"
>;

/** Logo, textos, portada y contacto de la página principal del estudio. */
export async function loadStudioHome(studioId: string): Promise<StudioHome | null> {
  const { data } = await bookingsDb()
    .from("creators")
    .select(
      "brand_logo_url, home_title_es, home_title_en, home_lead_es, home_lead_en, home_cover_url, home_cover_focal_x, home_cover_focal_y, home_show_request, home_instagram, home_whatsapp, home_email, home_website, contact_form_enabled",
    )
    .eq("id", studioId)
    .maybeSingle();
  return data ?? null;
}

/** Landings publicadas del estudio que van en la página principal, en su orden. */
export async function loadCatalog(studioId: string): Promise<LandingPageRow[]> {
  const { data } = await bookingsDb()
    .from("landing_pages")
    .select("*")
    .eq("creator_id", studioId)
    .eq("status", "published")
    .eq("show_in_catalog", true)
    .order("catalog_position", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  return (data ?? []).filter(presentable);
}

/** Código que se aplica solo (por ?promo= o el de la landing), si se puede usar ahora. */
export async function loadAutoDiscount(page: LandingPageRow, promo: string | null): Promise<DiscountCodeRow | null> {
  try {
    return await resolveAutoDiscount(bookingsDb(), { creatorId: page.creator_id, promoParam: promo, landingPage: page });
  } catch (err) {
    console.error("[bookings/public] no se pudo resolver el descuento", err);
    return null;
  }
}

/**
 * Extras de la landing: los vinculados o, si no hay ninguno, todos los activos
 * del estudio (misma regla en la vitrina, el checkout y la página de extras).
 */
export async function loadPageProducts(page: Pick<LandingPageRow, "id" | "creator_id"> | null, studioId: string): Promise<BookingProductRow[]> {
  const db = bookingsDb();
  let ids: string[] = [];
  if (page) {
    const { data: linked } = await db.from("landing_page_products").select("product_id").eq("landing_page_id", page.id);
    ids = (linked ?? []).map((r) => r.product_id);
  }
  let query = db
    .from("booking_products")
    .select("*")
    .eq("creator_id", studioId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (ids.length) query = query.in("id", ids);
  const { data } = await query;
  return data ?? [];
}

/** El primer extra con su precio (segundo paquete de la plantilla Quinceañera). */
export function firstExtraPrice(products: BookingProductRow[], locale: string, currency: string | null): { name: string; price: string } | null {
  const p = products.find((x) => x.price_cents > 0);
  if (!p) return null;
  const price = new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", {
    style: "currency",
    currency: (currency || "usd").toUpperCase(),
    minimumFractionDigits: p.price_cents % 100 === 0 ? 0 : 2,
  }).format(p.price_cents / 100);
  return { name: productCopy(p, locale).name, price };
}

export function showcaseItems(products: BookingProductRow[], locale: string) {
  return products.map((p) => {
    const copy = productCopy(p, locale);
    return { id: p.id, name: copy.name, description: copy.description, imageUrl: p.images?.[0]?.url ?? null };
  });
}

export async function loadPageLocations(page: LandingPageRow): Promise<LocationRow[]> {
  const db = bookingsDb();
  const { data: rels } = await db.from("landing_page_locations").select("location_id").eq("landing_page_id", page.id);
  const ids = (rels ?? []).map((r) => r.location_id);
  if (!ids.length) return [];
  const { data } = await db.from("locations").select("*").eq("creator_id", page.creator_id).eq("is_active", true).in("id", ids);
  return data ?? [];
}

/** Horarios libres de la página en los próximos 90 días (para su portada). Nunca falla la página. */
export async function loadOpenSlots(page: LandingPageRow): Promise<FreeSlot[]> {
  try {
    const locations = await loadPageLocations(page);
    const db = bookingsDb();
    const from = new Date();
    const to = new Date(from.getTime() + 90 * 86_400_000);
    const lists = await Promise.all(
      locations.map(async (loc) => {
        const { data } = await db.rpc("public_slot_availability", { p_location_id: loc.id, p_from: from.toISOString(), p_to: to.toISOString() });
        return (data ?? []).filter((s) => s.available).map((s) => ({ id: s.id, location_id: s.location_id, start_time: s.start_time }));
      }),
    );
    return lists.flat();
  } catch {
    return [];
  }
}

/** Visita o clic en "reservar" para el embudo. Nunca falla la página. */
export async function recordPageEvent(page: Pick<LandingPageRow, "id" | "creator_id">, event: "view" | "book_click", promo: string | null, locale: string) {
  try {
    const visitor = (await cookies()).get(VISITOR_COOKIE)?.value ?? null;
    await bookingsDb()
      .from("page_views")
      .insert({
        creator_id: page.creator_id,
        landing_page_id: page.id,
        event,
        visitor_id: visitor && /^[a-z0-9-]{8,64}$/i.test(visitor) ? visitor : null,
        promo_param: promo ? promo.slice(0, 60) : null,
        locale,
      });
  } catch {
    // No crítico.
  }
}

/** Lo que muestra el ticket del checkout: precio con el descuento automático y extras. */
export async function loadCheckoutOffer(page: LandingPageRow, promo: string | null) {
  const currency = (page.currency || "usd").toLowerCase();
  const baseCents = page.base_price_cents ?? 0;
  const code = await loadAutoDiscount(page, promo);
  const usable = code && isDiscountUsable(code) ? code : null;
  const products = (await loadPageProducts(page, page.creator_id)).filter(
    (p) => p.price_cents > 0 && (p.currency || "usd").toLowerCase() === currency,
  );
  return {
    baseCents,
    sessionCents: applyDiscount(baseCents, usable),
    currency,
    products,
    discount: usable ? { code: usable.code, type: usable.type, value: Number(usable.value), currency: usable.currency } : null,
    people: {
      included_people: page.included_people,
      extra_person_price_cents: page.extra_person_price_cents,
      max_people: page.max_people,
    },
  };
}

/**
 * Datos no personales de una reserva para las páginas posteriores al pago:
 * estudio, enlace a su landing, extras ofrecidos y el evento Purchase del píxel.
 */
export async function loadBookingForPublicPage(bookingId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return null;
  const db = bookingsDb();
  const { data: booking } = await db
    .from("bookings")
    .select("id, creator_id, status, amount_cents, currency, landing_page_id, stripe_checkout_session_id")
    .eq("id", bookingId)
    .maybeSingle();
  if (!booking || booking.status === "cancelled") return null;
  const [{ data: studio }, { data: page }] = await Promise.all([
    db.from("creators").select("id, business_name, booking_slug, timezone, meta_pixel_id, locale").eq("id", booking.creator_id).maybeSingle(),
    booking.landing_page_id
      ? db.from("landing_pages").select("id, creator_id, slug, meta_pixel_id, theme, template").eq("id", booking.landing_page_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!studio || !(await allowedOnHost(studio.id))) return null;

  let extrasCents = 0;
  if (booking.stripe_checkout_session_id) {
    const { data: extras } = await db
      .from("upsell_orders")
      .select("amount_cents")
      .eq("stripe_checkout_session_id", booking.stripe_checkout_session_id)
      .neq("status", "cancelled");
    extrasCents = (extras ?? []).reduce((sum, e) => sum + e.amount_cents, 0);
  }
  const pixelId = page?.meta_pixel_id || studio.meta_pixel_id || null;
  return {
    booking,
    studio,
    page,
    pixel: pixelId
      ? {
          pixelId,
          events: [
            {
              name: "Purchase",
              params: {
                value: Number(((booking.amount_cents + extrasCents) / 100).toFixed(2)),
                currency: (booking.currency || "usd").toUpperCase(),
                content_ids: [booking.id],
                content_type: "product",
              },
              eventId: `purchase-${booking.id}`,
              onceKey: `purchase-${booking.id}`,
            },
          ],
        }
      : null,
  };
}
