"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import type { LandingCopy } from "@/lib/landing/ai-shared";
import type { AiCredits } from "@/lib/ai-credits";
import { AiCreditsNote } from "@/components/bookings/ai-credits-note";

const MAX_BRIEF_LENGTH = 3000;

/**
 * "Rellenar con IA": el fotógrafo escribe un brief y la IA redacta todos los
 * textos en inglés y español. Llegan al editor sin guardar para revisarlos.
 * Cada uso gasta un crédito de IA del plan.
 */
export function AiCopyCard({
  template,
  hasExistingCopy,
  onApply,
  credits: initialCredits,
}: {
  template: string;
  hasExistingCopy: boolean;
  onApply: (copy: LandingCopy) => void;
  credits: AiCredits;
}) {
  const a = useI18n().t.bookings.editor.ai;
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [credits, setCredits] = useState(initialCredits);
  const empty = credits.remaining <= 0;

  async function generate() {
    if (!brief.trim()) return;
    if (hasExistingCopy && !window.confirm(a.confirmReplace)) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/bookings/landings/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief, template }),
      });
      const data = (await res.json().catch(() => ({}))) as { copy?: LandingCopy; error?: string; credits?: AiCredits };
      if (data.credits) setCredits(data.credits);
      if (!res.ok || !data.copy) {
        if (data.error === "no_credits") return;
        setResult({
          ok: false,
          text: data.error === "ai_not_configured" ? a.notConfigured : data.error === "rate_limited" ? a.rateLimited : a.failed,
        });
        return;
      }
      onApply(data.copy);
      setResult({ ok: true, text: data.copy.included_items?.length ? a.done : `${a.done} ${a.noIncluded}` });
    } catch {
      setResult({ ok: false, text: a.network });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-[26px] bg-dash-blue-soft p-5">
      <h2 className="font-semibold">✦ {a.title}</h2>
      <div>
        <label className="label" htmlFor="ai-brief">{a.brief}</label>
        <textarea
          id="ai-brief"
          className="input !bg-white"
          rows={4}
          maxLength={MAX_BRIEF_LENGTH}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder={a.placeholder}
        />
        <p className="mt-1 text-xs text-neutral-600">{a.help}</p>
      </div>
      {result ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {result.text}
        </p>
      ) : null}
      <button type="button" className="btn-primary" disabled={busy || !brief.trim() || empty} onClick={generate}>
        {busy ? a.generating : a.generate}
      </button>
      <AiCreditsNote credits={credits} />
    </section>
  );
}
