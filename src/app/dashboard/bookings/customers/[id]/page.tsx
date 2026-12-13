import Link from "next/link";
import { z } from "zod";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { invoiceNumberLabel } from "@/lib/bookings/pricing";
import { formatSlotDateTime, formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { BackLink } from "@/components/back-home";
import { CustomerNotesForm } from "@/components/bookings/customer-notes";
import { INVOICE_BADGE } from "@/components/bookings/invoice-badge";
import { SubmitButton } from "@/components/submit-button";
import { grantGalleryAccess } from "@/app/dashboard/actions";
import { checkClientLimit } from "@/lib/limits";
import { FormResponseCard } from "@/components/bookings/form-response-card";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.customers.meta };
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const c = t.bookings.customers;
  const tz = safeTimeZone(creator.timezone);
  const { id } = await params;
  const { data: customer } = z.uuid().safeParse(id).success
    ? await supabase.from("customers").select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!customer) {
    return (
      <div className="space-y-4">
        <BackLink href="/dashboard/clients">{c.back}</BackLink>
        <p className="text-neutral-500">{t.bookings.detail.notFound}</p>
      </div>
    );
  }
  const [{ data: bookings }, { data: invoices }, { data: requests }, { data: projects }, { data: contracts }, { data: responses }] = await Promise.all([
    supabase.from("bookings").select("id, status, slot_id, amount_cents, currency, created_at").eq("customer_id", customer.id).order("created_at", { ascending: false }),
    supabase.from("invoices").select("id, number, title, status, total_cents, currency").eq("customer_id", customer.id).order("created_at", { ascending: false }),
    supabase.from("session_requests").select("id, session_type, status, created_at").eq("customer_id", customer.id).order("created_at", { ascending: false }),
    customer.client_id ? supabase.from("projects").select("id, title").eq("client_id", customer.client_id).limit(5) : Promise.resolve({ data: [] }),
    supabase.from("contracts").select("id, title, status, created_at").eq("customer_id", customer.id).order("created_at", { ascending: false }),
    supabase
      .from("form_responses")
      .select("id, kind, source, name, email, phone, message, answers, status, booking_id, customer_id, created_at")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const canGrant = !customer.client_id && (await checkClientLimit(creator)).ok;
  const slotIds = (bookings ?? []).map((b) => b.slot_id).filter((v): v is string => Boolean(v));
  const { data: slots } = slotIds.length ? await supabase.from("availability_slots").select("id, start_time").in("id", slotIds) : { data: [] };
  const slotTime = new Map((slots ?? []).map((s) => [s.id, s.start_time]));
  const money = (cents: number, cur: string) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: cur.toUpperCase() }).format(cents / 100);
  const d = t.bookings.detail;

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/clients">{c.back}</BackLink>
      <div>
        <h1 className="dash-title">{customer.name || customer.email}</h1>
        <p className="mt-2 text-neutral-500">
          {[customer.email, customer.phone].filter(Boolean).join(" · ")} · {c.since(formatStudioDate(customer.created_at, locale, tz))}
        </p>
        {projects?.length ? (
          <p className="mt-2 flex flex-wrap gap-2">
            {projects.map((p) => (
              <Link key={p.id} href={`/dashboard/projects/${p.id}`} className="btn-secondary text-sm">{c.gallery}: {p.title}</Link>
            ))}
          </p>
        ) : null}
        {!customer.client_id && canGrant ? (
          <form action={grantGalleryAccess} className="mt-3">
            <input type="hidden" name="customerId" value={customer.id} />
            <SubmitButton className="btn-secondary text-sm" pendingLabel={t.account.clients.granting}>
              {t.account.clients.grant}
            </SubmitButton>
          </form>
        ) : null}
      </div>

      <section className="card p-5">
        <h2 className="font-semibold">{c.notes}</h2>
        <p className="mb-3 text-sm text-neutral-500">{c.notesHelp}</p>
        <CustomerNotesForm id={customer.id} notes={customer.notes ?? ""} />
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t.bookings.forms.title}</h2>
        {responses?.length ? (
          <div className="space-y-3">
            {responses.map((r) => (
              <FormResponseCard key={r.id} response={r} f={t.bookings.forms} date={formatStudioDate(r.created_at, locale, tz)} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">{t.bookings.forms.none}</p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{c.history}</h2>
        {bookings?.length ? (
          <ul className="divide-y divide-neutral-100">
            {bookings.map((b) => (
              <li key={b.id}>
                <Link href={`/dashboard/bookings/${b.id}`} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm hover:underline">
                  <span>{b.slot_id && slotTime.get(b.slot_id) ? formatSlotDateTime(slotTime.get(b.slot_id)!, locale, tz) : formatStudioDate(b.created_at, locale, tz)}</span>
                  <span className="text-neutral-500">{money(b.amount_cents, b.currency)} · {d.status[b.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">{c.none}</p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{c.invoices}</h2>
        {invoices?.length ? (
          <ul className="divide-y divide-neutral-100">
            {invoices.map((inv) => (
              <li key={inv.id}>
                <Link href={`/dashboard/bookings/invoices/${inv.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm hover:underline">
                  <span>{invoiceNumberLabel(inv.number)} · {inv.title}</span>
                  <span className="flex items-center gap-2">
                    {money(inv.total_cents, inv.currency)}
                    <span className={`badge ${INVOICE_BADGE[inv.status]}`}>{t.bookings.invoices.status[inv.status]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">{c.none}</p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{c.contracts}</h2>
        {contracts?.length ? (
          <ul className="divide-y divide-neutral-100">
            {contracts.map((k) => (
              <li key={k.id}>
                <Link href={`/dashboard/bookings/contracts/${k.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm hover:underline">
                  <span>{k.title}</span>
                  <span className="text-neutral-500">{t.bookings.contracts.status[k.status]} · {formatStudioDate(k.created_at, locale, tz)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">{c.none}</p>
        )}
      </section>

      {requests?.length ? (
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">{c.requests}</h2>
          <ul className="divide-y divide-neutral-100 text-sm">
            {requests.map((r) => (
              <li key={r.id} className="flex justify-between gap-2 py-2.5">
                <span>{r.session_type}</span>
                <span className="text-neutral-500">{t.bookings.requests.status[r.status]} · {formatStudioDate(r.created_at, locale, tz)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
