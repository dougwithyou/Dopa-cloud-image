"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { intlLocale } from "@/i18n/config";
import type { AiCredits } from "@/lib/ai-credits";

/** Saldo de créditos de IA, debajo del botón de "Rellenar / Escribir con IA". */
export function AiCreditsNote({ credits }: { credits: AiCredits }) {
  const { t, locale } = useI18n();
  const a = t.bookings.editor.ai;
  const date = credits.resetsAt
    ? new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(credits.resetsAt))
    : null;
  const empty = credits.remaining <= 0;
  if (credits.unlimited) {
    return <p className="px-3 py-2 text-xs font-semibold text-neutral-900">{a.unlimited}</p>;
  }
  return (
    <div className={`rounded-xl px-3 py-2 text-xs ${empty ? "bg-white text-neutral-900" : "text-neutral-600"}`}>
      <p className="font-semibold text-neutral-900">
        {empty ? a.noCredits : a.credits(credits.remaining, credits.limit)}
      </p>
      <p className="mt-0.5">
        {credits.trial ? a.trialNote : date ? a.resetsOn(date) : null} {empty ? null : a.cost}
      </p>
      {empty && !credits.trial ? (
        <Link href="/dashboard/billing" className="mt-1 inline-block font-semibold underline">
          {a.upgrade}
        </Link>
      ) : null}
    </div>
  );
}
