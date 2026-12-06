"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { intlLocale } from "@/i18n/config";
import { CopyButton } from "@/components/copy-button";
import type {
  GalleryStats,
  PersonStats,
  PhotoStats,
} from "@/lib/gallery-stats";

export type StatsThumb = { kind: "photo" | "video"; url: string };

function Thumb({
  thumb,
  name,
  className = "",
}: {
  thumb?: StatsThumb;
  name: string;
  className?: string;
}) {
  if (!thumb)
    return <div className={`aspect-square bg-neutral-100 ${className}`} />;
  return thumb.kind === "photo" ? (
    // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
    <img
      src={thumb.url}
      alt={name}
      title={name}
      loading="lazy"
      className={`aspect-square w-full object-cover ${className}`}
    />
  ) : (
    <video
      src={`${thumb.url}#t=0.1`}
      muted
      playsInline
      preload="metadata"
      title={name}
      className={`aspect-square w-full object-cover ${className}`}
    />
  );
}

function ThumbGrid({
  ids,
  names,
  thumbs,
}: {
  ids: string[];
  names: Map<string, string>;
  thumbs: Record<string, StatsThumb>;
}) {
  return (
    <ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8">
      {ids.map((id) => (
        <li key={id}>
          <Thumb
            thumb={thumbs[id]}
            name={names.get(id) ?? ""}
            className="rounded-md"
          />
        </li>
      ))}
    </ul>
  );
}

export function GalleryStatsView({
  stats,
  thumbs,
}: {
  stats: GalleryStats;
  thumbs: Record<string, StatsThumb>;
}) {
  const { t, locale } = useI18n();
  const S = t.project.stats;
  const [filter, setFilter] = useState<"all" | "fav" | "dl">("all");
  const names = new Map(stats.photos.map((p) => [p.id, p.file_name]));
  const date = (iso: string) =>
    new Intl.DateTimeFormat(intlLocale(locale), {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  const shortDate = (iso: string) =>
    new Intl.DateTimeFormat(intlLocale(locale), {
      day: "numeric",
      month: "short",
    }).format(new Date(iso));

  const totals = [
    { label: S.viewers, value: stats.totals.viewers },
    { label: S.favorited, value: stats.totals.favoritedPhotos },
    { label: S.downloaded, value: stats.totals.downloadedFiles },
    { label: S.downloadedAll, value: stats.totals.downloadedAll },
  ];

  const photos: PhotoStats[] = (
    filter === "fav"
      ? stats.photos.filter((p) => p.favorites > 0)
      : filter === "dl"
        ? stats.photos.filter((p) => p.downloads > 0)
        : stats.photos
  )
    .map((p, i) => ({ p, i }))
    .sort((a, b) =>
      filter === "dl"
        ? b.p.downloads - a.p.downloads || a.i - b.i
        : filter === "fav"
          ? b.p.favorites - a.p.favorites || a.i - b.i
          : a.i - b.i,
    )
    .map(({ p }) => p);

  const active = stats.people;

  return (
    <div className="space-y-10">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totals.map((x) => (
          <div key={x.label} className="card p-4">
            <dt className="text-sm text-neutral-500">{x.label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">
              {x.value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="space-y-3">
        <h2 className="text-xl tracking-tight">{S.people}</h2>
        {active.length === 0 ? (
          <p className="card p-5 text-sm text-neutral-500">{S.peopleEmpty}</p>
        ) : (
          <ul className="space-y-3">
            {active.map((p) => (
              <PersonRow
                key={p.key}
                p={p}
                names={names}
                thumbs={thumbs}
                date={date}
                shortDate={shortDate}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl tracking-tight">{S.photos}</h2>
          <div
            className="flex rounded-full bg-neutral-100 p-1 text-sm"
            role="tablist"
          >
            {(
              [
                ["all", S.filterAll],
                ["fav", S.filterFav],
                ["dl", S.filterDl],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={filter === value}
                onClick={() => setFilter(value)}
                className={`rounded-full px-3 py-1.5 ${filter === value ? "bg-white font-semibold shadow-sm" : "text-neutral-600"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {photos.length === 0 ? (
          <p className="card p-5 text-sm text-neutral-500">{S.photosEmpty}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {photos.map((p) => (
              <li key={p.id}>
                <div className="relative overflow-hidden rounded-lg">
                  <Thumb thumb={thumbs[p.id]} name={p.file_name} />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-6 text-xs font-semibold text-white">
                    <span
                      title={S.favTitle(p.favorites)}
                      className={p.favorites ? "" : "opacity-50"}
                    >
                      ♥ {p.favorites}
                    </span>
                    <span
                      title={S.dlTitle(p.downloads)}
                      className={p.downloads ? "" : "opacity-50"}
                    >
                      ↓ {p.downloads}
                    </span>
                  </div>
                </div>
                <p className="truncate px-0.5 pt-1 text-[11px] text-neutral-500">
                  {p.file_name}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PersonRow({
  p,
  names,
  thumbs,
  date,
  shortDate,
}: {
  p: PersonStats;
  names: Map<string, string>;
  thumbs: Record<string, StatsThumb>;
  date: (iso: string) => string;
  shortDate: (iso: string) => string;
}) {
  const S = useI18n().t.project.stats;
  const hasDetail = p.favorites.length > 0 || p.downloads.length > 0;
  const summary = (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          <span className="truncate">{p.name}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${p.kind === "client" ? "bg-violet-50 text-violet-700" : "bg-neutral-100 text-neutral-600"}`}
          >
            {p.kind === "client" ? S.client : S.visitor}
          </span>
        </p>
        {p.email ? (
          <p className="truncate text-sm text-neutral-500">{p.email}</p>
        ) : null}
        <p className="text-xs text-neutral-400">
          {p.lastSeen ? S.lastSeen(date(p.lastSeen)) : S.neverSeen}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        <span
          className={`rounded-full px-2.5 py-1 ${p.favorites.length ? "bg-rose-50 text-rose-700" : "bg-neutral-100 text-neutral-500"}`}
        >
          {S.favCount(p.favorites.length)}
        </span>
        {p.downloadedAll ? (
          <span className="rounded-full bg-green-50 px-2.5 py-1 text-green-800">
            {S.downloadedAllOn(
              S.quality[p.downloadedAll.quality],
              shortDate(p.downloadedAll.at),
            )}
          </span>
        ) : (
          <span
            className={`rounded-full px-2.5 py-1 ${p.downloaded.length ? "bg-sky-50 text-sky-800" : "bg-neutral-100 text-neutral-500"}`}
          >
            {p.downloaded.length
              ? S.downloadedFiles(p.downloaded.length)
              : S.noDownloads}
          </span>
        )}
      </div>
    </div>
  );

  if (!hasDetail) return <li className="card p-4">{summary}</li>;

  return (
    <li className="card p-0">
      <details className="group">
        <summary className="cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">
          {summary}
          <span className="mt-2 inline-block text-xs font-semibold text-neutral-500 group-open:hidden">
            {S.details} ▾
          </span>
        </summary>
        <div className="space-y-5 border-t border-neutral-100 p-4">
          {p.favorites.length > 0 ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  {S.favoritesOf} ({p.favorites.length})
                </h3>
                <CopyButton
                  text={p.favorites.map((id) => names.get(id) ?? "").join("\n")}
                  label={S.copyNames}
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                />
              </div>
              <ThumbGrid ids={p.favorites} names={names} thumbs={thumbs} />
            </div>
          ) : null}
          {p.downloaded.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">
                {S.downloadedOf} ({p.downloaded.length})
              </h3>
              <ThumbGrid ids={p.downloaded} names={names} thumbs={thumbs} />
            </div>
          ) : null}
          {p.downloads.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">{S.history}</h3>
              <ul className="divide-y divide-neutral-100 text-sm">
                {p.downloads.map((e, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5"
                  >
                    <span>
                      {e.scope ? S.scope[e.scope](e.file_count) : e.file_count}
                      <span className="text-neutral-500">
                        {" · "}
                        {e.quality ? S.quality[e.quality] : ""}
                        {e.method ? ` · ${S.method[e.method]}` : ""}
                      </span>
                    </span>
                    <span className="text-neutral-500">
                      {date(e.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </details>
    </li>
  );
}
