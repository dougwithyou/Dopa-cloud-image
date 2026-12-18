import { NextResponse } from "next/server";
import { z } from "zod";
import { sendFormResponseEmail } from "@/lib/bookings/email/send";
import { bookingsDb } from "@/lib/bookings/server";
import { jsonError, readJson } from "@/lib/bookings/http";
import { normalizeAnswers } from "@/lib/forms/questionnaire";
import { loadBookingQuestionnaire } from "@/lib/forms/server";
import { limitRequest } from "@/lib/security/rate-limit";
import { passesTurnstile } from "@/lib/security/turnstile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  bookingId: z.uuid(),
  locale: z.enum(["en", "es"]).default("es"),
  answers: z.record(z.string().max(40), z.string().max(4000)),
  // Captcha invisible (Cloudflare Turnstile), si está activado.
  turnstileToken: z.string().max(4096).nullish(),
});

/**
 * Cuestionario después de reservar. El enlace lleva el id de la reserva
 * (como la página de confirmación). Se puede volver a enviar: actualiza las
 * respuestas. El estudio recibe un aviso la primera vez.
 */
export async function POST(req: Request) {
  const limited = await limitRequest("questionnaire", req);
  if (limited) return limited;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const p = parsed.data;
  if (!(await passesTurnstile(p.turnstileToken, req.headers))) return jsonError(400, "captcha");

  const db = bookingsDb();
  try {
    const q = await loadBookingQuestionnaire(p.bookingId, p.locale);
    if (!q) return jsonError(404, "not_found");
    const result = normalizeAnswers(q.questions, p.answers);
    if (!result.ok) return NextResponse.json({ error: "missing", missing: result.missing }, { status: 400 });

    const { data: customer } = q.customerId
      ? await db.from("customers").select("id, name, email, phone").eq("id", q.customerId).maybeSingle()
      : { data: null };
    if (!customer) return jsonError(404, "not_found");

    const row = {
      creator_id: q.creatorId,
      customer_id: customer.id,
      booking_id: q.bookingId,
      kind: "questionnaire" as const,
      source: "booking" as const,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      answers: result.answers,
      locale: p.locale,
    };

    const { data: existing } = await db
      .from("form_responses")
      .select("id")
      .eq("booking_id", q.bookingId)
      .eq("kind", "questionnaire")
      .maybeSingle();
    if (existing) {
      const { error } = await db.from("form_responses").update({ answers: result.answers, status: "new" }).eq("id", existing.id);
      if (error) throw error;
      return NextResponse.json({ ok: true, updated: true });
    }
    const { error } = await db.from("form_responses").insert(row);
    if (error) {
      // Dos envíos a la vez: el segundo actualiza.
      if (error.code === "23505") {
        await db.from("form_responses").update({ answers: result.answers }).eq("booking_id", q.bookingId).eq("kind", "questionnaire");
        return NextResponse.json({ ok: true, updated: true });
      }
      throw error;
    }

    const { data: studio } = await db.from("creators").select("*").eq("id", q.creatorId).maybeSingle();
    if (studio) {
      await sendFormResponseEmail({
        studio,
        kind: "questionnaire",
        source: "booking",
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        message: null,
        answers: result.answers,
        locale: p.locale,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[forms/questionnaire]", err);
    return jsonError(500, "request_failed");
  }
}
