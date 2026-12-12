import { PLANS, PLAN_IDS, PROMO_MONTHS, formatAnnualMonthly, formatAnnualPrice, formatPrice, formatPromoPrice, type PlanId } from "@/lib/plans";
import { CheckIcon } from "@/components/icons";
import { BillingIntervalToggle } from "@/components/billing-interval-toggle";
import { getI18n } from "@/i18n/server";

/** Tarjetas de selección de plan y forma de pago (radio inputs nativos, sin JS). */
export async function PlanPicker({ defaultPlan = "medium" }: { defaultPlan?: PlanId }) {
  const { t } = await getI18n();
  const b = t.labels.billing;
  // Visible solo con Mensual / solo con Anual (ver BillingIntervalToggle).
  const monthly = "group-has-[#plan-interval-year:checked]/billing:hidden";
  const yearly = "hidden group-has-[#plan-interval-year:checked]/billing:block";
  return (
    <fieldset className="group/billing grid gap-3 sm:grid-cols-3">
      <legend className="label mb-2">{t.auth.onboarding.choosePlan}</legend>
      <div className="sm:col-span-3">
        <BillingIntervalToggle id="plan-interval" />
      </div>
      {PLAN_IDS.map((id) => {
        const plan = PLANS[id];
        return (
          <label
            key={id}
            className="card relative flex cursor-pointer flex-col gap-2 p-4 transition has-[:checked]:border-neutral-900 has-[:checked]:ring-2 has-[:checked]:ring-neutral-900/10"
          >
            <input type="radio" name="plan" value={id} defaultChecked={id === defaultPlan} className="sr-only" />
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">{t.labels.planName[id]}</span>
              <span className={`rounded-full bg-dash-yellow-soft px-2 py-0.5 text-[11px] font-medium ${monthly}`}>{t.labels.planPromo.badge(PROMO_MONTHS)}</span>
              <span className={`rounded-full bg-dash-yellow-soft px-2 py-0.5 text-[11px] font-medium ${yearly}`}>{b.save}</span>
            </span>
            <span className={monthly}>
              <span className="block text-2xl font-bold">
                {formatPromoPrice(plan)}
                <span className="text-sm font-normal text-neutral-500">{t.auth.onboarding.perMonth}</span>
              </span>
              <span className="block text-xs text-neutral-500">{t.labels.planPromo.then(formatPrice(plan))}</span>
            </span>
            <span className={yearly}>
              <span className="block text-2xl font-bold">
                {formatAnnualPrice(plan)}
                <span className="text-sm font-normal text-neutral-500">{b.perYear}</span>
              </span>
              <span className="block text-xs text-neutral-500">{b.yearEquiv(formatAnnualMonthly(plan))}</span>
            </span>
            <ul className="space-y-1 text-xs text-neutral-600">
              {t.labels.planHighlights[id].map((h) => (
                <li key={h} className="flex items-start gap-1.5"><CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-600" />{h}</li>
              ))}
            </ul>
          </label>
        );
      })}
      <p className={`text-xs text-neutral-500 sm:col-span-3 ${monthly}`}>{t.labels.planPromo.changeNote}</p>
      <p className={`text-xs text-neutral-500 sm:col-span-3 ${yearly}`}>{b.yearNote}</p>
    </fieldset>
  );
}
