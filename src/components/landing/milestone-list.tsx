"use client";

import { useEffect, useRef } from "react";

/**
 * Lista tipo recorrido: cada punto entra desde la derecha cuando aparece en
 * pantalla y la línea que lo une con el siguiente se dibuja hacia abajo.
 */
export function MilestoneList({
  items,
}: {
  items: { text: string; icon: React.ReactNode; tone: string }[];
}) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const rows = [...el.querySelectorAll<HTMLElement>(".milestone")];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.5, rootMargin: "0px 0px -8% 0px" },
    );
    rows.forEach((row) => io.observe(row));
    return () => io.disconnect();
  }, []);

  return (
    <ol ref={list} className="mt-7">
      {items.map((item, i) => (
        <li key={item.text} className="milestone relative flex gap-4 pb-4 last:pb-0" style={{ transitionDelay: `${(i % 2) * 90}ms` }}>
          <div className="relative flex flex-col items-center">
            <span className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${item.tone}`}>{item.icon}</span>
            {i < items.length - 1 ? <span className="milestone-line absolute top-10 bottom-0 w-0.5 rounded-full bg-black/10" aria-hidden /> : null}
          </div>
          <p className="flex-1 rounded-2xl bg-dash-bg px-4 py-3 text-sm leading-snug text-neutral-700">{item.text}</p>
        </li>
      ))}
    </ol>
  );
}
