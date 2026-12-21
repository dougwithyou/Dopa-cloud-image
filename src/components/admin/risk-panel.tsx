import { getI18n } from "@/i18n/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resumeCharges } from "@/app/dashboard/admin/risk-actions";
import { SubmitButton } from "@/components/submit-button";

function money(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

/** Disputas, alertas de fraude y estudios con cobros pausados. Solo aparece si hay algo. */
export async function RiskPanel() {
  const { t, locale } = await getI18n();
  const k = t.admin.risk;
  const db = createAdminClient();
  const [{ data: rows }, { data: paused }] = await Promise.all([
    db
      .from("payment_disputes")
      .select("id, kind, stripe_object_id, stripe_payment_intent_id, creator_id, amount_cents, currency, reason, status, reversed_cents, refunded_cents, created_at")
      .order("created_at", { ascending: false })
      .limit(15),
    db.from("creators").select("id, business_name, charges_paused_at, charges_paused_reason").not("charges_paused_at", "is", null),
  ]);
  if (!rows?.length && !paused?.length) return null;
  const ids = [...new Set((rows ?? []).map((r) => r.creator_id).filter((v): v is string => Boolean(v)))];
  const { data: creators } = ids.length ? await db.from("creators").select("id, business_name").in("id", ids) : { data: [] };
  const studioName = new Map((creators ?? []).map((c) => [c.id, c.business_name]));
  const live = process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") ?? false;
  const stripeUrl = (path: string) => `https://dashboard.stripe.com/${live ? "" : "test/"}${path}`;
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale === "es" ? "es-US" : "en-US", { dateStyle: "medium" });

  return (
    <section className="card p-5 sm:p-6">
      {paused?.length ? (
        <div className="mb-6 rounded-xl border-2 border-dash-yellow p-4">
          <h2 className="text-lg font-semibold">{k.paused}</h2>
          <p className="mt-1 text-sm text-neutral-600">{k.pausedLead}</p>
          <ul className="mt-3 divide-y divide-black/5">
            {paused.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
                <span>
                  <span className="font-semibold">{c.business_name}</span>
                  {" · "}
                  {c.charges_paused_reason ?? ""} · {c.charges_paused_at ? date(c.charges_paused_at) : ""}
                </span>
                <form action={resumeCharges}>
                  <input type="hidden" name="creatorId" value={c.id} />
                  <SubmitButton className="btn-secondary" confirm={k.resumeConfirm}>
                    {k.resume}
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <h2 className="text-lg font-semibold">{k.title}</h2>
      <p className="mt-1 text-sm text-neutral-600">{k.lead}</p>
      {rows?.length ? (
        <ul className="mt-4 divide-y divide-black/5">
          {rows.map((r) => {
            const href =
              r.kind === "dispute"
                ? stripeUrl(`disputes/${r.stripe_object_id}`)
                : r.stripe_payment_intent_id
                  ? stripeUrl(`payments/${r.stripe_payment_intent_id}`)
                  : null;
            return (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-semibold">
                    {r.kind === "dispute" ? k.dispute : k.efw} · {money(r.amount_cents, r.currency)} · {r.status}
                  </p>
                  <p className="text-neutral-600">
                    {(r.creator_id && studioName.get(r.creator_id)) || "—"} · {r.reason ?? ""} · {date(r.created_at)}
                    {r.reversed_cents > 0 ? ` · ${k.reversed(money(r.reversed_cents, r.currency))}` : ""}
                    {r.refunded_cents > 0 ? ` · ${k.refunded(money(r.refunded_cents, r.currency))}` : ""}
                  </p>
                </div>
                {href ? (
                  <a href={href} target="_blank" rel="noopener" className="text-xs font-semibold text-neutral-900 underline underline-offset-2">
                    {k.openStripe}
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-neutral-500">{k.empty}</p>
      )}
    </section>
  );
}
