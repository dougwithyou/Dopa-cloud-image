import { NextResponse } from "next/server";
import { z } from "zod";
import { sendSessionRequestEmails } from "@/lib/bookings/email/send";
import { bookingsDb, upsertCustomer } from "@/lib/bookings/server";
import { jsonError, readJson } from "@/lib/bookings/http";
import { limitRequest } from "@/lib/security/rate-limit";
import { passesTurnstile } from "@/lib/security/turnstile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  studio: z.string().regex(/^[a-z0-9-]{3,40}$/),
  sessionType: z.string().trim().min(2).max(200),
  preferredDate: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()]).optional(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.email().max(254),
  phone: z.string().trim().min(7).max(40),
  locale: z.enum(["en", "es"]).default("es"),
  // Trampa para bots: un humano nunca la llena.
  website: z.string().max(200).optional(),
  // Captcha invisible (Cloudflare Turnstile), si está activado.
  turnstileToken: z.string().max(4096).nullish(),
});

/** "¿Buscas otra sesión?": solicitud desde el catálogo público del estudio. */
export async function POST(req: Request) {
  const limited = await limitRequest("session-request", req);
  if (limited) return limited;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const p = parsed.data;
  if (!(await passesTurnstile(p.turnstileToken, req.headers))) return jsonError(400, "captcha");
  if (p.website) return NextResponse.json({ ok: true });

  const db = bookingsDb();
  try {
    const { data: studio } = await db.from("creators").select("*").eq("booking_slug", p.studio).maybeSingle();
    if (!studio) return jsonError(404, "studio_not_found");
    // Con la suscripción vencida el catálogo no se muestra: tampoco se aceptan solicitudes nuevas.
    const { data: open } = await db.rpc("creator_bookings_open", { p_creator_id: studio.id });
    if (!open) return jsonError(404, "studio_not_found");
    const email = p.email.toLowerCase();
    const preferredDate = p.preferredDate || null;

    // Evita duplicados por doble envío (mismo correo y sesión en 10 minutos).
    const { count } = await db
      .from("session_requests")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", studio.id)
      .eq("email", email)
      .eq("session_type", p.sessionType)
      .gt("created_at", new Date(Date.now() - 10 * 60_000).toISOString());
    if ((count ?? 0) > 0) return NextResponse.json({ ok: true });

    const customer = await upsertCustomer(db, {
      creatorId: studio.id,
      email,
      name: `${p.firstName} ${p.lastName}`,
      phone: p.phone,
    }).catch((err) => {
      console.error("[session-requests] CRM", err);
      return null;
    });

    const { error } = await db.from("session_requests").insert({
      creator_id: studio.id,
      customer_id: customer?.id ?? null,
      session_type: p.sessionType,
      preferred_date: preferredDate,
      first_name: p.firstName,
      last_name: p.lastName,
      email,
      phone: p.phone,
      locale: p.locale,
    });
    if (error) throw error;

    await sendSessionRequestEmails({
      studio,
      sessionType: p.sessionType,
      preferredDate,
      firstName: p.firstName,
      lastName: p.lastName,
      email,
      phone: p.phone,
      locale: p.locale,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[session-requests]", err);
    return jsonError(500, "request_failed");
  }
}
