import { PLANS, PLAN_IDS, PROMO_MONTHS, formatPrice, formatPromoPrice, type PlanId } from "@/lib/plans";
import { CheckIcon } from "@/components/icons";
import { getI18n } from "@/i18n/server";

/** Tarjetas de selección de plan (radio inputs nativos, sin JS). */
export async function PlanPicker({ defaultPlan = "medium" }: { defaultPlan?: PlanId }) {
  const { t } = await getI18n();
  return (
    <fieldset className="grid gap-3 sm:grid-cols-3">
      <legend className="label mb-2">{t.auth.onboarding.choosePlan}</legend>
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
              <span className="rounded-full bg-dash-yellow-soft px-2 py-0.5 text-[11px] font-medium">{t.labels.planPromo.badge(PROMO_MONTHS)}</span>
            </span>
            <span className="text-2xl font-bold">
              {formatPromoPrice(plan)}
              <span className="text-sm font-normal text-neutral-500">{t.auth.onboarding.perMonth}</span>
            </span>
            <span className="-mt-1 text-xs text-neutral-500">
              {t.labels.planPromo.then(formatPrice(plan))}
            </span>
            <ul className="space-y-1 text-xs text-neutral-600">
              {t.labels.planHighlights[id].map((h) => (
                <li key={h} className="flex items-start gap-1.5"><CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-600" />{h}</li>
              ))}
            </ul>
          </label>
        );
      })}
      <p className="text-xs text-neutral-500 sm:col-span-3">{t.labels.planPromo.changeNote}</p>
    </fieldset>
  );
}
