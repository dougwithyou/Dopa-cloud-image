"use client";

import { useI18n } from "@/i18n/client";
import { DEFAULT_THEME_COLORS } from "@/lib/landing/theme";
import { TEMPLATE_OPTIONS, type TemplateOption } from "@/lib/landing/templates";

/** Miniatura de cómo se ve una plantilla (traída de Dopa Booking). */
export function TemplateThumbnail({ option }: { option: TemplateOption }) {
  const c = { ...DEFAULT_THEME_COLORS, ...option.theme };
  return (
    <div aria-hidden className="relative flex aspect-[3/4] w-full flex-col overflow-hidden rounded-lg border border-black/5" style={{ background: c.parchment }}>
      <div className="relative flex h-[52%] flex-col justify-end p-2" style={{ background: `linear-gradient(160deg, ${option.swatch[0]}, ${option.swatch[1]})` }}>
        <div className="mb-1 h-[3px] w-1/4 rounded-full" style={{ background: c.gold }} />
        <div className="mb-1 h-[6px] w-3/4 rounded-sm bg-white/90" />
        <div className="mb-2 h-[6px] w-1/2 rounded-sm bg-white/90" />
        <div className="h-[7px] w-[38%] rounded-sm" style={{ background: c.clay }} />
      </div>
      <div className="px-2 pt-2">
        <div className="mx-auto mb-1.5 h-[4px] w-1/2 rounded-sm" style={{ background: c.ink, opacity: 0.7 }} />
        <div className="grid grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-square rounded-[2px]" style={{ background: i === 1 ? c.moss : c.parchment_dim }} />
          ))}
        </div>
      </div>
      <div className="mt-auto flex flex-col items-center gap-1 p-2" style={{ background: c.wine }}>
        <div className="h-[4px] w-1/2 rounded-sm" style={{ background: c.gold }} />
        <div className="h-[6px] w-1/3 rounded-sm" style={{ background: c.clay }} />
      </div>
      {option.decoration === "snow" ? (
        <div className="pointer-events-none absolute inset-0">
          {[[12, 8], [30, 22], [55, 6], [72, 30], [88, 14], [20, 40], [64, 46], [44, 34]].map(([left, top], i) => (
            <span key={i} className="absolute h-[3px] w-[3px] rounded-full bg-white/90" style={{ left: `${left}%`, top: `${top}%` }} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Selector de plantilla con miniaturas. `name` lo incluye en formularios. */
export function TemplatePicker({ value, onChange, name }: { value: string; onChange: (value: string) => void; name?: string }) {
  const labels = useI18n().t.bookings.landings.templates;
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8" role="radiogroup">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      {TEMPLATE_OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`rounded-xl p-1.5 text-left transition ${selected ? "bg-neutral-950 text-white" : "bg-[#f4f4f7] hover:bg-neutral-200"}`}
          >
            <TemplateThumbnail option={option} />
            <span className="mt-1.5 block truncate px-0.5 text-xs font-medium">
              {labels[option.value as keyof typeof labels] ?? option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
