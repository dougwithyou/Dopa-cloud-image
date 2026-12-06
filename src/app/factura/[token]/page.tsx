import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchInvoiceByToken } from "@/lib/bookings/invoices";
import { bookingsDb } from "@/lib/bookings/server";
import { invoiceNumberLabel, lineTotalCents, subtotalCents } from "@/lib/bookings/pricing";
import { formatSlotDateTime, safeTimeZone } from "@/lib/bookings/time";
import { getMessages } from "@/i18n/messages";
import { InvoicePayButton } from "@/components/public/invoice-pay-button";
import { allowedOnHost } from "@/lib/domains/request";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

/**
 * Factura pública (/factura/{token}): detalle y botón para pagar con Stripe.
 * El token es largo y aleatorio; no se muestran datos de otras facturas.
 */
export default async function PublicInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const { token } = await params;
  const { paid } = await searchParams;
  const db = bookingsDb();
  const invoice = await fetchInvoiceByToken(db, token);
  if (!invoice) notFound();
  const [{ data: studio }, { data: slot }, { data: location }] = await Promise.all([
    db.from("creators").select("business_name, timezone").eq("id", invoice.creator_id).maybeSingle(),
    invoice.slot_id ? db.from("availability_slots").select("start_time").eq("id", invoice.slot_id).maybeSingle() : Promise.resolve({ data: null }),
    invoice.location_id ? db.from("locations").select("name").eq("id", invoice.location_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (!studio || !(await allowedOnHost(invoice.creator_id))) notFound();
  // La factura se muestra en su propio idioma (el que eligió el estudio).
  const locale = invoice.locale;
  const p = getMessages(locale).bookings.invoices.public;
  const f = getMessages(locale).bookings.invoices;
  const tz = safeTimeZone(studio.timezone);
  const money = (c: number) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: invoice.currency.toUpperCase() }).format(c / 100);
  const subtotal = subtotalCents(invoice.items);
  const isPaid = invoice.status === "paid" || paid === "1";

  return (
    <main className="flex min-h-dvh items-start justify-center bg-parchment px-4 py-12 text-ink sm:py-20">
      <article className="w-full max-w-lg border border-ink/10 bg-white/70 p-6 sm:p-10">
        <header className="mb-8">
          <span className="font-display text-sm font-black tracking-[0.04em] uppercase">{studio.business_name}</span>
          <h1 className="mt-4 font-display text-3xl font-black">{invoice.title}</h1>
          <p className="mt-1 font-body text-xs tracking-[0.14em] text-ink/50 uppercase">
            {f.number} {invoiceNumberLabel(invoice.number)}
          </p>
        </header>

        <dl className="mb-6 space-y-2 font-body text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink/50">{p.billedTo}</dt>
            <dd className="text-right">{invoice.client_name || invoice.client_email}</dd>
          </div>
          {slot ? (
            <div className="flex justify-between gap-4">
              <dt className="text-ink/50">{p.session}</dt>
              <dd className="text-right">{[location?.name, formatSlotDateTime(slot.start_time, locale, tz)].filter(Boolean).join(" — ")}</dd>
            </div>
          ) : null}
          {invoice.due_date ? (
            <div className="flex justify-between gap-4">
              <dt className="text-ink/50">{p.due}</dt>
              <dd>{invoice.due_date}</dd>
            </div>
          ) : null}
        </dl>

        <ul className="divide-y divide-ink/10 border-y border-ink/10 font-body text-sm">
          {invoice.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-4 py-3">
              <span>{item.description}{item.quantity > 1 ? ` × ${item.quantity}` : ""}</span>
              <span className="tabular-nums">{money(lineTotalCents(item))}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 font-body text-sm">
          {invoice.discount_cents > 0 ? (
            <>
              <p className="flex justify-between text-ink/60"><span>{f.subtotal}</span><span className="tabular-nums">{money(subtotal)}</span></p>
              <p className="flex justify-between text-ink/60"><span>{f.discount.replace(/\s*\(USD\)/, "")}</span><span className="tabular-nums">−{money(subtotal - invoice.total_cents)}</span></p>
            </>
          ) : null}
          <p className="flex justify-between pt-1 font-display text-2xl font-black">
            <span>{f.total}</span>
            <span className="tabular-nums">{money(invoice.total_cents)}</span>
          </p>
        </div>
        {invoice.notes ? <p className="mt-6 font-body text-sm whitespace-pre-line text-ink/70">{invoice.notes}</p> : null}

        <div className="mt-8">
          {invoice.status === "void" ? (
            <p className="border border-ink/15 px-4 py-3 text-center font-body text-sm text-ink/60">{p.void}</p>
          ) : isPaid ? (
            <p className="border border-moss/30 bg-moss/10 px-4 py-3 text-center font-body text-sm font-semibold">✓ {p.paid}</p>
          ) : (
            <InvoicePayButton token={invoice.token} label={`${p.pay} ${money(invoice.total_cents)}`} />
          )}
        </div>
      </article>
    </main>
  );
}
