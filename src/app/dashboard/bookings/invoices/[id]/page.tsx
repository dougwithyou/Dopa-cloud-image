import Link from "next/link";
import { z } from "zod";
import { requireCreator } from "@/lib/auth";
import { limitsFor } from "@/lib/plans";
import { getI18n } from "@/i18n/server";
import { invoiceNumberLabel } from "@/lib/bookings/pricing";
import { formatSlotDateTime, formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { invoicePayUrl } from "@/lib/bookings/urls";
import { studioLinks } from "@/lib/domains/urls";
import { BackLink } from "@/components/back-home";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton } from "@/components/submit-button";
import { InvoiceForm } from "@/components/bookings/invoice-form";
import { invoiceAction } from "../../ops-actions";
import { INVOICE_BADGE } from "@/components/bookings/invoice-badge";
import { lineTotalCents } from "@/lib/bookings/pricing";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.invoices.number };
}

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const f = t.bookings.invoices;
  const tz = safeTimeZone(creator.timezone);
  const { id } = await params;
  const { data: invoice } = z.uuid().safeParse(id).success
    ? await supabase.from("invoices").select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!invoice) {
    return (
      <div className="space-y-4">
        <BackLink href="/dashboard/bookings/invoices">{f.title}</BackLink>
        <p className="text-neutral-500">{t.bookings.detail.notFound}</p>
      </div>
    );
  }
  const { data: slot } = invoice.slot_id
    ? await supabase.from("availability_slots").select("start_time").eq("id", invoice.slot_id).maybeSingle()
    : { data: null };
  const editable = invoice.status === "draft" || invoice.status === "sent";
  const payUrl = invoicePayUrl(await studioLinks(creator), invoice.token);
  const money = (c: number) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: invoice.currency.toUpperCase() }).format(c / 100);

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/invoices">{f.title}</BackLink>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="dash-title">{f.number} {invoiceNumberLabel(invoice.number)}</h1>
        <span className={`badge ${INVOICE_BADGE[invoice.status]}`}>{f.status[invoice.status]}</span>
      </div>
      <p className="text-sm text-neutral-500">
        {[
          invoice.sent_at ? f.sentOn(formatStudioDate(invoice.sent_at, locale, tz)) : null,
          invoice.paid_at ? f.paidOn(formatStudioDate(invoice.paid_at, locale, tz)) : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        {invoice.booking_id ? (
          <Link href={`/dashboard/bookings/${invoice.booking_id}`} className="ml-2 font-semibold text-neutral-900 underline">{f.booking}</Link>
        ) : null}
      </p>

      {editable ? (
        <section className="card flex flex-wrap items-center gap-3 p-5">
          <span className="text-sm font-semibold">{f.payLink}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-neutral-500">{payUrl.replace(/^https?:\/\//, "")}</span>
          <CopyButton text={payUrl} />
          <form action={invoiceAction}>
            <input type="hidden" name="id" value={invoice.id} />
            <input type="hidden" name="action" value="send" />
            <SubmitButton className="btn-secondary">{invoice.sent_at ? f.resend : f.send}</SubmitButton>
          </form>
          {limitsFor(creator.plan).manualPayments ? (
          <form action={invoiceAction} className="flex items-center gap-2">
            <input type="hidden" name="id" value={invoice.id} />
            <input type="hidden" name="action" value="mark_paid" />
            <select name="method" className="input !w-auto !py-1.5 text-sm" aria-label={f.paidHow}>
              <option value="cash">{t.bookings.detail.method.cash}</option>
              <option value="other">{t.bookings.detail.method.other}</option>
            </select>
            <SubmitButton className="btn-secondary">{f.markPaid}</SubmitButton>
          </form>
          ) : null}
          <form action={invoiceAction}>
            <input type="hidden" name="id" value={invoice.id} />
            <input type="hidden" name="action" value="void" />
            <SubmitButton className="btn-ghost text-red-600" confirm={f.confirmVoid}>{f.voidInvoice}</SubmitButton>
          </form>
        </section>
      ) : null}

      {editable ? (
      <InvoiceForm
        customers={[]}
        locations={[]}
        slots={[]}
        invoice={invoice}
        slotLabel={slot ? formatSlotDateTime(slot.start_time, locale, tz) : null}
      />
      ) : (
        <section className="card space-y-2 p-5 text-sm">
          <p className="font-semibold">{invoice.title}</p>
          <p className="text-neutral-500">{[invoice.client_name, invoice.client_email].filter(Boolean).join(" · ")}</p>
          <ul className="divide-y divide-neutral-100">
            {invoice.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-3 py-1.5">
                <span>{item.description}{item.quantity > 1 ? ` × ${item.quantity}` : ""}</span>
                <span className="tabular-nums">{money(lineTotalCents(item))}</span>
              </li>
            ))}
          </ul>
          <p className="text-right font-semibold">{f.total}: {money(invoice.total_cents)}</p>
        </section>
      )}
    </div>
  );
}
