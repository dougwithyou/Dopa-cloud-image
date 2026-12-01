import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { formatDiscountValue, isDiscountUsable } from "@/lib/bookings/pricing";
import { formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { pickText } from "@/lib/landing/copy";
import { SubmitButton } from "@/components/submit-button";
import { CreateDiscountForm } from "@/components/bookings/discount-form";
import { deleteDiscount, setDiscountActive } from "../landing-actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.discounts.meta };
}

export default async function DiscountsPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const d = t.bookings.discounts;
  const tz = safeTimeZone(creator.timezone);
  const [{ data: codes }, { data: pages }] = await Promise.all([
    supabase.from("discount_codes").select("*").order("created_at", { ascending: false }),
    supabase.from("landing_pages").select("id, slug, headline_en, headline_es").neq("status", "archived").order("created_at"),
  ]);
  const landingTitle = new Map(
    (pages ?? []).map((p) => [p.id, pickText(locale, p.headline_en, p.headline_es).replaceAll("**", "") || p.slug]),
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {d.title}
          {codes?.length ? <sup>({codes.length})</sup> : null}
        </h1>
        <p className="mt-2 max-w-xl text-neutral-500">{d.help}</p>
      </div>

      {codes?.length ? (
        <ul className="space-y-3">
          {codes.map((c) => {
            const expired = Boolean(c.expires_at && Date.parse(c.expires_at) <= Date.now());
            const usable = isDiscountUsable(c);
            return (
              <li key={c.id} className="card flex flex-wrap items-center gap-4 p-4">
                <span className="rounded-xl bg-dash-yellow-soft px-3 py-2 font-mono text-sm font-semibold">{c.code}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    −{formatDiscountValue(c)}{" "}
                    <span className={`badge ${usable ? "bg-green-50 text-green-800" : "bg-neutral-100 text-neutral-500"}`}>
                      {expired ? d.expired : c.is_active ? d.active : d.inactive}
                    </span>
                  </p>
                  <p className="text-sm text-neutral-500">
                    {[
                      d.used(c.times_used, c.max_uses),
                      c.expires_at && !expired ? d.expiresOn(formatStudioDate(c.expires_at, locale, tz)) : null,
                      c.promo_param ? `?promo=${c.promo_param}` : null,
                      c.landing_page_id ? landingTitle.get(c.landing_page_id) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <form action={setDiscountActive}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="active" value={c.is_active ? "false" : "true"} />
                    <SubmitButton className="btn-ghost px-3 text-sm">{c.is_active ? d.deactivate : d.activate}</SubmitButton>
                  </form>
                  <form action={deleteDiscount}>
                    <input type="hidden" name="id" value={c.id} />
                    <SubmitButton className="btn-ghost px-3 text-sm text-red-600" confirm={d.confirmDelete}>{d.delete}</SubmitButton>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-neutral-500">{d.empty}</p>
      )}

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">{d.add}</h2>
        <CreateDiscountForm landings={[...landingTitle.entries()].map(([id, title]) => ({ id, title }))} />
      </section>
    </div>
  );
}
