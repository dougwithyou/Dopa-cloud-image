import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { invoiceNumberLabel } from "@/lib/bookings/pricing";
import { formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { INVOICE_BADGE } from "@/components/bookings/invoice-badge";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.invoices.meta };
}

export default async function InvoicesPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const f = t.bookings.invoices;
  const tz = safeTimeZone(creator.timezone);
  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, number, title, client_name, client_email, total_cents, currency, status, created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  const money = (c: number, cur: string) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: cur.toUpperCase() }).format(c / 100);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="dash-title">
            {f.title}
            {invoices?.length ? <sup>({invoices.length})</sup> : null}
          </h1>
          <p className="mt-2 max-w-xl text-neutral-500">{f.help}</p>
        </div>
        <Link href="/dashboard/bookings/invoices/new" className="btn-primary">+ {f.new}</Link>
      </div>
      {invoices?.length ? (
        <ul className="space-y-2">
          {invoices.map((inv) => (
            <li key={inv.id}>
              <Link href={`/dashboard/bookings/invoices/${inv.id}`} className="card flex flex-wrap items-center gap-3 p-4 transition hover:-translate-y-0.5">
                <span className="font-mono text-sm text-neutral-500">{invoiceNumberLabel(inv.number)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{inv.title}</span>
                  <span className="block truncate text-sm text-neutral-500">
                    {inv.client_name || inv.client_email} · {formatStudioDate(inv.created_at, locale, tz)}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{money(inv.total_cents, inv.currency)}</span>
                <span className={`badge ${INVOICE_BADGE[inv.status]}`}>{f.status[inv.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-neutral-500">{f.empty}</p>
      )}
    </div>
  );
}
