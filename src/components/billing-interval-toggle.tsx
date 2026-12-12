import { getI18n } from "@/i18n/server";

/**
 * Selector Mensual / Anual sin JS: dos radios `name="interval"`. Las tarjetas
 * de precio que están dentro del mismo `group/billing` muestran el precio que
 * toca con `group-has-[#<id>-year:checked]/billing:...`.
 */
export async function BillingIntervalToggle({ id, tone = "light" }: { id: string; tone?: "light" | "white" }) {
  const b = (await getI18n()).t.labels.billing;
  const pill =
    "flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-neutral-600 transition has-[:checked]:bg-neutral-950 has-[:checked]:text-white";
  return (
    <div
      role="radiogroup"
      aria-label={b.label}
      className={`inline-flex rounded-full p-1 ${tone === "white" ? "bg-white" : "bg-[#e6e6ea]"}`}
    >
      <label className={pill}>
        <input type="radio" name="interval" value="month" id={`${id}-month`} defaultChecked className="sr-only" />
        {b.month}
      </label>
      <label className={pill}>
        <input type="radio" name="interval" value="year" id={`${id}-year`} className="sr-only" />
        {b.year}
        <span className="rounded-full bg-dash-yellow px-2 py-0.5 text-[11px] font-semibold text-neutral-950">{b.save}</span>
      </label>
    </div>
  );
}
