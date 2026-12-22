"use client";

import { useEffect, useRef } from "react";

export type Strip = { src: string; position: string; alt: string; title?: string | null; sub?: string | null };

/** Tiras por segundo: unos 3 s cada una (más lento con "reducir movimiento"). */
const SPEED = 0.34;
const SPEED_REDUCED = 0.16;

/**
 * Tiras de fotos de la plantilla "Tiras": pasan solas en un movimiento
 * continuo, una se abre mientras la anterior se cierra, con un acercamiento
 * suave de la foto. Al pasar el mouse se queda en esa; al tocar o enfocar
 * una, va a esa y el ciclo sigue desde ahí. Se pausa fuera de la pantalla y
 * con la pestaña oculta; con "reducir movimiento" va más lento.
 */
export function StripsReel({ items, hint }: { items: Strip[]; hint?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const ctl = useRef<{ go: (i: number, hold: boolean) => void; release: () => void } | null>(null);

  useEffect(() => {
    const wrap = box.current;
    if (!wrap) return;
    const strips = [...wrap.querySelectorAll<HTMLButtonElement>(".w-strip")];
    const n = strips.length;
    if (!n) return;
    const caps = strips.map((s) => s.querySelector<HTMLElement>(".w-cap"));
    const pics = strips.map((s) => s.querySelector<HTMLElement>("img"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pos = 0;
    let target: number | null = null;
    let hold = false;
    let inView = true;
    let last = 0;
    let raf = 0;
    // Distancia más corta en el ciclo (la última tira está junto a la primera).
    const dist = (d: number) => {
      d = ((d % n) + n) % n;
      return d > n / 2 ? d - n : d;
    };
    const draw = () => {
      for (let i = 0; i < n; i++) {
        const d = dist(i - pos);
        const w = Math.exp(-(d * d) / 0.5);
        strips[i].style.flexGrow = (1 + 1.6 * w).toFixed(3);
        const cap = caps[i];
        if (cap) cap.style.opacity = Math.max(0, (w - 0.55) / 0.45).toFixed(2);
        const pic = pics[i];
        if (pic) pic.style.transform = `scale(${(1 + 0.035 * w).toFixed(3)})`;
        const open = w > 0.9;
        strips[i].classList.toggle("is-open", open);
        strips[i].setAttribute("aria-pressed", String(open));
      }
    };
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      if (n > 1) {
        if (target !== null) {
          const d = dist(target - pos);
          pos += d * Math.min(1, dt * 4);
          if (Math.abs(d) < 0.004) {
            pos = target;
            if (!hold) target = null;
          }
        } else pos += dt * (reduce.matches ? SPEED_REDUCED : SPEED);
        pos = ((pos % n) + n) % n;
      }
      draw();
      raf = inView && !document.hidden && n > 1 ? requestAnimationFrame(frame) : 0;
    };
    const run = () => {
      if (!raf && inView && !document.hidden && n > 1) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    ctl.current = {
      go: (i, h) => {
        target = i;
        hold = h;
        run();
      },
      release: () => {
        hold = false;
      },
    };
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            run();
          })
        : null;
    io?.observe(wrap);
    document.addEventListener("visibilitychange", run);
    draw();
    run();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener("visibilitychange", run);
      ctl.current = null;
    };
  }, [items.length]);

  const canHover = () => window.matchMedia("(hover: hover)").matches;

  return (
    <>
      <div ref={box} className="w-strips">
        {items.map((it, i) => (
          <button
            key={i}
            type="button"
            aria-label={it.title ? `${it.title}${it.sub ? `, ${it.sub}` : ""}` : it.alt}
            aria-pressed={i === 0}
            className={`w-strip${i === 0 ? " is-open" : ""}`}
            onMouseEnter={() => {
              if (canHover()) ctl.current?.go(i, true);
            }}
            onMouseLeave={() => ctl.current?.release()}
            onFocus={() => ctl.current?.go(i, false)}
            onClick={() => ctl.current?.go(i, false)}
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
