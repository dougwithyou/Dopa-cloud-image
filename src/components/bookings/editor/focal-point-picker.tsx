"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";

export type FocalPoint = { x: number; y: number };

/**
 * Ventana para marcar el punto de enfoque de una foto (traída de Dopa
 * Booking): la foto se ve completa y un toque marca lo que siempre debe
 * verse. Las vistas previas muestran cómo queda en computadora, teléfono y
 * en el cuadro de la galería.
 */
export function FocalPointPicker({
  imageUrl,
  value,
  onSave,
  onClose,
}: {
  imageUrl: string;
  value: FocalPoint;
  onSave: (point: FocalPoint) => void;
  onClose: () => void;
}) {
  const f = useI18n().t.bookings.editor.focal;
  const [point, setPoint] = useState<FocalPoint>(value);
  const position = `${point.x}% ${point.y}%`;
  const previews = [
    { label: f.desktop, aspect: "16 / 9", width: "w-40" },
    { label: f.phone, aspect: "9 / 16", width: "w-[4.5rem]" },
    { label: f.square, aspect: "1 / 1", width: "w-24" },
  ];

  function pick(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const round = (n: number) => Math.round(Math.min(100, Math.max(0, n)));
    setPoint({ x: round(((e.clientX - rect.left) / rect.width) * 100), y: round(((e.clientY - rect.top) / rect.height) * 100) });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={f.title}>
      <div className="w-full max-w-2xl space-y-4 rounded-[26px] bg-white p-5 shadow-xl">
        <div>
          <h3 className="font-semibold">{f.title}</h3>
          <p className="text-sm text-neutral-500">{f.help}</p>
        </div>
        <div className="flex justify-center rounded-xl bg-neutral-100">
          <div className="relative inline-block cursor-crosshair touch-none select-none" onPointerDown={pick}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="" draggable={false} className="block max-h-[50vh] w-auto max-w-full" />
            <span
              className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.45)]"
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
            >
              <span className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          {previews.map((p) => (
            <div key={p.label} className="text-center">
              <div className={`${p.width} overflow-hidden rounded-lg border border-neutral-200`} style={{ aspectRatio: p.aspect }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="" className="h-full w-full object-cover" style={{ objectPosition: position }} />
              </div>
              <div className="mt-1 text-[10px] tracking-wide text-neutral-500 uppercase">{p.label}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPoint({ x: 50, y: 50 })}>{f.resetCenter}</button>
          <button type="button" className="btn-secondary" onClick={onClose}>{f.cancel}</button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onSave(point);
              onClose();
            }}
          >
            {f.save}
          </button>
        </div>
      </div>
    </div>
  );
}
