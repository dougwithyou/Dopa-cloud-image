"use client";

import { useEffect, useRef, useState } from "react";

type Step = { title: string; text: string; icon: React.ReactNode; tone: string };

/**
 * Recorrido en onda: una línea ondulada (amarillo → azul) pasa por cada hito.
 * En el teléfono baja por la izquierda; en computadora cruza de lado a lado.
 * Al bajar, la línea se dibuja y cada hito aparece desde la derecha cuando la
 * línea llega a él. Con "reducir movimiento" se ve completo y quieto.
 */
export function ProcessWave({ steps }: { steps: Step[] }) {
  const box = useRef<HTMLOListElement>(null);
  const nodes = useRef<(HTMLSpanElement | null)[]>([]);
  const line = useRef<SVGPathElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; d: string } | null>(null);
  const [shown, setShown] = useState(0);

  // Traza la onda por el centro de cada hito (se recalcula al cambiar el tamaño).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const pts = nodes.current
        .filter((n): n is HTMLSpanElement => Boolean(n))
        .map((n) => {
          const r = n.getBoundingClientRect();
          return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
        });
      if (pts.length < 2) return;
      const horizontal = window.matchMedia("(min-width: 1024px)").matches;
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        if (horizontal) {
          const dx = (b.x - a.x) / 2;
          d += ` C ${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
        } else {
          const dy = (b.y - a.y) / 3;
          const bulge = (i % 2 ? 1 : -1) * 26;
          d += ` C ${a.x + bulge} ${a.y + dy} ${b.x + bulge} ${b.y - dy} ${b.x} ${b.y}`;
        }
      }
      setGeo({ w: base.width, h: base.height, d });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // El avance del scroll dibuja la línea y muestra los hitos.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = reduce ? 1 : Math.min(Math.max((vh * 0.78 - r.top) / (r.height * 0.9), 0), 1);
      if (line.current) line.current.style.strokeDashoffset = String(1 - p);
      const count = steps.filter((_, i) => p > 0 && p >= (i / (steps.length - 1)) * 0.97).length;
      setShown(count);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [steps]);

  return (
    <ol ref={box} className="relative lg:grid lg:grid-cols-5 lg:gap-6">
      {geo ? (
        <svg className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h} aria-hidden>
          <defs>
            <linearGradient id="wave-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={geo.w} y2={geo.h}>
              <stop offset="0" stopColor="#f6c143" />
              <stop offset="1" stopColor="#55aef0" />
            </linearGradient>
          </defs>
          {/* Sombra suave de la onda, como en una lámina impresa */}
          <path d={geo.d} fill="none" stroke="rgb(0 0 0 / 0.05)" strokeWidth="12" strokeLinecap="round" transform="translate(0 10)" />
          <path
            ref={line}
            d={geo.d}
            fill="none"
            stroke="url(#wave-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="1"
          />
        </svg>
      ) : null}

      {steps.map((step, i) => {
        const on = i < shown;
        const low = i % 2 === 0;
        return (
          <li key={step.title} className="relative flex gap-3 pb-9 last:pb-0 lg:flex-col lg:gap-0 lg:pb-0">
            <div className={`relative flex w-[68px] shrink-0 justify-center lg:w-auto lg:justify-start ${low ? "lg:order-2" : "lg:order-1 lg:mt-6"}`}>
              <span
                ref={(n) => {
                  nodes.current[i] = n;
                }}
                className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_12px_30px_-10px_rgb(0_0_0/0.35)] ring-1 ring-black/5 transition duration-500 ${
                  on ? "scale-100 opacity-100" : "scale-50 opacity-0"
                }`}
              >
                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${step.tone}`}>{step.icon}</span>
              </span>
            </div>
            <div
              className={`milestone relative min-w-0 flex-1 pt-1 ${on ? "in" : ""} ${
                low ? "lg:order-1 lg:flex lg:min-h-[170px] lg:flex-col lg:justify-end lg:pt-0 lg:pb-6" : "lg:order-2 lg:pt-6"
              }`}
            >
              <span className="pointer-events-none absolute -top-3 right-0 text-7xl leading-none font-semibold text-neutral-100 select-none lg:-top-1 lg:right-2" aria-hidden>
                {i + 1}
              </span>
              <h3 className="relative text-lg font-semibold tracking-tight">{step.title}</h3>
              <p className="relative mt-1 text-sm leading-snug text-neutral-500">{step.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
