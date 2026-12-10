import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getI18n } from "@/i18n/server";
import { SignupForm } from "../forms";
import { TRIAL_DAYS } from "@/lib/plans";
import { normalizeCode, trialDaysFor } from "@/lib/growth/program";
import { codeOpensSignup, findInvite, findReferralCode, getRegistrationMode, refCookie } from "@/lib/growth/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.auth.signup.meta };
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; invite?: string; ref?: string }>;
}) {
  const { t } = await getI18n();
  const a = t.auth.signup;
  const sp = await searchParams;
  // Correo escrito en la portada (?email=): solo se usa si es válido.
  const email = z.email().max(254).safeParse(sp.email);
  const invite = await findInvite(sp.invite);
  const refCode = normalizeCode(sp.ref) ?? (await refCookie());
  const referral = await findReferralCode(refCode);

  // Con lista de espera, sin invitación ni código de embajador: a la lista.
  if ((await getRegistrationMode()) === "waitlist" && !invite && !codeOpensSignup(referral)) {
    const q = new URLSearchParams({ ...(email.success ? { email: email.data } : {}), ...(refCode ? { ref: refCode } : {}) });
    redirect(`/unete${q.size ? `?${q}` : ""}`);
  }

  const trialDays = trialDaysFor({ founder: Boolean(invite), referred: Boolean(referral) }, TRIAL_DAYS);
  const defaultEmail = invite?.email ?? (email.success ? email.data : "");
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">{a.title}</h1>
      <p className="mb-6 text-sm text-neutral-500">{a.lead(trialDays)}</p>
      {invite ? (
        <p className="mb-4 rounded-lg bg-dash-yellow-soft px-3 py-2 text-sm">{t.growth.signup.invited(invite.email)}</p>
      ) : referral ? (
        <p className="mb-4 rounded-lg bg-dash-blue-soft px-3 py-2 text-sm">{t.growth.signup.referred(referral.code)}</p>
      ) : null}
      <SignupForm defaultEmail={defaultEmail} invite={invite?.invite_token ?? null} refCode={referral?.code ?? null} />
      <p className="mt-6 text-center text-sm text-neutral-500">
        {a.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-neutral-900">
          {a.signIn}
        </Link>
      </p>
    </>
  );
}
