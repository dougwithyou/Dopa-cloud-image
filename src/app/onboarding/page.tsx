import { redirect } from "next/navigation";
import { requireUser, getCreator } from "@/lib/auth";
import { hasSubscription } from "@/lib/subscription";
import { PlanPicker } from "@/components/plan-picker";
import { OnboardingForm } from "./form";
import { APP_NAME } from "@/lib/env";
import { getI18n } from "@/i18n/server";
import Link from "next/link";
import { onboardingEligibility } from "@/lib/growth/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.auth.onboarding.meta };
}

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { supabase, user } = await requireUser("/onboarding");
  const creator = await getCreator(supabase, user.id);
  if (creator && hasSubscription(creator)) redirect("/dashboard");
  const { checkout } = await searchParams;
  const { t } = await getI18n();
  const o = t.auth.onboarding;

  // Lista de espera: sin invitación todavía no puede crear su cuenta de fotógrafo.
  const elig = creator ? null : await onboardingEligibility(user);
  const founder = Boolean(creator?.founder || elig?.invite);
  if (elig && !elig.allowed) {
    const g = t.growth.gate;
    const q = user.email ? `?email=${encodeURIComponent(user.email)}` : "";
    return (
      <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
        <p className="text-sm font-semibold text-brand-500">{APP_NAME}</p>
        <div className="card mt-6 p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">{g.title}</h1>
          <p className="mt-2 text-neutral-600">{g.lead}</p>
          <Link href={`/unete${q}`} className="btn-primary mt-6 inline-flex px-6 py-3">
            {g.cta}
          </Link>
          <p className="mt-6 text-sm text-neutral-500">{g.haveInvite}</p>
        </div>
        <form action="/auth/signout" method="post" className="mt-6 text-center">
          <button className="text-sm text-neutral-500 hover:text-neutral-900">{g.signOut}</button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
      <p className="text-sm font-semibold text-brand-500">{APP_NAME}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{o.title}</h1>
      <p className="mt-2 text-neutral-600">
        {o.lead}
      </p>
      {checkout === "canceled" ? (
        <p className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {o.canceled}
        </p>
      ) : null}
      {founder ? <p className="mt-6 rounded-lg bg-dash-yellow-soft px-4 py-3 text-sm">{t.growth.home.founderNote}</p> : null}
      <div className="card mt-8 p-6 sm:p-8">
        <OnboardingForm businessName={creator?.business_name} plans={<PlanPicker defaultPlan={creator?.plan ?? "medium"} />} />
      </div>
      <form action="/auth/signout" method="post" className="mt-6 text-center">
        <button className="text-sm text-neutral-500 hover:text-neutral-900">{o.signOut}</button>
      </form>
    </main>
  );
}
