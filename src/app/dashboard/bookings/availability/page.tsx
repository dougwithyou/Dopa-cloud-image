import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { formatStudioTime, safeTimeZone, studioDateKey } from "@/lib/bookings/time";
import { SubmitButton } from "@/components/submit-button";
import { BulkSlotsForm, DeleteSlotButton, SingleSlotForm } from "@/components/bookings/slot-forms";
import { setSlotBlocked } from "../actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.availability.meta };
}

type SlotState = "free" | "held" | "booked" | "blocked";

const BADGE: Record<SlotState, string> = {
  free: "bg-green-50 text-green-800",
  held: "bg-amber-50 text-amber-800",
  booked: "bg-neutral-950 text-white",
  blocked: "bg-neutral-200 text-neutral-600",
};

export default async function AvailabilityPage({ searchParams }: { searchParams: Promise<{ location?: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const a = t.bookings.availability;
  const timeZone = safeTimeZone(creator.timezone);
  const { location: wanted } = await searchParams;

  const { data: locations } = await supabase.from("locations").select("id, name, is_active").order("created_at");
  if (!locations?.length) {
    return (
      <div className="space-y-4">
        <h1 className="dash-title">{a.title}</h1>
        <p className="text-neutral-500">
          <Link href="/dashboard/bookings/locations" className="font-semibold text-neutral-900 underline">
            {a.needLocation}
          </Link>
        </p>
      </div>
    );
  }
  const location = locations.find((l) => l.id === wanted) ?? locations[0];
  const nowIso = new Date().toISOString();

  const { data: slots } = await supabase
    .from("availability_slots")
    .select("id, start_time, end_time, is_blocked")
    .eq("location_id", location.id)
    .gt("start_time", nowIso)
    .order("start_time")
    .limit(300);
  const slotIds = (slots ?? []).map((s) => s.id);
  const [{ data: bookings }, { data: holds }] = slotIds.length
    ? await Promise.all([
        supabase.from("bookings").select("id, slot_id").in("slot_id", slotIds).in("status", ["pending", "confirmed"]),
        supabase.from("holds").select("slot_id").in("slot_id", slotIds).eq("released", false).gt("expires_at", nowIso),
      ])
    : [{ data: [] }, { data: [] }];
  const bookingBySlot = new Map((bookings ?? []).map((b) => [b.slot_id, b.id]));
  const heldSlots = new Set((holds ?? []).map((h) => h.slot_id));

  const fmtDay = new Intl.DateTimeFormat(locale === "es" ? "es-US" : "en-US", { weekday: "short", month: "short", day: "numeric", timeZone });
  const minDate = studioDateKey(new Date(), timeZone);

  // Agrupar por día del estudio.
  const days = new Map<string, NonNullable<typeof slots>>();
  for (const s of slots ?? []) {
    const key = studioDateKey(s.start_time, timeZone);
    days.set(key, [...(days.get(key) ?? []), s]);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">{a.title}</h1>
        <p className="mt-2 max-w-xl text-neutral-500">{a.help}</p>
      </div>

      {locations.length > 1 ? (
        <nav className="seg" aria-label={a.location}>
          {locations.map((l) => (
            <Link key={l.id} href={`/dashboard/bookings/availability?location=${l.id}`} aria-current={l.id === location.id ? "page" : undefined}>
              {l.name}
            </Link>
          ))}
        </nav>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">{a.single}</h2>
          <SingleSlotForm locationId={location.id} minDate={minDate} />
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">{a.bulk}</h2>
          <p className="mb-4 text-sm text-neutral-500">{a.bulkHelp}</p>
          <BulkSlotsForm locationId={location.id} minDate={minDate} />
        </section>
      </div>
      <p className="text-xs text-neutral-500">{a.timezoneNote(timeZone)}</p>

      <section>
        <h2 className="mb-3 text-xl tracking-tight">
          {a.upcoming} · {location.name}
        </h2>
        {days.size === 0 ? (
          <p className="text-neutral-500">{a.empty}</p>
        ) : (
          <div className="space-y-4">
            {[...days.entries()].map(([key, daySlots]) => (
              <div key={key} className="card p-4">
                <p className="mb-2 text-sm font-semibold first-letter:uppercase">{fmtDay.format(new Date(daySlots[0].start_time))}</p>
                <ul className="divide-y divide-neutral-100">
                  {daySlots.map((s) => {
                    const bookingId = bookingBySlot.get(s.id);
                    const state: SlotState = bookingId ? "booked" : s.is_blocked ? "blocked" : heldSlots.has(s.id) ? "held" : "free";
                    return (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="flex items-center gap-3">
                          <span className="font-medium tabular-nums">
                            {formatStudioTime(s.start_time, locale, timeZone)} – {formatStudioTime(s.end_time, locale, timeZone)}
                          </span>
                          {bookingId ? (
                            <Link href={`/dashboard/bookings/${bookingId}`} className={`badge ${BADGE[state]}`}>
                              {a[state]}
                            </Link>
                          ) : (
                            <span className={`badge ${BADGE[state]}`}>{a[state]}</span>
                          )}
                        </span>
                        {!bookingId ? (
                          <span className="flex flex-wrap items-center gap-1">
                            <form action={setSlotBlocked}>
                              <input type="hidden" name="id" value={s.id} />
                              <input type="hidden" name="blocked" value={s.is_blocked ? "false" : "true"} />
                              <SubmitButton className="btn-ghost px-3 text-sm">{s.is_blocked ? a.unblock : a.block}</SubmitButton>
                            </form>
                            <DeleteSlotButton id={s.id} />
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
