import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { limitsFor } from "@/lib/plans";
import { getI18n } from "@/i18n/server";
import { loadAgenda } from "@/lib/bookings/dashboard";
import { bookingChargeTarget } from "@/lib/bookings/charge";
import { safeTimeZone, studioDateKey } from "@/lib/bookings/time";
import { CalendarAgenda } from "@/components/bookings/calendar-agenda";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.calendar.meta };
}

export default async function BookingsCalendarPage() {
  const { supabase, creator } = await requireCreator();
  const { t } = await getI18n();
  const c = t.bookings.calendar;
  const timeZone = safeTimeZone(creator.timezone);

  const [items, { count: locationCount }, { count: slotCount }] = await Promise.all([
    loadAgenda(supabase, { sinceIso: new Date(Date.now() - 400 * 86_400_000).toISOString() }),
    supabase.from("locations").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase
      .from("availability_slots")
      .select("id", { count: "exact", head: true })
      .gt("start_time", new Date().toISOString()),
  ]);

  // Lista de pasos pendientes para empezar a recibir reservas.
  const setup = [
    { done: Boolean(creator.booking_slug), text: c.setupSlug, href: "/dashboard/bookings/settings" },
    { done: Boolean(bookingChargeTarget(creator)), text: c.setupStripe, href: "/dashboard/bookings/settings" },
    { done: (locationCount ?? 0) > 0, text: c.setupLocation, href: "/dashboard/bookings/locations" },
    { done: (slotCount ?? 0) > 0, text: c.setupSlots, href: "/dashboard/bookings/availability" },
  ];
  const pending = setup.filter((s) => !s.done);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="dash-title">
          {c.title}
          {items.length ? <sup>({items.length})</sup> : null}
        </h1>
        {limitsFor(creator.plan).manualPayments ? (
          <Link href="/dashboard/bookings/new" className="btn-primary">+ {t.bookings.manual.add}</Link>
        ) : null}
      </div>

      {pending.length > 0 ? (
        <section className="rounded-[26px] bg-dash-yellow-soft p-5">
          <h2 className="mb-3 font-semibold">{c.setupTitle}</h2>
          <ul className="space-y-2">
            {setup.map((step) => (
              <li key={step.text}>
                {step.done ? (
                  <span className="flex items-center gap-2 text-sm text-neutral-500 line-through">
                    <CheckIcon className="h-4 w-4" /> {step.text}
                  </span>
                ) : (
                  <Link href={step.href} className="flex items-center gap-2 text-sm font-medium hover:underline">
                    <ArrowRightIcon className="h-4 w-4" /> {step.text}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <CalendarAgenda items={items} timeZone={timeZone} todayKey={studioDateKey(new Date(), timeZone)} />
    </div>
  );
}
