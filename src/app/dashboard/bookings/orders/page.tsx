import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { productCopy } from "@/lib/bookings/pricing";
import { SubmitButton } from "@/components/submit-button";
import { setOrderDelivered } from "../ops-actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.orders.meta };
}

const FILTERS = ["pending", "delivered", "all"] as const;

/** Extras pagados por entregar (traído de Orders de Dopa Booking). */
export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const o = t.bookings.orders;
  const tz = safeTimeZone(creator.timezone);
  const { f } = await searchParams;
  const filter = FILTERS.find((x) => x === f) ?? "pending";

  const { data: orders } = await supabase
    .from("upsell_orders")
    .select("id, booking_id, product_id, quantity, amount_cents, currency, fulfilled_at, created_at")
    .eq("status", "paid")
    .order("created_at", { ascending: false })
    .limit(500);
  const all = orders ?? [];
  const bookingIds = [...new Set(all.map((x) => x.booking_id))];
  const productIds = [...new Set(all.map((x) => x.product_id))];
  const [{ data: bookings }, { data: products }] = await Promise.all([
    bookingIds.length ? supabase.from("bookings").select("id, customer_id").in("id", bookingIds) : Promise.resolve({ data: [] }),
    productIds.length
      ? supabase.from("booking_products").select("id, name, name_es, description, description_es").in("id", productIds)
      : Promise.resolve({ data: [] }),
  ]);
  const customerIds = [...new Set((bookings ?? []).map((b) => b.customer_id).filter((x): x is string => Boolean(x)))];
  const { data: customers } = customerIds.length
    ? await supabase.from("customers").select("id, name, email").in("id", customerIds)
    : { data: [] };
  const customerOfBooking = new Map((bookings ?? []).map((b) => [b.id, (customers ?? []).find((c) => c.id === b.customer_id) ?? null]));
  const productById = new Map((products ?? []).map((p) => [p.id, p]));

  const pendingCount = all.filter((x) => !x.fulfilled_at).length;
  const visible = all.filter((x) => (filter === "all" ? true : filter === "delivered" ? Boolean(x.fulfilled_at) : !x.fulfilled_at));
  const money = (cents: number, currency: string) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {o.title}
          {pendingCount ? <sup>({pendingCount})</sup> : null}
        </h1>
        <p className="mt-2 max-w-xl text-neutral-500">{o.help}</p>
      </div>
      <div className="seg">
        {FILTERS.map((x) => (
          <Link key={x} href={x === "pending" ? "/dashboard/bookings/orders" : `/dashboard/bookings/orders?f=${x}`} aria-current={filter === x ? "page" : undefined}>
            {o.filter[x]}
            {x === "pending" && pendingCount ? ` (${pendingCount})` : ""}
          </Link>
        ))}
      </div>
      {visible.length ? (
        <ul className="space-y-3">
          {visible.map((x) => {
            const p = productById.get(x.product_id);
            const c = customerOfBooking.get(x.booking_id);
            return (
              <li key={x.id} className="card flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {p ? productCopy(p, locale).name : "—"} × {x.quantity}{" "}
                    <span className={`badge ml-1 ${x.fulfilled_at ? "bg-green-50 text-green-800" : "bg-dash-yellow-soft"}`}>
                      {x.fulfilled_at ? o.delivered : o.toDeliver}
                    </span>
                  </p>
                  <p className="mt-1 truncate text-sm">
                    <Link href={`/dashboard/bookings/${x.booking_id}`} className="font-medium underline">
                      {c?.name || c?.email || "—"}
                    </Link>
                    {c?.name && c.email ? <span className="text-neutral-500"> · {c.email}</span> : null}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {money(x.amount_cents, x.currency)} · {o.purchased(formatStudioDate(x.created_at, locale, tz))}
                  </p>
                </div>
                <form action={setOrderDelivered}>
                  <input type="hidden" name="id" value={x.id} />
                  <input type="hidden" name="delivered" value={x.fulfilled_at ? "0" : "1"} />
                  <SubmitButton className={x.fulfilled_at ? "btn-ghost text-sm" : "btn-secondary text-sm"}>
                    {x.fulfilled_at ? o.markUndelivered : `✓ ${o.markDelivered}`}
                  </SubmitButton>
                </form>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-neutral-500">{filter === "pending" ? o.emptyPending : o.empty}</p>
      )}
    </div>
  );
}
