import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { localizedPath } from "@/lib/seo";
import { APP_NAME } from "@/lib/env";
import { publicPageMetadata } from "@/lib/seo-metadata";
import { CheckIcon } from "@/components/icons";
import { AmbassadorForm } from "./form";

export async function generateMetadata() {
  const { t, locale } = await getI18n();
  return publicPageMetadata("/ambassadors", locale, { title: `${t.growth.ambassadors.meta} · ${APP_NAME}`, description: t.growth.ambassadors.lead });
}

const TIER_TONE = { ambassador: "bg-dash-yellow", educator: "bg-dash-blue" } as const;

export default async function AmbassadorsPage() {
  const { t, locale } = await getI18n();
  const a = t.growth.ambassadors;
  return (
    <div className="space-y-5">
      <section className="card p-6 sm:p-8">
        <p className="text-sm font-semibold text-brand-500">{a.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{a.title}</h1>
        <p className="mt-2 text-neutral-600">{a.lead}</p>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        {(["ambassador", "educator"] as const).map((tier) => {
          const info = a.tiers[tier];
          return (
            <div key={tier} className="card p-6">
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TIER_TONE[tier]}`}>{info.name}</span>
              <p className="mt-3 text-sm text-neutral-600">{info.who}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {info.perks.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">{a.requirementsTitle}</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-neutral-700">
          {a.requirements.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <h2 className="mt-6 text-lg font-semibold">{a.disclosureTitle}</h2>
        <p className="mt-2 text-sm text-neutral-700">{a.disclosure}</p>
        <h2 className="mt-6 text-lg font-semibold">{a.reviewTitle}</h2>
        <ol className="mt-3 space-y-2 text-sm text-neutral-700">
          {a.review.map((r, i) => (
            <li key={r} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-xs font-semibold text-white">
                {i + 1}
              </span>
              {r}
            </li>
          ))}
        </ol>
        <p className="mt-6 rounded-xl bg-dash-bg px-4 py-3 text-sm text-neutral-700">{a.lookFor}</p>
      </section>

      <section id="solicitud" className="card scroll-mt-6 p-6 sm:p-8">
        <h2 className="mb-5 text-xl font-semibold">{a.formTitle}</h2>
        <AmbassadorForm />
      </section>

      <p className="text-center text-sm text-neutral-600">
        {a.waitlistCta}{" "}
        <Link href={localizedPath("/join", locale)} className="font-semibold text-neutral-900 underline underline-offset-2">
          {a.waitlistLink}
        </Link>
      </p>
    </div>
  );
}
