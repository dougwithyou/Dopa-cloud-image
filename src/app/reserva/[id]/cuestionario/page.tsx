import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { themeToStyle } from "@/lib/landing/theme";
import { loadBookingForPublicPage } from "@/lib/bookings/public";
import { loadBookingQuestionnaire } from "@/lib/forms/server";
import { QuestionnaireForm } from "@/components/public/questionnaire/QuestionnaireForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

/** Cuestionario para el cliente después de reservar (enlace en la confirmación y en el correo). */
export default async function QuestionnairePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = await getLocale();
  const [data, q] = await Promise.all([loadBookingForPublicPage(id), loadBookingQuestionnaire(id, locale)]);
  if (!data || !q) notFound();
  const t = await getTranslations({ locale, namespace: "questionnaire" });
  const tc = await getTranslations({ locale, namespace: "confirmation" });
  const home = data.studio.booking_slug ? `/${data.studio.booking_slug}` : "/";

  return (
    <main style={themeToStyle(data.page?.theme)} className="min-h-dvh bg-parchment px-6 py-14 text-ink">
      <div className="mx-auto max-w-xl">
        <span className="font-display text-sm font-black uppercase tracking-[0.14em] text-clay">{data.studio.business_name}</span>
        <p className="mt-6 font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/50">{t("eyebrow")}</p>
        <h1 className="mt-2 font-display text-4xl font-black">{t("title")}</h1>
        <p className="mt-3 font-body text-sm leading-relaxed text-ink/70">{t("lead")}</p>
        <div className="mt-10">
          <QuestionnaireForm
            bookingId={q.bookingId}
            locale={locale}
            questions={q.questions}
            previous={q.previous}
            answered={q.answered}
            copy={{
              required: t("required"),
              send: t("send"),
              update: t("update"),
              sending: t("sending"),
              sent: t("sent"),
              sentEdit: t("sentEdit"),
              missing: t("missing"),
              error: t("error"),
            }}
          />
        </div>
        <Link href={home} className="mt-12 inline-block font-body text-xs uppercase tracking-[0.14em] text-ink/50 hover:text-ink">
          {tc("backHome", { studio: data.studio.business_name })}
        </Link>
      </div>
    </main>
  );
}
