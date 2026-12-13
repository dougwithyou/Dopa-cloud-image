// Cuestionario después de reservar: preguntas predeterminadas o propias del
// estudio, y validación de las respuestas. Puro (sin servidor ni navegador).

import { z } from "zod";
import type { QuestionnaireQuestion } from "@/types/database";

export const MAX_QUESTIONS = 15;
export const MAX_ANSWER = 2000;
export const MAX_LABEL = 200;

const DEFAULTS: Record<"es" | "en", QuestionnaireQuestion[]> = {
  es: [
    { id: "goal", label: "¿Qué te gustaría lograr con esta sesión?", long: true, required: true },
    { id: "people", label: "¿Quiénes estarán en las fotos? (nombres, edades, mascotas)", long: false, required: false },
    { id: "style", label: "¿Tienes ideas, un estilo o fotos de referencia que te gusten?", long: true, required: false },
    { id: "notes", label: "¿Algo que debamos saber? (timidez frente a la cámara, movilidad, alergias…)", long: true, required: false },
  ],
  en: [
    { id: "goal", label: "What would you like to get out of this session?", long: true, required: true },
    { id: "people", label: "Who will be in the photos? (names, ages, pets)", long: false, required: false },
    { id: "style", label: "Any ideas, style or reference photos you love?", long: true, required: false },
    { id: "notes", label: "Anything we should know? (camera shyness, mobility, allergies…)", long: true, required: false },
  ],
};

export function defaultQuestions(locale: "es" | "en"): QuestionnaireQuestion[] {
  return DEFAULTS[locale].map((q) => ({ ...q }));
}

const QuestionSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,40}$/),
  label: z.string().trim().min(1).max(MAX_LABEL),
  long: z.boolean(),
  required: z.boolean(),
});

/** Preguntas guardadas válidas, o null si no hay (o están dañadas). */
export function parseQuestions(raw: unknown): QuestionnaireQuestion[] | null {
  const parsed = z.array(QuestionSchema).min(1).max(MAX_QUESTIONS).safeParse(raw);
  if (!parsed.success) return null;
  const seen = new Set<string>();
  return parsed.data.filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)));
}

/** Las preguntas que ve el cliente: las del estudio o las predeterminadas en su idioma. */
export function questionsFor(raw: unknown, locale: "es" | "en"): QuestionnaireQuestion[] {
  return parseQuestions(raw) ?? defaultQuestions(locale);
}

/** Id estable para una pregunta nueva a partir de su texto. */
export function questionId(label: string, taken: Set<string>): string {
  const base =
    label
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "q";
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  return id;
}

export type AnswersResult = { ok: true; answers: { q: string; a: string }[] } | { ok: false; missing: string[] };

/**
 * Respuestas validadas contra las preguntas: recorta, limita el largo y
 * exige las obligatorias. Guarda la pregunta junto a la respuesta, para que
 * la ficha se entienda aunque el estudio cambie el cuestionario después.
 */
export function normalizeAnswers(questions: QuestionnaireQuestion[], input: Record<string, unknown>): AnswersResult {
  const missing: string[] = [];
  const answers: { q: string; a: string }[] = [];
  for (const q of questions) {
    const raw = input[q.id];
    const a = typeof raw === "string" ? raw.trim().slice(0, MAX_ANSWER) : "";
    if (!a) {
      if (q.required) missing.push(q.id);
      continue;
    }
    answers.push({ q: q.label, a });
  }
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, answers };
}
