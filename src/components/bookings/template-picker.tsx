"use client";

import { useI18n } from "@/i18n/client";
import { TEMPLATE_OPTIONS, type TemplateOption } from "@/lib/landing/templates";

/** Captura real de una plantilla de página de reserva. */
export const landingTemplateShot = (value: string, locale: string) => `/landing-templates/${value}-${locale === "en" ? "en" : "es"}.jpg`;
/** Captura real de una plantilla de página principal o bio-site. */
export const websiteTemplateShot = (key: string, locale: string) => `/website-templates/${key}-${locale === "en" ? "en" : "es"}.jpg`;

/** Tarjeta de plantilla con su captura real (la misma para todos los tipos de página). */
export function TemplateCard({
  src,
  name,
  desc,
  active,
  onClick,
  selectedLabel,
}: {
  src: string;
  name: string;
  desc?: string;
  active: boolean;
  onClick: () => void;
  selectedLabel: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`group overflow-hidden rounded-2xl border bg-white text-left transition ${active ? "border-neutral-950 ring-2 ring-neutral-950" : "border-black/10 hover:border-black/30"}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element -- captura estática de la plantilla */}
        <img src={src} alt={name} loading="lazy" className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.02]" />
        {active ? (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-neutral-950 px-2.5 py-1 text-xs font-semibold text-white">✓ {selectedLabel}</span>
        ) : null}
      </div>
      <div className="p-3">
        <p className="font-semibold">{name}</p>
        {desc ? <p className="mt-0.5 text-sm text-neutral-500">{desc}</p> : null}
      </div>
    </button>
  );
}

/** Miniatura de una plantilla de reserva (su captura real). */
export function TemplateThumbnail({ option }: { option: TemplateOption }) {
  const { locale } = useI18n();
  return (
    // eslint-disable-next-line @next/next/no-img-element -- captura estática de la plantilla
    <img src={landingTemplateShot(option.value, locale)} alt="" aria-hidden className="aspect-[3/4] w-full rounded-lg border border-black/5 object-cover object-top" />
  );
}

/** Selector de plantilla de reserva con capturas reales. `name` lo incluye en formularios. */
export function TemplatePicker({ value, onChange, name }: { value: string; onChange: (value: string) => void; name?: string }) {
  const { t, locale } = useI18n();
  const labels = t.bookings.landings.templates;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      {TEMPLATE_OPTIONS.map((option) => (
        <TemplateCard
          key={option.value}
          src={landingTemplateShot(option.value, locale)}
          name={labels[option.value as keyof typeof labels] ?? option.label}
          active={option.value === value}
          onClick={() => onChange(option.value)}
          selectedLabel={t.bookings.website.selected}
        />
      ))}
    </div>
  );
}
