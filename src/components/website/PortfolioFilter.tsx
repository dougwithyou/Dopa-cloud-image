"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

export type FilterSection = { id: string; title: string; photos: { id: string; src: string; w: number; h: number }[] };

/**
 * Pestañas por carpeta (Todo · Bodas · Familia…) y mosaico de fotos.
 * Cada plantilla pasa sus clases para que se vea a su estilo.
 */
export function PortfolioFilter({
  sections,
  allLabel,
  max = 16,
  tabsClass,
  tabClass,
  activeClass,
  gridClass,
  imgClass,
}: {
  sections: FilterSection[];
  allLabel: string;
  max?: number;
  tabsClass?: string;
  tabClass?: string;
  activeClass?: string;
  gridClass?: string;
  imgClass?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  // "Todo": fotos intercaladas entre carpetas.
  const all: FilterSection["photos"] = [];
  for (let i = 0; all.length < max; i++) {
    const row = sections.map((s) => s.photos[i]).filter(Boolean);
    if (!row.length) break;
    all.push(...row.slice(0, max - all.length));
  }
  const photos = active ? (sections.find((s) => s.id === active)?.photos ?? []).slice(0, max) : all;
  const tabs = [{ id: null, title: allLabel }, ...sections.map((s) => ({ id: s.id as string | null, title: s.title }))];

  return (
    <>
      {sections.length > 1 ? (
        <div className={tabsClass} role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id ?? "all"}
              type="button"
              role="tab"
              aria-selected={active === tab.id}
              onClick={() => setActive(tab.id)}
              className={cn(tabClass, active === tab.id && activeClass)}
            >
              {tab.title}
            </button>
          ))}
        </div>
      ) : null}
      <div className={gridClass}>
        {photos.map((p) => (
          // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
          <img key={p.id} src={p.src} alt="" loading="lazy" decoding="async" width={p.w} height={p.h} className={cn("block h-auto w-full", imgClass)} />
        ))}
      </div>
    </>
  );
}

