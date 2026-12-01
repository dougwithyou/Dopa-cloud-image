"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { useI18n } from "@/i18n/client";
import type { AgendaItem } from "@/lib/bookings/dashboard";
import { formatStudioTime, studioDateKey } from "@/lib/bookings/time";

// Calendario de reservas (traído de Dopa Booking, CalendarAgenda). Todo se
// agrupa y se muestra en la zona horaria del estudio.

function intl(locale: string) {
  return locale === "es" ? "es-US" : "en-US";
}

/** Fecha del calendario "2026-11-14" → Date a mediodía UTC (para formatear sin correrse de día). */
function keyToDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

function SessionPill({ item, timeZone }: { item: AgendaItem; timeZone: string }) {
  const { t, locale } = useI18n();
  const c = t.bookings.calendar;
  const pending = item.status === "pending";
  return (
    <Link
      href={`/dashboard/bookings/${item.id}`}
      title={[item.locationName, item.pageTitle].filter(Boolean).join(" · ")}
      className={`flex items-center justify-between gap-3 rounded-full px-4 py-2.5 text-sm transition ${
        pending
          ? "border border-dashed border-neutral-400 bg-white text-neutral-700 hover:border-neutral-950"
          : "bg-neutral-950 text-white hover:bg-neutral-800"
      }`}
    >
      <span className="font-semibold tabular-nums">
        {item.startTime ? formatStudioTime(item.startTime, locale, timeZone) : c.noTime}
      </span>
      <span className="min-w-0 truncate">
        {item.clientName || c.noClient}
        {pending ? <span className="ml-1.5 text-xs text-neutral-500">({c.pending})</span> : null}
      </span>
    </Link>
  );
}

function DayGroup({ dayKey, items, timeZone }: { dayKey: string; items: AgendaItem[]; timeZone: string }) {
  const { locale } = useI18n();
  const date = keyToDate(dayKey);
  return (
    <div className="flex gap-4">
      <div className="w-12 shrink-0 border-r border-neutral-200 pr-3 text-center">
        <div className="text-2xl leading-tight font-semibold">{date.getUTCDate()}</div>
        <div className="text-xs text-neutral-500 uppercase">
          {date.toLocaleDateString(intl(locale), { weekday: "short", timeZone: "UTC" })}
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {items.map((item) => (
          <SessionPill key={item.id} item={item} timeZone={timeZone} />
        ))}
      </div>
    </div>
  );
}

export function CalendarAgenda({ items, timeZone, todayKey }: { items: AgendaItem[]; timeZone: string; todayKey: string }) {
  const { t, locale } = useI18n();
  const c = t.bookings.calendar;
  const [view, setView] = useState<"upcoming" | "month">("upcoming");
  const [month, setMonth] = useState(() => ({ y: Number(todayKey.slice(0, 4)), m: Number(todayKey.slice(5, 7)) - 1 }));
  const [selected, setSelected] = useState<string>(todayKey);

  const byDay = useMemo(() => {
    const map = new Map<string, AgendaItem[]>();
    for (const item of items) {
      if (!item.startTime) continue;
      const key = studioDateKey(item.startTime, timeZone);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return map;
  }, [items, timeZone]);

  const upcoming = useMemo(() => [...byDay.entries()].filter(([key]) => key >= todayKey).sort(([a], [b]) => a.localeCompare(b)), [byDay, todayKey]);

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(month.y, month.m, 1)).getUTCDay();
    const days = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
    return [
      ...Array.from({ length: first }, () => null),
      ...Array.from({ length: days }, (_, i) => `${month.y}-${String(month.m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`),
    ];
  }, [month]);

  const shiftMonth = (delta: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(Date.UTC(y, m + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });

  const selectedItems = byDay.get(selected) ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="seg">
        <button type="button" aria-current={view === "upcoming" ? "page" : undefined} onClick={() => setView("upcoming")}>
          {c.upcoming}
        </button>
        <button type="button" aria-current={view === "month" ? "page" : undefined} onClick={() => setView("month")}>
          {c.month}
        </button>
      </div>

      {view === "upcoming" ? (
        <section className="card space-y-5 p-5" aria-label={c.upcomingTitle}>
          {upcoming.length === 0 ? (
            <p className="text-center text-sm text-neutral-500">{c.none}</p>
          ) : (
            upcoming.map(([key, dayItems]) => <DayGroup key={key} dayKey={key} items={dayItems} timeZone={timeZone} />)
          )}
        </section>
      ) : (
        <>
          <div className="flex items-center justify-center gap-4">
            <button type="button" aria-label={c.prevMonth} onClick={() => shiftMonth(-1)} className="rounded-full p-2 hover:bg-black/5">
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <h2 className="min-w-[10rem] text-center font-semibold first-letter:uppercase">
              {new Date(Date.UTC(month.y, month.m, 15)).toLocaleDateString(intl(locale), { month: "long", year: "numeric", timeZone: "UTC" })}
            </h2>
            <button type="button" aria-label={c.nextMonth} onClick={() => shiftMonth(1)} className="rounded-full p-2 hover:bg-black/5">
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="card p-3 sm:p-4">
            <div className="mb-2 grid grid-cols-7 text-center text-xs text-neutral-500">
              {c.weekdays.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((key, i) => {
                if (!key) return <div key={`blank-${i}`} />;
                const count = byDay.get(key)?.length ?? 0;
                const past = key < todayKey;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelected(key)}
                    className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border text-sm transition ${
                      key === selected ? "border-neutral-950 ring-1 ring-neutral-950" : key === todayKey ? "border-neutral-400" : "border-neutral-100"
                    } ${past ? "bg-neutral-50 text-neutral-400" : "bg-white font-semibold hover:border-neutral-400"}`}
                  >
                    <span>{Number(key.slice(8))}</span>
                    {count > 0 ? (
                      <span className={`max-w-full truncate rounded-full px-1.5 text-[10px] leading-4 ${past ? "bg-neutral-200 text-neutral-600" : "bg-neutral-950 text-white"}`}>
                        <span className="sm:hidden">{count}</span>
                        <span className="hidden sm:inline">{c.sessions(count)}</span>
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            {selectedItems.length === 0 ? (
              <p className="text-center text-sm text-neutral-500">
                {c.noneOn(keyToDate(selected).toLocaleDateString(intl(locale), { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }))}
              </p>
            ) : (
              <DayGroup dayKey={selected} items={selectedItems} timeZone={timeZone} />
            )}
          </div>
        </>
      )}
      <p className="text-center text-xs text-neutral-500">{c.timezoneNote(timeZone)}</p>
    </div>
  );
}
