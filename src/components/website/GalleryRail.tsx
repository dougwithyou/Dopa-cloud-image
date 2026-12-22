"use client";

import { useRef, type ReactNode } from "react";

export type RailPhoto = { id: string; src: string; title: string; sub?: string | null };

/** Galería deslizable de la plantilla "Revista": flechas, teclado y deslizar con el dedo. */
export function GalleryRail({ photos, labels, heading }: { photos: RailPhoto[]; labels: { prev: string; next: string; gallery: string }; heading: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const go = (d: number) => {
    const el = rail.current;
    const fig = el?.querySelector("figure");
    if (!el || !fig) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: d * (fig.getBoundingClientRect().width + 14), behavior: smooth ? "smooth" : "auto" });
  };
  const arrow = "h-11 w-11 rounded-full border border-[var(--w-ink)] text-[18px] transition hover:bg-[var(--w-ink)] hover:text-[var(--w-bg)]";
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 px-[clamp(20px,2.6vw,36px)]">
        {heading}
        <div className="flex gap-2">
        <button type="button" className={arrow} aria-label={labels.prev} onClick={() => go(-1)}>
          ←
        </button>
        <button type="button" className={arrow} aria-label={labels.next} onClick={() => go(1)}>
          →
        </button>
        </div>
      </div>
      <div
        ref={rail}
        tabIndex={0}
        aria-label={labels.gallery}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(1);
          }
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(-1);
          }
        }}
        className="mt-[18px] flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-[clamp(20px,2.6vw,36px)] [scroll-padding-inline:clamp(20px,2.6vw,36px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((p) => (
          <figure key={p.id} className="m-0 w-[86%] flex-none snap-start md:w-[min(78%,820px)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 o del bucket del estudio */}
            <img src={p.src} alt={p.title} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
            <figcaption className="flex justify-between gap-3 pt-2.5 text-[13px] text-[var(--w-muted)]">
              <i className="font-[family-name:var(--font-w-display)] text-[19px] font-light text-[var(--w-ink)]">{p.title}</i>
              {p.sub ? <span>{p.sub}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
