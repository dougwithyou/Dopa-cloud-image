"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { TEMPLATE_OPTIONS, templateOf, type TemplateOption } from "@/lib/landing/templates";
import { themeToStyle } from "@/lib/landing/theme";
import { templateFontClasses } from "@/lib/template-fonts";
import { BrandMark, type BrandInfo } from "@/components/public/BrandMark";
/**
 * Vista en vivo de una plantilla del sitio con fotos de muestra y el logo del
 * fotógrafo (nunca fotos de sus clientes), achicada al ancho de la tarjeta.
 */
function LiveSiteThumb({ template, name }: { template: string; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1280));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0">
      {scale > 0 ? (
        <iframe
          title={name}
          src={`/preview/website?sample=1&template=${template}`}
          loading="lazy"
          tabIndex={-1}
          aria-hidden
          className="origin-top-left border-0"
          style={{ width: 1280, height: 1600, transform: `scale(${scale})` }}
        />
      ) : null}
    </div>
  );
}

/** Tarjeta de plantilla del sitio con su vista en vivo (la misma para todos los tipos de página). */
export function TemplateCard({
  template,
  name,
  desc,
  active,
  onClick,
  selectedLabel,
}: {
  template: string;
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
        <LiveSiteThumb template={template} name={name} />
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

/** Miniatura de una plantilla de reserva: foto de ejemplo, su tipografía y sus colores. */
export function TemplateThumbnail({ option, brand }: { option: TemplateOption; brand?: BrandInfo | null }) {
  const { locale } = useI18n();
  const dark = option.tone !== "light";
  const headline = (locale === "en" ? option.sample.headline.en : option.sample.headline.es).replace(/\*\*/g, "");
  return (
    <div
      aria-hidden
      style={themeToStyle(option.theme)}
      className={`tpl-${option.value} ${templateFontClasses} relative flex aspect-[4/5] w-full flex-col overflow-hidden rounded-xl ${dark ? "bg-ink text-white" : "bg-parchment text-ink"}`}
    >
      {option.tone === "photo" ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto de ejemplo (Pexels)
        <img src={option.sample.photos[0]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : null}
      {option.tone === "photo" ? <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" /> : null}
      <div className="relative flex items-center px-2.5 pt-2.5 text-[11px]">
        <BrandMark brand={brand ?? { name: "Studio", logoUrl: null }} surface={option.tone} size="footer" className="[&_img]:h-5 [&_span]:text-[12px]" />
      </div>
      {option.tone !== "photo" ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto de ejemplo (Pexels)
        <img
          src={option.sample.photos[0]}
          alt=""
          loading="lazy"
          className={`relative mx-2.5 mt-2 min-h-0 flex-1 object-cover ${option.value === "quinceanera" ? "rounded-t-full rounded-b-lg" : "rounded-lg"}`}
        />
      ) : (
        <div className="flex-1" />
      )}
      <p className={`font-display relative px-2.5 pb-1 pt-2 text-[17px] leading-[1.05] ${option.value === "senior" ? "uppercase" : ""}`}>{headline}</p>
      <div className="relative px-2.5 pb-2.5">
        <span className={`inline-block h-2 w-10 rounded-full ${dark ? "bg-gold" : "bg-clay"}`} />
      </div>
    </div>
  );
}

/**
 * Selector de plantilla de reserva: miniaturas con su tipografía y una vista
 * previa grande (escritorio o celular) con el logo del fotógrafo y fotos de
 * ejemplo. `name` la incluye en formularios.
 */
export function TemplatePicker({
  value,
  onChange,
  name,
  brand,
}: {
  value: string;
  onChange: (value: string) => void;
  name?: string;
  brand?: BrandInfo | null;
}) {
  const { t } = useI18n();
  const labels = t.bookings.landings.templates;
  const descs = t.bookings.landings.templateDesc;
  const p = t.bookings.landings.picker;
  const current = templateOf(value);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(800);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBoxW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const frameW = device === "desktop" ? 1280 : 390;
  const frameH = device === "desktop" ? 860 : 780;
  const scale = Math.min(1, boxW / frameW);
  const src = `/preview/landing-template?template=${encodeURIComponent(current.value)}`;
  return (
    <div className="space-y-4">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup">
        {TEMPLATE_OPTIONS.map((option) => {
          const active = option.value === current.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={`group overflow-hidden rounded-2xl border bg-white p-1.5 text-left transition ${active ? "border-neutral-950 ring-2 ring-neutral-950" : "border-black/10 hover:border-black/30"}`}
            >
              <TemplateThumbnail option={option} brand={brand} />
              <div className="px-1.5 pb-1 pt-2">
                <p className="text-sm font-semibold">
                  {active ? "✓ " : ""}
                  {labels[option.value as keyof typeof labels] ?? option.label}
                </p>
                <p className="mt-0.5 text-[13px] leading-snug text-neutral-500">{descs[option.value as keyof typeof descs]}</p>
              </div>
            </button>
          );
        })}
      </div>
      <section className="rounded-2xl border border-black/10 bg-neutral-50 p-3 sm:p-4" aria-label={p.preview}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold">
              {p.preview} · {labels[current.value as keyof typeof labels] ?? current.label}
            </p>
            <p className="text-[13px] text-neutral-500">
              {p.fonts}: {current.fonts[0] === current.fonts[1] ? current.fonts[0] : `${current.fonts[0]} · ${current.fonts[1]}`}. {p.withYourLogo}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-full bg-neutral-200 p-1 text-sm">
              {(["desktop", "phone"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={device === d}
                  onClick={() => setDevice(d)}
                  className="min-h-9 rounded-full px-3 font-semibold text-neutral-600 aria-pressed:bg-white aria-pressed:text-neutral-950 aria-pressed:shadow-sm"
                >
                  {d === "desktop" ? p.desktop : p.phone}
                </button>
              ))}
            </div>
            <a href={src} target="_blank" rel="noopener noreferrer" className="btn-ghost hidden text-sm sm:inline-flex">
              {p.open}
            </a>
          </div>
        </div>
        <div ref={box} className="overflow-hidden rounded-xl bg-neutral-200">
          <div className="mx-auto" style={{ width: frameW * scale, height: frameH * scale }}>
            <iframe
              key={src + device}
              src={src}
              title={p.preview}
              loading="lazy"
              style={{ width: frameW, height: frameH, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, display: "block", background: "#fff" }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
