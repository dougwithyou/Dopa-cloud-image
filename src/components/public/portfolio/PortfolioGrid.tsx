'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { masonryColumns } from '@/lib/portfolio/portfolio';

export type GridPhoto = { id: string; thumbUrl: string; previewUrl: string; width: number; height: number };

/**
 * Mosaico de fotos del portafolio (2 columnas en el teléfono, 3 en pantallas
 * grandes, en orden de izquierda a derecha) y la foto abierta a pantalla
 * completa: flechas, teclado y deslizar con el dedo.
 */
export function PortfolioGrid({
  photos,
  label,
  copy,
}: {
  photos: GridPhoto[];
  label: string;
  copy: { open: string; close: string; prev: string; next: string };
}) {
  const [open, setOpen] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);

  const step = useCallback(
    (delta: 1 | -1) => setOpen((i) => (i === null ? i : (i + delta + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, step]);

  const index = new Map(photos.map((p, i) => [p.id, i]));
  const tile = (photo: GridPhoto) => (
    <button
      key={photo.id}
      type="button"
      onClick={() => setOpen(index.get(photo.id) ?? 0)}
      className="group relative block w-full overflow-hidden bg-ink/5"
      style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
      aria-label={`${copy.open} · ${label}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 */}
      <img
        src={photo.thumbUrl}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
      />
    </button>
  );
  const layout = (n: number, className: string) => (
    <div className={`gap-2 sm:gap-3 ${className}`}>
      {masonryColumns(photos, n).map((col, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
          {col.map(tile)}
        </div>
      ))}
    </div>
  );
  const current = open === null ? null : photos[open];

  return (
    <>
      {layout(2, 'flex md:hidden')}
      {layout(3, 'hidden md:flex')}
      {current ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14110f]/95"
          role="dialog"
          aria-modal="true"
          aria-label={label}
          onClick={() => setOpen(null)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 */}
          <img
            key={current.id}
            src={current.previewUrl}
            alt=""
            className="max-h-[88svh] max-w-[94vw] object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20"
            aria-label={copy.close}
          >
            ×
          </button>
          {photos.length > 1 ? (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  step(-1);
                }}
                className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:flex"
                aria-label={copy.prev}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  step(1);
                }}
                className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:flex"
                aria-label={copy.next}
              >
                ›
              </button>
              <span className="absolute bottom-5 left-1/2 -translate-x-1/2 font-body text-[11px] tracking-[0.2em] text-white/70">
                {(open ?? 0) + 1} / {photos.length}
              </span>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
