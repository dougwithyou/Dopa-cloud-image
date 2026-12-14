"use client";

import { useEffect, useRef } from "react";
import { Shot, type Photo } from "@/components/landing/visuals";

const CARDS: Photo[] = [
  "family-autumn-480x600", "family-tree-480x600", "baby-santa-480x600", "bride-480x600", "maternity-480x600",
  "shoulders-480x600", "couple-480x600", "creator-480x600", "couple-smile-480x600",
];
const SPREAD = 0.155; // separación entre fotos, como fracción del ancho
const SECONDS_PER_CARD = 3.2;

/**
 * Abanico de fotos en arco que gira despacio: las fotos avanzan por el arco,
 * entran por un lado y salen por el otro. Solo mueve `transform` (sin
 * re-renderizar React), se pausa fuera de pantalla y con "reducir
 * movimiento" queda quieto.
 */
export function PhotoFan({ className = "" }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const n = CARDS.length;
    let width = el.clientWidth;
    let phase = 0;
    let last = 0;
    let frame = 0;
    let visible = true;

    const place = () => {
      cards.current.forEach((card, i) => {
        if (!card) return;
        const o = ((((i - phase) % n) + n) % n) - (n - 1) / 2; // -4 … 4
        const w = card.offsetWidth || 1;
        const x = o * SPREAD * width - w / 2;
        const fade = Math.min(Math.max(1 - (Math.abs(o) - 3) / 1.1, 0), 1);
        card.style.transform = `translateX(${x}px) translateY(${o * o * 9}%) rotate(${o * 7}deg)`;
        card.style.opacity = String(fade);
        card.style.zIndex = String(10 - Math.round(Math.abs(o)));
      });
    };

    const tick = (now: number) => {
      if (last) phase = (phase + (now - last) / 1000 / SECONDS_PER_CARD) % n;
      last = now;
      place();
      frame = visible ? requestAnimationFrame(tick) : 0;
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = () => {
      if (!frame && visible && !reduce.matches) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    const ro = new ResizeObserver(() => {
      width = el.clientWidth;
      place();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(el);

    place();
    start();
    const onReduce = () => (reduce.matches ? (cancelAnimationFrame(frame), (frame = 0)) : start());
    reduce.addEventListener("change", onReduce);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      reduce.removeEventListener("change", onReduce);
    };
  }, []);

  return (
    <div ref={box} className={`relative ${className}`} aria-hidden>
      {CARDS.map((p, i) => (
        <span
          key={i}
          ref={(node) => {
            cards.current[i] = node;
          }}
          className="absolute top-0 left-1/2 block w-[30%] max-w-[210px] rounded-[20px] bg-white p-1.5 shadow-[0_30px_60px_-25px_rgb(0_0_0/0.6)] will-change-transform sm:p-2"
          style={{ opacity: 0 }}
        >
          <Shot p={p} className="aspect-[4/5] rounded-[15px]" />
        </span>
      ))}
    </div>
  );
}
