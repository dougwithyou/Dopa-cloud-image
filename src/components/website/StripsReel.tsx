"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Strip = { src: string; position: string; alt: string; title?: string | null; sub?: string | null };

/** Cada cuánto se abre la siguiente tira. */
const INTERVAL_MS = 3500;

/**
 * Tiras de fotos de la plantilla "Tiras": se abren solas, una cada 3,5 s y en
 * ciclo. Al pasar el mouse, enfocar o tocar una, se abre esa. Se detiene con
 * el mouse encima, fuera de la pantalla, con la pestaña oculta y con
 * "reducir movimiento" (ahí solo cambia al tocar).
 */
export function StripsReel({ items, hint }: { items: Strip[]; hint?: string }) {
  const [open, setOpen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({ hovering: false, inView: true, timer: 0 as number | 0 });

  const scrollTo = useCallback((i: number) => {
    const el = refs.current[i];
    const wrap = box.current;
    if (!el || !wrap || !window.matchMedia("(max-width: 860px)").matches) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    wrap.scrollTo({ left: Math.max(0, el.offsetLeft - wrap.offsetLeft - 16), behavior: smooth ? "smooth" : "auto" });
  }, []);

  const start = useCallback(() => {
    const s = state.current;
    if (s.timer) window.clearInterval(s.timer);
    s.timer = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || s.hovering || !s.inView || document.hidden || items.length < 2) return;
    s.timer = window.setInterval(() => {
      setOpen((cur) => {
        const next = (cur + 1) % items.length;
        scrollTo(next);
        return next;
      });
    }, INTERVAL_MS);
  }, [items.length, scrollTo]);

  useEffect(() => {
    const s = state.current;
    const wrap = box.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const io =
      wrap && "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            s.inView = entries[0]?.isIntersecting ?? true;
            start();
          })
        : null;
    if (wrap && io) io.observe(wrap);
    document.addEventListener("visibilitychange", start);
    reduce.addEventListener("change", start);
    start();
    return () => {
      if (s.timer) window.clearInterval(s.timer);
      io?.disconnect();
      document.removeEventListener("visibilitychange", start);
      reduce.removeEventListener("change", start);
    };
  }, [start]);

  const canHover = () => window.matchMedia("(hover: hover)").matches;

  return (
    <>
      <div
        ref={box}
        className="w-strips"
        onMouseEnter={() => {
          if (!canHover()) return;
          state.current.hovering = true;
          start();
        }}
        onMouseLeave={() => {
          state.current.hovering = false;
          start();
        }}
      >
        {items.map((it, i) => (
          <button
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            aria-label={it.title ? `${it.title}${it.sub ? `, ${it.sub}` : ""}` : it.alt}
            aria-pressed={i === open}
            className={`w-strip${i === open ? " is-open" : ""}`}
            onMouseEnter={() => {
              if (canHover()) setOpen(i);
            }}
            onFocus={() => setOpen(i)}
            onClick={() => {
              setOpen(i);
              start();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 o del bucket del estudio */}
            <img src={it.src} alt={it.alt} style={{ objectPosition: it.position }} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
            {it.title ? (
              <span className="w-cap">
                <b className="block text-[17px] font-semibold leading-tight">{it.title}</b>
                {it.sub}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {hint ? <p className="mt-3.5 text-[13px] text-[var(--w-muted)]">{hint}</p> : null}
    </>
  );
}
