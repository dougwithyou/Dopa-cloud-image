'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { bookingDeepLink, type Availability } from '@/lib/landing/availability';

const fill = (tpl: string, value: string) => tpl.replace(/\{\w+\}/, value);

type Common = {
  availability: Availability;
  bookHref: string;
  /** Vista previa del panel: los botones no navegan. */
  preview?: boolean;
};

const go = (preview: boolean | undefined, href: string) => (preview ? undefined : href);

/** General: los próximos días con horarios libres, para tocar uno y reservar. */
export function DateChips({ availability, bookHref, preview, label, cta, max = 5, className }: Common & { label?: string; cta: string; max?: number; className?: string }) {
  const days = availability.days.slice(0, max);
  const [picked, setPicked] = useState(0);
  const day = days[picked];
  if (!day) return null;
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {label && <span className="font-body text-base font-semibold">{label}</span>}
      <div className="flex gap-1.5 sm:gap-2" role="radiogroup">
        {days.map((d, i) => (
          <button
            key={d.key}
            type="button"
            role="radio"
            aria-checked={i === picked}
            aria-label={d.label}
            onClick={() => setPicked(i)}
            className={cn(
              'flex min-h-14 flex-1 flex-col items-center justify-center rounded-xl border font-body transition',
              i === picked ? 'border-clay bg-clay text-white' : 'border-ink/15 bg-white text-ink hover:border-ink/40',
            )}
          >
            <span className="text-xs font-semibold">{d.weekday}</span>
            <span className="text-xl font-bold leading-tight">{d.day}</span>
          </button>
        ))}
      </div>
      <a
        href={go(preview, bookingDeepLink(bookHref, { locationId: day.slots[0].locationId, date: day.key }))}
        className="flex min-h-[50px] items-center justify-center rounded-full bg-clay px-6 text-center font-body text-base font-semibold text-white transition hover:opacity-90"
      >
        {fill(cta, day.label)}
      </a>
    </div>
  );
}

/** Senior: las horas libres del primer día disponible. */
export function TimeSlots({ availability, bookHref, preview, heading, cta, max = 8 }: Common & { heading: string; cta: string; max?: number }) {
  const day = availability.days[0];
  const slots = day?.slots.slice(0, max) ?? [];
  const [picked, setPicked] = useState(0);
  const slot = slots[picked];
  if (!day || !slot) return null;
  return (
    <div className="flex flex-col gap-3 rounded-[18px] bg-white/[0.07] p-4 sm:p-5">
      <span className="font-body text-[15px] font-semibold">{fill(heading, day.label)}</span>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup">
        {slots.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={i === picked}
            onClick={() => setPicked(i)}
            className={cn(
              'min-h-12 rounded-xl border font-body text-[15px] font-semibold transition',
              i === picked ? 'border-gold bg-gold text-ink' : 'border-white/25 text-white hover:border-white/60',
            )}
          >
            {s.time}
          </button>
        ))}
      </div>
      <a
        href={go(preview, bookingDeepLink(bookHref, { locationId: slot.locationId, date: day.key, slotId: slot.id }))}
        className="flex min-h-[50px] items-center justify-center rounded-full bg-gold px-6 font-body text-base font-semibold text-ink transition hover:opacity-90"
      >
        {fill(cta, slot.time)}
      </a>
    </div>
  );
}

/** Compromiso: el mes con las fechas libres marcadas. */
export function MonthCalendar({ availability, bookHref, preview, cta, freeLabel, weekdays }: Common & { cta: string; freeLabel: string; weekdays: string[] }) {
  const month = availability.month;
  const open = new Map(availability.days.filter((d) => month && d.key.startsWith(month.prefix)).map((d) => [d.key, d]));
  const keys = [...open.keys()];
  const [pickedKey, setPicked] = useState(keys[0] ?? '');
  const day = open.get(pickedKey);
  if (!month || !day) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[18px] bg-white p-3 text-ink shadow-sm sm:p-[18px]">
        <div className="mb-2.5 flex justify-between font-body text-[15px] font-semibold">
          <span>{month.label}</span>
          <span className="text-ink/70">{fill(freeLabel, String(open.size))}</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center font-body text-xs font-semibold text-ink/60" aria-hidden>
          {weekdays.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: month.lead }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length: month.days }, (_, i) => {
            const key = `${month.prefix}${String(i + 1).padStart(2, '0')}`;
            const d = open.get(key);
            if (!d) {
              return (
                <span key={key} className="flex h-9 items-center justify-center font-body text-sm text-ink/40">
                  {i + 1}
                </span>
              );
            }
            const on = key === pickedKey;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                aria-label={d.long}
                onClick={() => setPicked(key)}
                className={cn('flex h-9 items-center justify-center rounded-[10px] font-body text-sm font-bold transition', on ? 'bg-clay text-white' : 'bg-parchment-dim text-ink hover:bg-clay/20')}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
      <a
        href={go(preview, bookingDeepLink(bookHref, { locationId: day.slots[0].locationId, date: day.key }))}
        className="flex min-h-[50px] items-center justify-center rounded-full bg-clay px-6 font-body text-base font-semibold text-white transition hover:opacity-90 sm:self-start"
      >
        {fill(cta, day.long)}
      </a>
    </div>
  );
}
