import "server-only";
import { bookingsDb } from "@/lib/bookings/server";
import { questionsFor } from "@/lib/forms/questionnaire";
import type { QuestionnaireQuestion } from "@/types/database";

/** Lo que necesita el cuestionario de una reserva (null si no aplica). */
export async function loadBookingQuestionnaire(bookingId: string, locale: "es" | "en"): Promise<{
  bookingId: string;
  creatorId: string;
  customerId: string | null;
  questions: QuestionnaireQuestion[];
  previous: Record<string, string>;
  answered: boolean;
} | null> {
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return null;
  const db = bookingsDb();
  const { data: booking } = await db.from("bookings").select("id, creator_id, customer_id, status").eq("id", bookingId).maybeSingle();
  if (!booking || booking.status === "cancelled") return null;
  const [{ data: creator }, { data: response }] = await Promise.all([
    db.from("creators").select("questionnaire_enabled, questionnaire_questions").eq("id", booking.creator_id).maybeSingle(),
    db.from("form_responses").select("answers").eq("booking_id", booking.id).eq("kind", "questionnaire").maybeSingle(),
  ]);
  if (!creator?.questionnaire_enabled) return null;
  const questions = questionsFor(creator.questionnaire_questions, locale);
  // Respuestas anteriores, emparejadas por el texto de la pregunta.
  const previous: Record<string, string> = {};
  for (const q of questions) {
    const hit = (response?.answers ?? []).find((a) => a.q === q.label);
    if (hit) previous[q.id] = hit.a;
  }
  return {
    bookingId: booking.id,
    creatorId: booking.creator_id,
    customerId: booking.customer_id,
    questions,
    previous,
    answered: Boolean(response),
  };
}
