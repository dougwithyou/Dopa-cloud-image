"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "Cómo funciona" con scroll: la lista y la ilustración quedan fijas en
 * pantalla mientras se baja; cada tramo de scroll activa un paso (se abre su
 * texto) y la ilustración cambia a la de ese paso. Tocar un paso lleva a él.
 */
export function HowSteps({
  steps,
  visuals,
  dots,
}: {
  steps: readonly { title: string; text: string }[];
  visuals: React.ReactNode[];
  dots: readonly string[];
}) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = track.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const range = rect.height - window.innerHeight;
      if (range <= 0) return;
      const progress = Math.min(Math.max(-rect.top / range, 0), 0.999);
      setActive(Math.floor(progress * steps.length));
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
  }, [steps.length]);

  /** Baja (o sube) hasta el tramo del paso tocado. */
  function goTo(i: number) {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const range = el.offsetHeight - window.innerHeight;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: top + ((i + 0.5) / steps.length) * range, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    // Un tramo de scroll por paso; el contenido de adentro queda fijo.
    <div ref={track} className="relative" style={{ height: `calc(${steps.length} * 62svh + 100svh - 6rem)` }}>
      <div className="sticky top-20 flex h-[calc(100svh-6rem)] flex-col justify-center gap-4 py-2 lg:grid lg:grid-cols-2 lg:items-center lg:gap-10">
        <ol className="rounded-[30px] bg-white/[0.06] p-2">
          {steps.map((step, i) => {
            const on = i === active;
            return (
              <li key={step.title}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={on ? "step" : undefined}
                  className={`flex w-full items-start gap-4 rounded-[24px] p-3 text-left transition duration-500 sm:p-4 ${
                    on ? "bg-white/[0.08]" : "opacity-45 hover:opacity-80"
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-semibold transition-transform duration-500 sm:h-12 sm:w-12 sm:text-lg ${dots[i]} ${
                      on ? "scale-100" : "scale-90"
                    }`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 pt-2">
                    <span className="block text-lg leading-tight font-medium tracking-tight sm:text-xl">{step.title}</span>
                    <span className={`grid transition-[grid-template-rows] duration-500 ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <span className="overflow-hidden">
                        <span className="block pt-1.5 text-sm text-white/65">{step.text}</span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="relative h-[250px] shrink-0 sm:h-[320px] lg:h-[420px]" aria-hidden>
          {visuals.map((visual, i) => (
            <div
              key={i}
              className={`absolute inset-0 flex items-center justify-center transition duration-500 ease-out lg:[&>*]:scale-[1.35] ${
                i === active ? "translate-y-0 scale-100 opacity-100" : i < active ? "-translate-y-6 scale-95 opacity-0" : "translate-y-6 scale-95 opacity-0"
              }`}
            >
              {visual}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
