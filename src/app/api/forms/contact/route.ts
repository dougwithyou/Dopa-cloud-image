import { NextResponse } from "next/server";
import { z } from "zod";
import { sendFormResponseEmail } from "@/lib/bookings/email/send";
import { bookingsDb, upsertCustomer } from "@/lib/bookings/server";
import { jsonError, readJson } from "@/lib/bookings/http";
import { limitRequest } from "@/lib/security/rate-limit";
import { passesTurnstile } from "@/lib/security/turnstile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  studio: z.string().regex(/^[a-z0-9-]{3,40}$/),
  source: z.enum(["website", "bio"]),
  name: z.string().trim().min(1).max(160),
  email: z.email().max(254),
  phone: z.union([z.string().trim().max(40), z.null()]).optional(),
  message: z.string().trim().min(2).max(4000),
  locale: z.enum(["en", "es"]).default("es"),
  // Trampa para bots: un humano nunca la llena.
  website: z.string().max(200).nullish(),
  // Captcha invisible (Cloudflare Turnstile), si está activado.
  turnstileToken: z.string().max(4096).nullish(),
});

/**
 * Formulario de contacto del sitio web y del bio-site. Guarda el mensaje en
 * la ficha del cliente (crea o actualiza el cliente por su correo) y avisa
 * al estudio por correo.
 */
export async function POST(req: Request) {
  const limited = await limitRequest("contact", req);
  if (limited) return limited;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const p = parsed.data;
  if (!(await passesTurnstile(p.turnstileToken, req.headers))) return jsonError(400, "captcha");
  if (p.website) return NextResponse.json({ ok: true });

  const db = bookingsDb();
  try {
    const { data: studio } = await db.from("creators").select("*").eq("booking_slug", p.studio).maybeSingle();
    if (!studio || !studio.contact_form_enabled) return jsonError(404, "studio_not_found");
    const { data: open } = await db.rpc("creator_bookings_open", { p_creator_id: studio.id });
    if (!open) return jsonError(404, "studio_not_found");
    const email = p.email.toLowerCase();

    // Doble envío o reintentos: mismo correo y mensaje en 10 minutos.
    const { data: recent } = await db
      .from("form_responses")
      .select("id, message")
      .eq("creator_id", studio.id)
      .eq("email", email)
      .eq("kind", "contact")
      .gt("created_at", new Date(Date.now() - 10 * 60_000).toISOString());
    if ((recent ?? []).some((r) => r.message === p.message)) return NextResponse.json({ ok: true });
    // Tope por correo para frenar abusos.
    if ((recent ?? []).length >= 5) return jsonError(429, "too_many");

    const customer = await upsertCustomer(db, { creatorId: studio.id, email, name: p.name, phone: p.phone ?? null }).catch((err) => {
      console.error("[forms/contact] CRM", err);
      return null;
    });

    const { error } = await db.from("form_responses").insert({
      creator_id: studio.id,
      customer_id: customer?.id ?? null,
      kind: "contact",
      source: p.source,
      name: p.name,
      email,
      phone: p.phone || null,
      message: p.message,
      locale: p.locale,
    });
    if (error) throw error;

    await sendFormResponseEmail({
      studio,
      kind: "contact",
      source: p.source,
      name: p.name,
      email,
      phone: p.phone || null,
      message: p.message,
      answers: [],
      locale: p.locale,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[forms/contact]", err);
    return jsonError(500, "request_failed");
  }
}
