import { NextResponse, type NextRequest } from "next/server";
import type { HoldRow } from "@/types/database";
import { abandonedCarts, ABANDONED_COOLDOWN_MS, ABANDONED_MAX_AGE_MS, ABANDONED_MIN_AGE_MS } from "@/lib/bookings/abandoned";
import { sendAbandonedCartEmail } from "@/lib/bookings/email/send";
import { isDiscountUsable } from "@/lib/bookings/pricing";
import { asLocale, bookingsDb, fetchCreator, fetchLandingPage, fetchLocation, fetchSlot, nowIso, type AdminDb } from "@/lib/bookings/server";
import { landingUrl } from "@/lib/bookings/urls";
import { studioLinks } from "@/lib/domains/urls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BATCH = 200;

function likeExact(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Cron (vercel.json): "No terminaste tu reserva" a quien eligió horario y dejó
 * sus datos pero no pagó. Un correo por persona y estudio cada 7 días; nunca
 * si ya reservó. Vercel envía Authorization: Bearer <CRON_SECRET>.
 */
async function run(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const db = bookingsDb();
  const now = Date.now();
  const { data, error } = await db
    .from("holds")
    .select("*")
    .not("client_email", "is", null)
    .is("abandoned_email_sent_at", null)
    .lt("expires_at", new Date(now).toISOString())
    .lt("created_at", new Date(now - ABANDONED_MIN_AGE_MS).toISOString())
    .gt("created_at", new Date(now - ABANDONED_MAX_AGE_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(BATCH);
  if (error) {
    console.error("[cron/abandoned-carts] consulta", error);
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }

  let sent = 0;
  let skipped = 0;
  const carts = abandonedCarts((data ?? []) as HoldRow[], now);
  for (const cart of carts) {
    const stamp = () => db.from("holds").update({ abandoned_email_sent_at: nowIso() }).in("id", cart.holds.map((h) => h.id));
    try {
      if ((await bookedSince(db, cart.creatorId, cart.email, cart.earliest.created_at)) || (await recentlyEmailed(db, cart.creatorId, cart.email, now))) {
        skipped++;
        await stamp();
        continue;
      }
      const [studio, page] = await Promise.all([
        fetchCreator(db, cart.creatorId),
        cart.latest.landing_page_id ? fetchLandingPage(db, cart.latest.landing_page_id) : null,
      ]);
      if (!studio || !studio.booking_slug || !page || page.status !== "published") {
        skipped++;
        await stamp();
        continue;
      }
      const slot = await fetchSlot(db, cart.latest.slot_id);
      const location = slot ? await fetchLocation(db, slot.location_id) : null;
      let discountCode: string | null = null;
      if (page.discount_code_id) {
        const { data: code } = await db.from("discount_codes").select("*").eq("id", page.discount_code_id).maybeSingle();
        discountCode = code && isDiscountUsable(code) ? code.code : null;
      }
      // Se marca antes de enviar: si el envío falla, no se reintenta en bucle.
      await stamp();
      const ok = await sendAbandonedCartEmail({
        studio,
        to: cart.email,
        clientName: cart.latest.client_name,
        landingPage: page,
        location,
        slot,
        locale: asLocale(cart.latest.locale, "es"),
        bookUrl: `${landingUrl(await studioLinks(studio), page.slug)}/reservar`,
        discountCode,
      });
      if (ok) sent++;
    } catch (err) {
      console.error("[cron/abandoned-carts] carrito", { key: cart.key, err });
    }
  }
  return NextResponse.json({ ok: true, carts: carts.length, sent, skipped });
}

async function bookedSince(db: AdminDb, creatorId: string, email: string, since: string): Promise<boolean> {
  const { data: customers } = await db.from("customers").select("id").eq("creator_id", creatorId).ilike("email", likeExact(email));
  const ids = (customers ?? []).map((c) => c.id);
  if (!ids.length) return false;
  const { count } = await db
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .in("customer_id", ids)
    .in("status", ["pending", "confirmed"])
    .gte("created_at", new Date(Date.parse(since) - 60 * 60 * 1000).toISOString());
  return (count ?? 0) > 0;
}

async function recentlyEmailed(db: AdminDb, creatorId: string, email: string, now: number): Promise<boolean> {
  const { count } = await db
    .from("holds")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creatorId)
    .ilike("client_email", likeExact(email))
    .gt("abandoned_email_sent_at", new Date(now - ABANDONED_COOLDOWN_MS).toISOString());
  return (count ?? 0) > 0;
}

export const GET = run;
export const POST = run;
