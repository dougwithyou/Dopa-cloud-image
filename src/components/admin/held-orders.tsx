import { getI18n } from "@/i18n/server";
import { formatUsd } from "@/lib/print-pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { refundHeldOrder, releaseOrder } from "@/app/dashboard/admin/order-actions";
import { SubmitButton } from "@/components/submit-button";

/** Pedidos de la tienda que Stripe marcó como riesgosos y esperan revisión. */
export async function HeldOrders() {
  const { t } = await getI18n();
  const h = t.admin.held;
  const db = createAdminClient();
  const { data: orders } = await db
    .from("print_orders")
    .select("id, creator_id, reference, total_cents, buyer_email, stripe_payment_intent_id, stripe_risk_level, stripe_risk_score, paid_at")
    .eq("status", "review")
    .order("paid_at", { ascending: true })
    .limit(50);
  if (!orders?.length) return null;
  const { data: creators } = await db.from("creators").select("id, business_name").in("id", [...new Set(orders.map((o) => o.creator_id))]);
  const studioName = new Map((creators ?? []).map((c) => [c.id, c.business_name]));
  const live = process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") ?? false;
  return (
    <section className="card border-2 border-dash-yellow p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{h.title}</h2>
      <p className="mt-1 text-sm text-neutral-600">{h.lead}</p>
      <ul className="mt-4 divide-y divide-black/5">
        {orders.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="text-sm">
              <p className="font-semibold">
                {o.reference} · {formatUsd(o.total_cents)}
              </p>
              <p className="text-neutral-600">
                {studioName.get(o.creator_id) ?? ""} · {o.buyer_email} ·{" "}
                {h.risk(o.stripe_risk_level ?? "?", o.stripe_risk_score != null ? ` (${o.stripe_risk_score}/100)` : "")}
              </p>
              {o.stripe_payment_intent_id ? (
                <a
                  href={`https://dashboard.stripe.com/${live ? "" : "test/"}payments/${o.stripe_payment_intent_id}`}
                  target="_blank"
                  rel="noopener"
                  className="text-xs font-semibold text-neutral-900 underline underline-offset-2"
                >
                  {h.openStripe}
                </a>
              ) : null}
            </div>
            <div className="flex gap-2">
              <form action={releaseOrder}>
                <input type="hidden" name="orderId" value={o.id} />
                <SubmitButton className="btn-primary">{h.release}</SubmitButton>
              </form>
              <form action={refundHeldOrder}>
                <input type="hidden" name="orderId" value={o.id} />
                <SubmitButton className="btn-secondary" confirm={h.refundConfirm}>
                  {h.refund}
                </SubmitButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
