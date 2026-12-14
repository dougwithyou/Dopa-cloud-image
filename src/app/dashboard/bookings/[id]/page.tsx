import { z } from "zod";
import { requireCreator } from "@/lib/auth";
import { limitsFor } from "@/lib/plans";
import { getI18n } from "@/i18n/server";
import { formatSlotDateTime, safeTimeZone } from "@/lib/bookings/time";
import { productCopy } from "@/lib/bookings/pricing";
import { BackLink } from "@/components/back-home";
import { CancelBookingCard } from "@/components/bookings/cancel-card";
import { RescheduleCard } from "@/components/bookings/reschedule-card";
import { loadFreeSlots } from "@/lib/bookings/dashboard";
import { studioDateKey } from "@/lib/bookings/time";
import { bookingStripeLocked, canDeleteBooking } from "@/lib/bookings/booking-edit";
import { EditBookingCard } from "@/components/bookings/edit-booking-card";
import { SubmitButton } from "@/components/submit-button";
import { deleteBooking } from "../ops-actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.detail.meta };
}

const STATUS_BADGE = {
  pending: "bg-amber-50 text-amber-800",
  confirmed: "bg-green-50 text-green-800",
  cancelled: "bg-neutral-200 text-neutral-600",
} as const;

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const d = t.bookings.detail;
  const { id } = await params;
  const timeZone = safeTimeZone(creator.timezone);

  const { data: booking } = z.uuid().safeParse(id).success
    ? await supabase.from("bookings").select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!booking) {
    return (
      <div className="space-y-4">
        <BackLink href="/dashboard/bookings">{d.back}</BackLink>
        <p className="text-neutral-500">{d.notFound}</p>
      </div>
    );
  }

  const [customer, page, location, slot, orders] = await Promise.all([
    booking.customer_id ? supabase.from("customers").select("*").eq("id", booking.customer_id).maybeSingle() : null,
    booking.landing_page_id ? supabase.from("landing_pages").select("headline_es, headline_en, slug").eq("id", booking.landing_page_id).maybeSingle() : null,
    booking.location_id ? supabase.from("locations").select("name, address, city").eq("id", booking.location_id).maybeSingle() : null,
    booking.slot_id ? supabase.from("availability_slots").select("start_time").eq("id", booking.slot_id).maybeSingle() : null,
    supabase.from("upsell_orders").select("id, product_id, quantity, amount_cents, status").eq("booking_id", booking.id),
  ]);
  const free = booking.status === "cancelled" ? { locations: [], slots: [] } : await loadFreeSlots(supabase, { timeZone, locale });
  const productIds = [...new Set((orders.data ?? []).map((o) => o.product_id))];
  const { data: products } = productIds.length
    ? await supabase.from("booking_products").select("id, name, name_es, description, description_es").in("id", productIds)
    : { data: [] };
  const productById = new Map((products ?? []).map((p) => [p.id, p]));

  const money = (cents: number) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: booking.currency.toUpperCase() }).format(cents / 100);
  const pageTitle = page?.data ? (locale === "es" ? page.data.headline_es : page.data.headline_en) || page.data.slug : null;
  const paidOrders = (orders.data ?? []).filter((o) => o.status === "paid");
  const canRefund = booking.payment_method === "stripe" && (Boolean(booking.paid_at && booking.stripe_payment_intent_id) || paidOrders.length > 0);

  const rows: [string, string | null][] = [
    [d.client, customer?.data ? [customer.data.name, customer.data.email, customer.data.phone].filter(Boolean).join(" · ") : null],
    [d.session, pageTitle],
    [d.when, slot?.data ? formatSlotDateTime(slot.data.start_time, locale, timeZone) : null],
    [d.where, location?.data ? [location.data.name, location.data.address, location.data.city].filter(Boolean).join(", ") : null],
    [d.people, booking.party_size ? String(booking.party_size) : null],
    [d.total, money(booking.amount_cents)],
    [d.extraPeople, booking.extra_people_cents ? money(booking.extra_people_cents) : null],
    [
      d.payment,
      [
        booking.paid_at ? d.paidAt(new Date(booking.paid_at).toLocaleDateString(locale === "es" ? "es-US" : "en-US", { timeZone })) : d.unpaid,
        d.method[booking.payment_method],
        booking.refunded_at ? d.refunded(money(booking.refund_amount_cents ?? 0)) : null,
      ]
        .filter(Boolean)
        .join(" · "),
    ],
    [d.note, booking.admin_note],
  ];

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings">{d.back}</BackLink>
      <div>
        <span className={`badge ${STATUS_BADGE[booking.status]}`}>{d.status[booking.status]}</span>
        <h1 className="dash-title mt-3">{customer?.data?.name || customer?.data?.email || pageTitle || d.meta}</h1>
        {booking.created_by_admin ? <p className="mt-2 text-sm text-neutral-500">{d.createdByAdmin}</p> : null}
      </div>

      <section className="card p-5">
        <dl className="divide-y divide-neutral-100">
          {rows
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm text-neutral-500">{label}</dt>
                <dd className="text-sm font-medium">{value}</dd>
              </div>
            ))}
        </dl>
      </section>

      {orders.data?.length ? (
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">{d.extras}</h2>
          <ul className="space-y-2 text-sm">
            {orders.data.map((o) => {
              const p = productById.get(o.product_id);
              return (
                <li key={o.id} className="flex justify-between gap-3">
                  <span>
                    {p ? productCopy(p, locale).name : "—"} × {o.quantity}
                  </span>
                  <span className={o.status === "paid" ? "font-medium" : "text-neutral-400 line-through"}>{money(o.amount_cents)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {booking.status !== "cancelled" ? (
        <RescheduleCard
          bookingId={booking.id}
          locations={free.locations}
          slots={free.slots}
          defaultLocationId={booking.location_id}
          minDate={studioDateKey(new Date(), timeZone)}
        />
      ) : null}
      <EditBookingCard
        onlyNote={booking.status === "cancelled" || bookingStripeLocked(booking) || !limitsFor(creator.plan).manualPayments}
        lockedText={!bookingStripeLocked(booking) && !limitsFor(creator.plan).manualPayments ? t.bookings.plan.manualBlocked : undefined}
        booking={{
          id: booking.id,
          status: booking.status,
          amountCents: booking.amount_cents,
          method: booking.payment_method,
          paid: Boolean(booking.paid_at),
          note: booking.admin_note ?? "",
        }}
      />
      {booking.status !== "cancelled" ? <CancelBookingCard bookingId={booking.id} canRefund={canRefund} currency={booking.currency} /> : null}

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">{d.edit.delete}</h2>
        {canDeleteBooking(booking, (orders.data ?? []).map((o) => o.status)) ? (
          <>
            <p className="text-sm text-neutral-500">{d.edit.deleteHelp}</p>
            <form action={deleteBooking}>
              <input type="hidden" name="id" value={booking.id} />
              <SubmitButton className="btn-ghost text-red-600" confirm={d.edit.confirmDelete}>{d.edit.delete}</SubmitButton>
            </form>
          </>
        ) : (
          <p className="text-sm text-neutral-500">{d.edit.deleteBlocked}</p>
        )}
      </section>
    </div>
  );
}
