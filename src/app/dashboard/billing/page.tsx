import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { PLANS, PROMO_MONTHS, TRIAL_DAYS, formatPrice, formatPromoPrice, isPaidPlan } from "@/lib/plans";
import { trialDaysFor } from "@/lib/growth/program";
import { purgeDate } from "@/lib/free-plan";
import { trialDaysLeft } from "@/lib/subscription";
import { formatBytes, formatDate } from "@/lib/format";
import { getUsage } from "@/lib/limits";
import { UsageMeter } from "@/components/usage-meter";
import { PlanPicker } from "@/components/plan-picker";
import { SubmitButton } from "@/components/submit-button";
import { BusinessNameForm } from "../forms";
import { CheckIcon } from "@/components/icons";
import { getI18n } from "@/i18n/server";
import { getAiCredits } from "@/lib/ai-credits";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.account.billing.meta };
}

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ notice?: string; checkout?: string }> }) {
  const { creator } = await requireCreator();
  const { notice, checkout } = await searchParams;
  const { t, locale } = await getI18n();
  const b = t.account.billing;
  const plan = isPaidPlan(creator.plan) ? PLANS[creator.plan] : null;
  const days = trialDaysLeft(creator);
  // En Gratis (o una cuenta antigua cancelada) se ofrece pasar a un plan de pago.
  const canUpgrade = !plan || creator.subscription_status === "canceled";
  const trialEligible = !creator.stripe_subscription_id;
  const trialLength = trialDaysFor({ founder: creator.founder, referred: Boolean(creator.referred_by_code) }, TRIAL_DAYS);
  const purgeOn = !plan && creator.downgraded_at ? purgeDate(creator.downgraded_at, creator.storage_purge_warned_at).toISOString() : null;
  const [usage, ai] = await Promise.all([getUsage(creator.id), getAiCredits(creator)]);
  const freeBytes = Math.max(0, creator.storage_limit_bytes - usage.storageUsedBytes);

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="dash-title">{b.title}</h1>

      {checkout === "canceled" && !plan ? (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">{b.checkoutCanceled}</p>
      ) : null}

      {purgeOn ? (
        <section className={`rounded-xl px-4 py-3 text-sm ${usage.storageUsedBytes > creator.storage_limit_bytes ? "bg-amber-50 text-amber-900" : "bg-neutral-50 text-neutral-700"}`}>
          <p className="font-semibold">{b.downgradedTitle}</p>
          <p className="mt-1">
            {usage.storageUsedBytes > creator.storage_limit_bytes
              ? b.overLimit(formatBytes(usage.storageUsedBytes), formatBytes(creator.storage_limit_bytes), formatDate(purgeOn, locale))
              : b.underLimit}
          </p>
        </section>
      ) : null}

      {notice === "use-portal" ? (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {b.usePortal}
        </p>
      ) : null}

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">{b.usage}</h2>
        <UsageMeter label={b.storage} used={usage.storageUsedBytes} limit={creator.storage_limit_bytes} format={formatBytes} unlimitedLabel={t.dash.unlimited} />
        <p className="-mt-2 text-xs text-neutral-500">{b.freeLeft(formatBytes(freeBytes))}</p>
        <UsageMeter label={b.clients} used={usage.clientCount} limit={creator.client_limit} unlimitedLabel={t.dash.unlimited} />
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">{b.subscription}</h2>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-neutral-500">{b.currentPlan}</p>
            <p className="text-xl font-semibold">
              {t.labels.planName[creator.plan]} · {plan ? formatPrice(plan) : b.freePrice}
              {plan ? b.perMonth : null}
            </p>
            {plan && creator.subscription_status === "trialing" ? (
              <p className="mt-1 text-sm text-neutral-600">{t.labels.planPromo.firstCharges(PROMO_MONTHS, formatPromoPrice(plan))}</p>
            ) : null}
          </div>
          {plan ? <span className="badge bg-neutral-100 text-neutral-700">{t.labels.subscriptionStatus[creator.subscription_status]}</span> : null}
        </div>

        {days !== null ? (
          <div className="rounded-xl bg-neutral-50 p-4">
            <p className="text-3xl font-bold">{days}</p>
            <p className="text-sm text-neutral-600">
              {b.trialLeft(days, formatDate(creator.trial_ends_at, locale))}
            </p>
          </div>
        ) : null}

        {creator.subscription_status === "past_due" ? (
          <p className="text-sm text-red-700">
            {b.pastDue}
            {creator.portal_access_until ? b.clientsKeepUntil(formatDate(creator.portal_access_until, locale)) : ""}
          </p>
        ) : null}

        <ul className="text-sm text-neutral-600">
          {t.labels.planHighlights[creator.plan].map((h) => (
            <li key={h} className="flex items-start gap-1.5"><CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-600" />{h}</li>
          ))}
        </ul>

        <div className="rounded-xl bg-dash-blue-soft px-4 py-3 text-sm">
          <p className="font-semibold">
            ✦ {ai.unlimited ? t.bookings.editor.ai.unlimited : t.bookings.editor.ai.credits(ai.remaining, ai.limit)}
          </p>
          <p className="text-xs text-neutral-600">
            {ai.trial
              ? t.bookings.editor.ai.trialNote
              : ai.resetsAt
                ? t.bookings.editor.ai.resetsOn(formatDate(ai.resetsAt, locale))
                : null}
          </p>
        </div>

        {plan ? <p className="text-xs text-neutral-500">{t.labels.planPromo.changeNote}</p> : null}

        {plan && creator.stripe_customer_id ? (
          <form action="/api/stripe/portal" method="post">
            <SubmitButton className="btn-primary" pendingLabel={b.opening}>
              {b.manage}
            </SubmitButton>
          </form>
        ) : null}
      </section>

      {canUpgrade ? (
        <section id="planes" className="card space-y-4 p-6">
          <h2 className="font-semibold">{plan ? b.reactivate : b.upgradeTitle}</h2>
          <p className="text-sm text-neutral-600">{trialEligible ? b.upgradeTrial(trialLength) : b.upgradeNoTrial}</p>
          <form action="/api/stripe/checkout" method="post" className="space-y-4">
            <PlanPicker defaultPlan={plan ? creator.plan : "medium"} />
            <SubmitButton className="btn-brand" pendingLabel={b.openingCheckout}>
              {trialEligible ? b.startTrial(trialLength) : b.subscribe}
            </SubmitButton>
          </form>
          {creator.stripe_customer_id ? (
            <form action="/api/stripe/portal" method="post">
              <SubmitButton className="btn-secondary" pendingLabel={b.opening}>
                {b.manage}
              </SubmitButton>
            </form>
          ) : null}
        </section>
      ) : null}

      <section className="card flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">{t.growth.referrals.billingCard}</p>
        <Link href="/dashboard/referidos" className="btn-secondary whitespace-nowrap">
          {t.growth.referrals.billingCta}
        </Link>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-semibold">{b.business}</h2>
        <BusinessNameForm value={creator.business_name} />
      </section>
    </div>
  );
}
