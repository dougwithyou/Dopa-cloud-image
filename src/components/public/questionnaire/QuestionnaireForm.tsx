"use client";

import { useState } from "react";
import type { QuestionnaireQuestion } from "@/types/database";
import { Turnstile, turnstileToken } from "@/components/security/Turnstile";

export interface QuestionnaireCopy {
  required: string;
  send: string;
  update: string;
  sending: string;
  sent: string;
  sentEdit: string;
  missing: string;
  error: string;
}

const field =
  "w-full border border-ink/20 bg-white/70 px-4 py-3 font-body text-sm text-ink placeholder:text-ink/40 focus:border-ink/60 focus:outline-none";

/** Cuestionario después de reservar: las respuestas van a la ficha del cliente. */
export function QuestionnaireForm({
  bookingId,
  locale,
  questions,
  previous,
  answered,
  copy,
}: {
  bookingId: string;
  locale: "es" | "en";
  questions: QuestionnaireQuestion[];
  previous: Record<string, string>;
  answered: boolean;
  copy: QuestionnaireCopy;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "missing">("idle");
  const [missing, setMissing] = useState<string[]>([]);
  const [sentOnce, setSentOnce] = useState(answered);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const answers: Record<string, string> = {};
    for (const q of questions) answers[q.id] = String(form.get(q.id) ?? "");
    const empty = questions.filter((q) => q.required && !answers[q.id].trim()).map((q) => q.id);
    if (empty.length) {
      setMissing(empty);
      setState("missing");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/forms/questionnaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, locale, answers, turnstileToken: turnstileToken(form) }),
      });
      if (res.ok) {
        setMissing([]);
        setSentOnce(true);
        setState("sent");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { missing?: string[] };
      if (data.missing?.length) {
        setMissing(data.missing);
        setState("missing");
      } else setState("error");
    } catch {
      setState("error");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 text-left" onChange={() => state === "sent" && setState("idle")}>
      {questions.map((q, i) => {
        const bad = missing.includes(q.id);
        return (
          <div key={q.id}>
            <label htmlFor={`q-${q.id}`} className="mb-2 block font-body text-sm font-semibold text-ink">
              <span className="mr-2 text-ink/40">{i + 1}.</span>
              {q.label}
              {q.required ? <span className="ml-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-clay">{copy.required}</span> : null}
            </label>
            {q.long ? (
              <textarea
                id={`q-${q.id}`}
                name={q.id}
                rows={4}
                maxLength={2000}
                defaultValue={previous[q.id] ?? ""}
                className={`${field} resize-y ${bad ? "border-wine" : ""}`}
                aria-invalid={bad || undefined}
              />
            ) : (
              <input
                id={`q-${q.id}`}
                name={q.id}
                maxLength={2000}
                defaultValue={previous[q.id] ?? ""}
                className={`${field} ${bad ? "border-wine" : ""}`}
                aria-invalid={bad || undefined}
              />
            )}
          </div>
        );
      })}
      <div>
        <Turnstile locale={locale} />
        <button
          type="submit"
          disabled={state === "sending"}
          className="w-full bg-clay px-8 py-4 font-body text-xs font-semibold uppercase tracking-[0.14em] text-parchment transition-colors hover:bg-wine disabled:opacity-60 sm:w-auto"
        >
          {state === "sending" ? copy.sending : sentOnce ? copy.update : copy.send}
        </button>
        {state === "sent" ? (
          <p className="mt-4 border border-moss/30 bg-moss/10 px-5 py-4 font-body text-sm text-ink" role="status">
            {copy.sent} {copy.sentEdit}
          </p>
        ) : null}
        {state === "missing" ? <p className="mt-3 font-body text-sm text-wine">{copy.missing}</p> : null}
        {state === "error" ? <p className="mt-3 font-body text-sm text-wine">{copy.error}</p> : null}
      </div>
    </form>
  );
}
