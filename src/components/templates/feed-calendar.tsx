"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import { intlLocale } from "@/i18n/config";
import { thumbSrc, type FeedPostData } from "@/components/feed-post";
import {
  buildMonth,
  formatSchedule,
  initialMonth,
  monthKey,
  monthLabel,
  shiftMonth,
  todayLocal,
  weekdayLabels,
} from "@/lib/post-schedule";

/** Primera letra en mayúscula ("diciembre de 2026" → "Diciembre de 2026"). */
function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function Thumb({ post, className }: { post: FeedPostData; className: string }) {
  const first = post.media[0];
  if (!first) {
    return <span className={`block bg-neutral-200 ${className}`} />;
  }
  return first.kind === "photo" ? (
    // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
    <img src={thumbSrc(first)} alt="" loading="lazy" decoding="async" className={`object-cover ${className}`} />
  ) : (
    <video src={`${first.url}#t=0.1`} muted playsInline preload="metadata" className={`object-cover ${className}`} />
  );
}

/**
 * Vista "Calendario" del feed: el mes con la miniatura de cada post en su día,
 * la lista del mes (fecha, hora y copy) y, al final, los posts sin fecha.
 * Tocar un post lo abre igual que en la cuadrícula.
 */
export function FeedCalendar({ posts, onOpen }: { posts: FeedPostData[]; onOpen: (index: number) => void }) {
  const { locale, t } = useI18n();
  const g = t.gallery;
  const intl = intlLocale(locale);
  const today = todayLocal();

  const items = useMemo(
    () => posts.map((p, index) => ({ post: p, index, date: p.scheduledDate ?? null, time: p.scheduledTime ?? null })),
    [posts],
  );
  const dated = items.filter((it) => it.date);
  const undated = items.filter((it) => !it.date);
  const [month, setMonth] = useState(() => initialMonth(dated.map((it) => it.date as string), today));

  const cells = buildMonth(month, dated);
  const monthItems = cells.flatMap((c) => c.items);
  const weekdays = weekdayLabels(intl);

  return (
    <div className="mx-auto max-w-[640px] px-3 pb-4 sm:px-6">
      <div className="flex items-center justify-between py-4">
        <button
          type="button"
          onClick={() => setMonth(shiftMonth(month, -1))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-lg"
          aria-label={g.prevMonth}
        >
          ‹
        </button>
        <h2 className="text-base font-semibold">{cap(monthLabel(month, intl))}</h2>
        <button
          type="button"
          onClick={() => setMonth(shiftMonth(month, 1))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-lg"
          aria-label={g.nextMonth}
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-neutral-400 uppercase">
        {weekdays.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, i) =>
          cell.date ? (
            <div
              key={cell.date}
              className={`relative aspect-[4/5] overflow-hidden rounded-md sm:rounded-lg ${
                cell.items.length ? "bg-neutral-900" : "bg-neutral-50"
              } ${cell.date === today ? "ring-2 ring-neutral-900 ring-offset-1" : ""}`}
            >
              {cell.items.length ? (
                <button
                  type="button"
                  onClick={() => onOpen(cell.items[0].index)}
                  className="absolute inset-0"
                  aria-label={`${g.openPost} · ${formatSchedule(cell.date, cell.items[0].time, intl)}`}
                >
                  <Thumb post={cell.items[0].post} className="h-full w-full" />
                  <span className="absolute inset-0 bg-gradient-to-b from-black/45 to-transparent to-50%" />
                </button>
              ) : null}
              <span
                className={`pointer-events-none absolute top-1 left-1.5 text-[11px] font-semibold sm:text-xs ${
                  cell.items.length ? "text-white" : "text-neutral-400"
                }`}
              >
                {cell.day}
              </span>
              {cell.items.length > 1 ? (
                <span className="pointer-events-none absolute right-1 bottom-1 rounded-full bg-white px-1.5 text-[10px] font-semibold text-neutral-900">
                  +{cell.items.length - 1}
                </span>
              ) : null}
            </div>
          ) : (
            <span key={`pad-${i}`} />
          ),
        )}
      </div>

      {/* Lista del mes: cómodo en el teléfono, con hora y copy. */}
      {monthItems.length ? (
        <ul className="mt-6 divide-y divide-neutral-100 border-t border-neutral-100">
          {monthItems.map((it) => (
            <li key={it.post.id}>
              <button type="button" onClick={() => onOpen(it.index)} className="flex w-full items-center gap-3 py-3 text-left">
                <Thumb post={it.post} className="h-16 w-[52px] shrink-0 rounded-md bg-neutral-100" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-neutral-900">
                    {cap(formatSchedule(it.date as string, it.time, intl))}
                    {it.post.media.length > 1 ? (
                      <span className="ml-2 font-normal text-neutral-500">{g.carouselCount(it.post.media.length)}</span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-sm text-neutral-600">{it.post.caption || g.noCaption}</span>
                </span>
                <span className="text-neutral-300" aria-hidden>
                  ›
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-xl bg-neutral-50 px-4 py-6 text-center text-sm text-neutral-500">
          {dated.length ? g.noPostsThisMonth : g.noScheduled}
        </p>
      )}

      {undated.length ? (
        <section className="mt-8">
          <h3 className="text-sm font-semibold">
            {g.unscheduled} <span className="font-normal text-neutral-400">({undated.length})</span>
          </h3>
          <p className="text-xs text-neutral-500">{g.unscheduledHelp}</p>
          <div className="mt-3 grid grid-cols-4 gap-1 sm:grid-cols-6">
            {undated.map((it) => (
              <button
                key={it.post.id}
                type="button"
                onClick={() => onOpen(it.index)}
                className="relative block aspect-[4/5] overflow-hidden rounded-md bg-neutral-100"
                aria-label={g.openPost}
              >
                <Thumb post={it.post} className="h-full w-full" />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* Para saltar al mes de cada post con fecha. */}
      {dated.length ? <MonthJumps dates={dated.map((it) => it.date as string)} current={month} onPick={setMonth} /> : null}
    </div>
  );
}

function MonthJumps({ dates, current, onPick }: { dates: string[]; current: string; onPick: (m: string) => void }) {
  const { locale, t } = useI18n();
  const intl = intlLocale(locale);
  const months = [...new Set(dates.map(monthKey))].sort();
  if (months.length < 2) return null;
  return (
    <div className="mt-8 flex flex-wrap gap-2">
      {months.map((m) => {
        const count = dates.filter((d) => monthKey(d) === m).length;
        return (
          <button
            key={m}
            type="button"
            onClick={() => onPick(m)}
            className={`rounded-full px-3 py-1.5 text-xs ${
              m === current ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700"
            }`}
          >
            {cap(monthLabel(m, intl))} · {count} {t.gallery.scheduledCount}
          </button>
        );
      })}
    </div>
  );
}
