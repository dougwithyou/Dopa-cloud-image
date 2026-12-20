import Link from "next/link";
import { z } from "zod";
import { getI18n } from "@/i18n/server";
import { localizedPath } from "@/lib/seo";
import { APP_NAME } from "@/lib/env";
import { publicPageMetadata } from "@/lib/seo-metadata";
import { createAdminClient } from "@/lib/supabase/admin";
import { CheckIcon } from "@/components/icons";
import { FOUNDER_TRIAL_DAYS, normalizeCode } from "@/lib/growth/program";
import { findReferralCode, refCookie } from "@/lib/growth/server";
import { JoinForm } from "./form";

export async function generateMetadata() {
  const { t, locale } = await getI18n();
  return publicPageMetadata("/join", locale, { title: `${t.growth.join.meta} · ${APP_NAME}`, description: t.growth.join.lead });
}

/** Nombre de quien invitó: otra persona de la lista o un fotógrafo. */
async function referrerName(code: string | null): Promise<string | null> {
  if (!code) return null;
  const admin = createAdminClient();
  const { data: entry } = await admin.from("waitlist_entries").select("name").eq("share_code", code).maybeSingle();
  if (entry) return entry.name.split(/\s+/)[0] ?? null;
  const ref = await findReferralCode(code);
  if (!ref) return null;
  const { data: creator } = await admin.from("creators").select("business_name").eq("id", ref.creator_id).maybeSingle();
  return creator?.business_name ?? null;
}

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ ref?: string; email?: string }> }) {
  const { t, locale } = await getI18n();
  const j = t.growth.join;
  const sp = await searchParams;
  const refCode = normalizeCode(sp.ref) ?? (await refCookie());
  const name = await referrerName(refCode);
  const email = z.email().max(254).safeParse(sp.email);

  return (
    <div className="space-y-5">
      <section className="card p-6 sm:p-8">
        <p className="text-sm font-semibold text-brand-500">{j.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{j.title}</h1>
        <p className="mt-2 text-neutral-600">{j.lead}</p>
        {name ? <p className="mt-4 rounded-lg bg-dash-yellow-soft px-4 py-3 text-sm">{j.referredBy(name)}</p> : null}
        <div className="mt-6 rounded-2xl bg-dash-bg p-4 sm:p-5">
          <p className="text-sm font-semibold">{j.perksTitle}</p>
          <ul className="mt-3 space-y-2 text-sm text-neutral-700">
            {j.perks(FOUNDER_TRIAL_DAYS).map((p) => (
              <li key={p} className="flex items-start gap-2.5">
                <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dash-yellow">
                  <CheckIcon className="h-3 w-3" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="card p-6 sm:p-8">
        <JoinForm refCode={name ? refCode : null} defaultEmail={email.success ? email.data : ""} />
      </section>
      <p className="text-center text-sm text-neutral-600">
        {j.ambassadorCta}{" "}
        <Link href={localizedPath("/ambassadors", locale)} className="font-semibold text-neutral-900 underline underline-offset-2">
          {j.ambassadorLink}
        </Link>
        <span className="mx-2 text-neutral-300">·</span>
        {j.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-neutral-900 underline underline-offset-2">
          {j.signIn}
        </Link>
      </p>
    </div>
  );
}
