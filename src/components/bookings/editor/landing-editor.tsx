"use client";

import type { AiCredits } from "@/lib/ai-credits";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import type {
  BookingProductRow,
  DiscountCodeRow,
  GalleryItem,
  IncludedItem,
  LandingPageRow,
  LocationRow,
} from "@/types/database";
import type { LandingCopy } from "@/lib/landing/ai-shared";
import { resolveSectionOrder, type LandingPageSectionKey } from "@/lib/landing/sections";
import { DEFAULT_THEME_COLORS, THEME_PRESETS, type LandingPageTheme, type ThemeColorKey } from "@/lib/landing/theme";
import { getTemplate } from "@/lib/landing/templates";
import { LANDING_SLUG } from "@/lib/landing/slug";
import { saveLanding } from "@/app/dashboard/bookings/landing-actions";
import { TemplatePicker } from "../template-picker";
import type { BrandInfo } from "@/components/public/BrandMark";
import { blocksPublishing, landingGaps } from "@/lib/landing/readiness";
import { AiCopyCard } from "./ai-copy-card";
import { FocalPointPicker } from "./focal-point-picker";
import { UploadButton } from "./upload-button";

// Editor de landings (traído de Dopa Booking, LandingPageEditor). Todo queda en
// el estado local hasta pulsar Guardar.

const MAX_GALLERY = 6;
const COPY_KEYS = [
  "eyebrow_en", "eyebrow_es", "headline_en", "headline_es", "subheadline_en", "subheadline_es",
  "cta_primary_en", "cta_primary_es", "cta_secondary_en", "cta_secondary_es",
  "gallery_eyebrow_en", "gallery_eyebrow_es", "gallery_heading_en", "gallery_heading_es",
  "about_heading_en", "about_heading_es", "about_body_en", "about_body_es",
  "closer_heading_en", "closer_heading_es", "closer_body_en", "closer_body_es",
] as const satisfies readonly (keyof LandingCopy)[];
type CopyKey = (typeof COPY_KEYS)[number];
type Copy = Record<CopyKey, string>;
const COLOR_KEYS = Object.keys(DEFAULT_THEME_COLORS) as ThemeColorKey[];

type State = {
  slug: string;
  template: string;
  status: LandingPageRow["status"];
  copy: Copy;
  hero_image_url: string | null;
  hero_focal_x: number;
  hero_focal_y: number;
  about_image_url: string | null;
  background_music_url: string | null;
  gallery: Required<Pick<GalleryItem, "url" | "tag_en" | "tag_es" | "focal_x" | "focal_y">>[];
  included_items: Required<IncludedItem>[];
  base_price: string;
  show_price: boolean;
  included_people: string;
  extra_person_price: string;
  max_people: string;
  meta_pixel_id: string;
  discount_code_id: string;
  theme: LandingPageTheme;
  section_order: LandingPageSectionKey[];
  locationIds: string[];
  productIds: string[];
};

const dollars = (cents: number | null | undefined) => (cents == null ? "" : (cents / 100).toFixed(2).replace(/\.00$/, ""));
const cents = (value: string) => Math.max(0, Math.round((Number.parseFloat(value.replace(",", ".")) || 0) * 100));
const int = (value: string, min: number) => Math.max(min, Number.parseInt(value, 10) || min);

function initialState(page: LandingPageRow, locationIds: string[], productIds: string[]): State {
  const copy = Object.fromEntries(COPY_KEYS.map((k) => [k, (page[k] as string | null) ?? ""])) as Copy;
  return {
    slug: page.slug,
    template: page.template,
    status: page.status,
    copy,
    hero_image_url: page.hero_image_url,
    hero_focal_x: Number(page.hero_focal_x ?? 50),
    hero_focal_y: Number(page.hero_focal_y ?? 50),
    about_image_url: page.about_image_url,
    background_music_url: page.background_music_url,
    gallery: [...(page.gallery ?? [])]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((g) => ({ url: g.url, tag_en: g.tag_en ?? "", tag_es: g.tag_es ?? "", focal_x: g.focal_x ?? 50, focal_y: g.focal_y ?? 50 })),
    included_items: (page.included_items ?? []).map((i) => ({ en: i.en ?? "", es: i.es ?? "" })),
    base_price: dollars(page.base_price_cents),
    show_price: page.show_price,
    included_people: String(page.included_people),
    extra_person_price: dollars(page.extra_person_price_cents),
    max_people: String(page.max_people),
    meta_pixel_id: page.meta_pixel_id ?? "",
    discount_code_id: page.discount_code_id ?? "",
    theme: page.theme ?? {},
    section_order: resolveSectionOrder(page.section_order),
    locationIds,
    productIds,
  };
}

function Card({ title, help, children }: { title: string; help?: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {help ? <p className="mt-0.5 text-sm text-neutral-500">{help}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Paired({
  label,
  help,
  en,
  es,
  onEn,
  onEs,
  textarea = false,
}: {
  label: string;
  help?: string;
  en: string;
  es: string;
  onEn: (v: string) => void;
  onEs: (v: string) => void;
  textarea?: boolean;
}) {
  const field = (lang: "EN" | "ES", value: string, onChange: (v: string) => void) => (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold tracking-wide text-neutral-400 uppercase">{lang}</span>
      {textarea ? (
        <textarea className="input" rows={4} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
  return (
    <div>
      <span className="label">{label}</span>
      <div className="grid gap-3 sm:grid-cols-2">
        {field("EN", en, onEn)}
        {field("ES", es, onEs)}
      </div>
      {help ? <p className="mt-1 text-xs text-neutral-500">{help}</p> : null}
    </div>
  );
}

export function LandingEditor({
  page,
  locations,
  products,
  discountCodes,
  initialLocationIds,
  initialProductIds,
  publicLink,
  aiCredits,
  brand,
}: {
  page: LandingPageRow;
  locations: Pick<LocationRow, "id" | "name" | "is_active">[];
  products: Pick<BookingProductRow, "id" | "name" | "name_es" | "price_cents" | "currency" | "is_active" | "images">[];
  discountCodes: Pick<DiscountCodeRow, "id" | "code">[];
  initialLocationIds: string[];
  initialProductIds: string[];
  publicLink: string | null;
  aiCredits: AiCredits;
  brand: BrandInfo;
}) {
  const { t, locale } = useI18n();
  const e = t.bookings.editor;
  const router = useRouter();
  const [state, setState] = useState<State>(() => initialState(page, initialLocationIds, initialProductIds));
  const [dirty, setDirty] = useState(false);
  const [focal, setFocal] = useState<"hero" | number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, startSaving] = useTransition();

  function update(patch: Partial<State> | ((s: State) => Partial<State>)) {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
    setDirty(true);
    setMessage(null);
  }
  const setCopy = (key: CopyKey) => (value: string) => update((s) => ({ copy: { ...s.copy, [key]: value } }));
  const pair = (base: string) => ({
    en: state.copy[`${base}_en` as CopyKey],
    es: state.copy[`${base}_es` as CopyKey],
    onEn: setCopy(`${base}_en` as CopyKey),
    onEs: setCopy(`${base}_es` as CopyKey),
  });
  const fail = (text: string) => setMessage({ ok: false, text });
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const money = (c: number, currency: string) =>
    new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: currency.toUpperCase() }).format(c / 100);

  function pickTemplate(value: string) {
    const tpl = getTemplate(value);
    update({ template: value, ...(tpl?.theme ? { theme: { ...tpl.theme } } : {}) });
  }

  const gaps = landingGaps({
    hero_image_url: state.hero_image_url,
    gallery: state.gallery,
    base_price_cents: state.base_price.trim() ? cents(state.base_price) : null,
    subheadline_en: state.copy.subheadline_en,
    subheadline_es: state.copy.subheadline_es,
    about_body_en: state.copy.about_body_en,
    about_body_es: state.copy.about_body_es,
  });

  function save() {
    if (!LANDING_SLUG.test(state.slug)) return fail(e.errors.slug);
    startSaving(async () => {
      const result = await saveLanding({
        id: page.id,
        slug: state.slug,
        template: state.template,
        status: state.status,
        copy: state.copy,
        hero_image_url: state.hero_image_url,
        hero_focal_x: state.hero_focal_x,
        hero_focal_y: state.hero_focal_y,
        about_image_url: state.about_image_url,
        background_music_url: state.background_music_url,
        gallery: state.gallery.map((g, i) => ({ ...g, order: i })),
        included_items: state.included_items,
        base_price_cents: state.base_price.trim() ? cents(state.base_price) : null,
        show_price: state.show_price,
        included_people: int(state.included_people, 1),
        extra_person_price_cents: cents(state.extra_person_price),
        max_people: int(state.max_people, 1),
        meta_pixel_id: state.meta_pixel_id.trim(),
        discount_code_id: state.discount_code_id,
        theme: state.theme as Record<ThemeColorKey, string>,
        section_order: state.section_order,
        locationIds: state.locationIds,
        productIds: state.productIds,
      });
      if (result?.error) return fail(result.error);
      setDirty(false);
      setMessage({ ok: true, text: e.saved });
      router.refresh();
    });
  }

  const focalItem = focal === null ? null : focal === "hero" ? null : state.gallery[focal];
  const focalUrl = focal === "hero" ? state.hero_image_url : focalItem?.url;

  return (
    <div className="max-w-4xl space-y-6 pb-28">
      <AiCopyCard
        template={state.template}
        hasExistingCopy={COPY_KEYS.some((k) => state.copy[k].trim() !== "") || state.included_items.some((i) => i.en.trim() || i.es.trim())}
        onApply={({ included_items, ...texts }) =>
          // "Qué incluye" solo se reemplaza si la IA escribió algo (si el brief no lo decía, se deja como estaba).
          update((s) => ({
            copy: { ...s.copy, ...texts },
            ...(included_items.length ? { included_items: included_items.map((i) => ({ en: i.en.trim(), es: i.es.trim() })) } : {}),
          }))
        }
        credits={aiCredits}
      />

      <Card title={e.template} help={e.templateHelp}>
        <TemplatePicker value={state.template} onChange={pickTemplate} brand={brand} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{e.status}</span>
            <select className="input" value={state.status} onChange={(ev) => update({ status: ev.target.value as State["status"] })}>
              {(["draft", "published", "archived"] as const).map((s) => (
                <option key={s} value={s}>{t.bookings.landings.status[s]}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">{e.slug}</span>
            <input className="input" value={state.slug} autoCapitalize="none" onChange={(ev) => update({ slug: ev.target.value.toLowerCase() })} />
            {publicLink ? <span className="mt-1 block truncate text-xs text-neutral-500">{publicLink}/{state.slug}</span> : null}
          </label>
        </div>
        {gaps.length && state.status !== "archived" ? (
          <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            <p className="font-semibold">{t.bookings.landings.gaps.title}</p>
            <ul className="mt-1 list-disc pl-5">
              {gaps.map((g) => <li key={g}>{t.bookings.landings.gaps[g]}</li>)}
            </ul>
            {blocksPublishing(gaps) ? <p className="mt-1">{t.bookings.landings.gaps.blocked}</p> : null}
          </div>
        ) : null}
      </Card>

      <Card title={e.hero} help={e.photosHelp}>
        <div className="flex flex-wrap items-start gap-4">
          {state.hero_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={state.hero_image_url}
              alt=""
              className="h-28 w-44 rounded-xl object-cover"
              style={{ objectPosition: `${state.hero_focal_x}% ${state.hero_focal_y}%` }}
            />
          ) : null}
          <div className="flex flex-col gap-2">
            <UploadButton
              folder="hero"
              label={state.hero_image_url ? e.replace : e.upload}
              onError={fail}
              onUploaded={(url) => {
                update({ hero_image_url: url, hero_focal_x: 50, hero_focal_y: 50 });
                setFocal("hero");
              }}
            />
            {state.hero_image_url ? (
              <button type="button" className="btn-ghost" onClick={() => setFocal("hero")}>⌖ {e.setCenter}</button>
            ) : null}
          </div>
        </div>
        <Paired label={e.eyebrow} {...pair("eyebrow")} />
        <Paired label={e.headline} help={e.headlineHelp} {...pair("headline")} />
        <Paired label={e.subheadline} {...pair("subheadline")} textarea />
        <Paired label={e.ctaPrimary} {...pair("cta_primary")} />
        <Paired label={e.ctaSecondary} {...pair("cta_secondary")} />
      </Card>

      <Card title={`${e.gallery} · ${state.gallery.length}/${MAX_GALLERY}`}>
        <Paired label={e.galleryEyebrow} {...pair("gallery_eyebrow")} />
        <Paired label={e.galleryHeading} help={e.headlineHelp} {...pair("gallery_heading")} />
        <ul className="space-y-3">
          {state.gallery.map((g, idx) => (
            <li key={g.url} className="flex flex-col gap-3 rounded-xl bg-[#f4f4f7] p-3 sm:flex-row sm:items-start">
              <div className="flex shrink-0 flex-col items-start gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.url} alt="" className="h-20 w-20 rounded-lg object-cover" style={{ objectPosition: `${g.focal_x}% ${g.focal_y}%` }} />
                <button type="button" className="text-xs font-medium text-neutral-600 hover:text-neutral-950" onClick={() => setFocal(idx)}>
                  ⌖ {e.setCenter}
                </button>
              </div>
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                {(["tag_en", "tag_es"] as const).map((key) => (
                  <input
                    key={key}
                    className="input !bg-white"
                    placeholder={`${e.tag} (${key === "tag_en" ? "EN" : "ES"})`}
                    value={g[key]}
                    onChange={(ev) => update((s) => ({ gallery: s.gallery.map((x, i) => (i === idx ? { ...x, [key]: ev.target.value } : x)) }))}
                  />
                ))}
              </div>
              <button type="button" className="btn-ghost text-sm text-red-600" onClick={() => update((s) => ({ gallery: s.gallery.filter((_, i) => i !== idx) }))}>
                {e.remove}
              </button>
            </li>
          ))}
        </ul>
        {state.gallery.length < MAX_GALLERY ? (
          <UploadButton
            folder="gallery"
            label={e.addPhoto}
            onError={fail}
            onUploaded={(url) => {
              update((s) => ({ gallery: [...s.gallery, { url, tag_en: "", tag_es: "", focal_x: 50, focal_y: 50 }] }));
              setFocal(state.gallery.length);
            }}
          />
        ) : null}
      </Card>

      <Card title={e.music} help={e.musicHelp}>
        {state.background_music_url ? (
          <div className="flex flex-wrap items-center gap-3">
            <audio controls src={state.background_music_url} className="h-10 max-w-full" />
            <button type="button" className="btn-ghost" onClick={() => update({ background_music_url: null })}>{e.removeMusic}</button>
          </div>
        ) : null}
        <UploadButton
          folder="music"
          label={state.background_music_url ? e.replaceMusic : e.uploadMusic}
          onError={fail}
          onUploaded={(url) => update({ background_music_url: url })}
        />
      </Card>

      <Card title={e.about}>
        <div className="flex flex-wrap items-start gap-4">
          {state.about_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={state.about_image_url} alt="" className="h-28 w-24 rounded-xl object-cover" />
          ) : null}
          <UploadButton folder="about" label={state.about_image_url ? e.replace : e.upload} onError={fail} onUploaded={(url) => update({ about_image_url: url })} />
        </div>
        <Paired label={e.aboutHeading} {...pair("about_heading")} />
        <Paired label={e.aboutBody} {...pair("about_body")} textarea />
      </Card>

      <Card title={e.closer}>
        <Paired label={e.closerHeading} help={e.headlineHelp} {...pair("closer_heading")} />
        <Paired label={e.closerBody} {...pair("closer_body")} textarea />
      </Card>

      <Card title={e.palette} help={e.paletteHelp}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {THEME_PRESETS.map((preset) => {
            const active = COLOR_KEYS.every((k) => (state.theme[k] ?? DEFAULT_THEME_COLORS[k]) === preset.colors[k]);
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => update({ theme: { ...preset.colors } })}
                className={`rounded-xl p-2 text-left transition ${active ? "ring-2 ring-neutral-950" : "bg-[#f4f4f7] hover:bg-neutral-200"}`}
              >
                <div className="mb-2 flex h-9 overflow-hidden rounded-lg">
                  {COLOR_KEYS.map((k) => (
                    <span key={k} className="flex-1" style={{ backgroundColor: preset.colors[k] }} />
                  ))}
                </div>
                <span className="text-xs font-medium">{preset.name}</span>
              </button>
            );
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {COLOR_KEYS.map((k) => {
            const value = state.theme[k] ?? DEFAULT_THEME_COLORS[k];
            return (
              <div key={k} className="flex items-center gap-3 rounded-xl bg-[#f4f4f7] p-2.5">
                <input
                  type="color"
                  aria-label={e.colors[k]}
                  className="h-9 w-9 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  value={value}
                  onChange={(ev) => update((s) => ({ theme: { ...s.theme, [k]: ev.target.value } }))}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{e.colors[k]}</div>
                  <div className="font-mono text-xs text-neutral-400">{value}</div>
                </div>
                {state.theme[k] ? (
                  <button
                    type="button"
                    className="btn-ghost px-2 text-xs"
                    onClick={() =>
                      update((s) => {
                        const theme = { ...s.theme };
                        delete theme[k];
                        return { theme };
                      })
                    }
                  >
                    {e.reset}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </Card>

      <Card title={e.order} help={e.orderHelp}>
        <ol className="space-y-2">
          {state.section_order.map((key, idx) => (
            <li key={key} className="flex items-center justify-between rounded-xl bg-[#f4f4f7] px-3 py-2">
              <span className="text-sm">{e.sections[key]}</span>
              <span className="flex gap-1">
                {([-1, 1] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    className="btn-ghost px-3"
                    disabled={idx + dir < 0 || idx + dir >= state.section_order.length}
                    aria-label={dir < 0 ? t.bookings.landings.moveUp : t.bookings.landings.moveDown}
                    onClick={() =>
                      update((s) => {
                        const next = [...s.section_order];
                        [next[idx], next[idx + dir]] = [next[idx + dir], next[idx]];
                        return { section_order: next };
                      })
                    }
                  >
                    {dir < 0 ? "↑" : "↓"}
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <Card title={e.pricing}>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="label">{e.basePrice}</span>
            <input className="input" type="number" min="0" step="0.01" inputMode="decimal" value={state.base_price} onChange={(ev) => update({ base_price: ev.target.value })} />
            <span className="mt-2 flex items-center gap-2 text-xs text-neutral-700">
              <input type="checkbox" checked={state.show_price} onChange={(ev) => update({ show_price: ev.target.checked })} /> {e.showPrice}
            </span>
          </label>
          <label className="block">
            <span className="label">{e.autoDiscount}</span>
            <select className="input" value={state.discount_code_id} onChange={(ev) => update({ discount_code_id: ev.target.value })}>
              <option value="">{e.none}</option>
              {discountCodes.map((d) => (
                <option key={d.id} value={d.id}>{d.code}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">{e.pixel}</span>
            <input className="input" inputMode="numeric" value={state.meta_pixel_id} onChange={(ev) => update({ meta_pixel_id: ev.target.value.replace(/\D/g, "") })} />
          </label>
        </div>
      </Card>

      <Card title={e.included} help={e.includedHelp}>
        {state.included_items.map((item, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              {(["en", "es"] as const).map((lang) => (
                <input
                  key={lang}
                  className="input"
                  placeholder={lang === "en" ? "English" : "Español"}
                  value={item[lang]}
                  onChange={(ev) =>
                    update((s) => ({ included_items: s.included_items.map((it, i) => (i === idx ? { ...it, [lang]: ev.target.value } : it)) }))
                  }
                />
              ))}
            </div>
            <button type="button" className="btn-ghost px-3 text-red-600" aria-label={e.remove} onClick={() => update((s) => ({ included_items: s.included_items.filter((_, i) => i !== idx) }))}>
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="btn-secondary" onClick={() => update((s) => ({ included_items: [...s.included_items, { en: "", es: "" }] }))}>
          + {e.addItem}
        </button>
      </Card>

      <Card title={e.people} help={e.peopleHelp}>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="label">{e.includedPeople}</span>
            <input className="input" type="number" min="1" step="1" value={state.included_people} onChange={(ev) => update({ included_people: ev.target.value })} />
          </label>
          <label className="block">
            <span className="label">{e.extraPersonPrice}</span>
            <input className="input" type="number" min="0" step="0.01" inputMode="decimal" value={state.extra_person_price} onChange={(ev) => update({ extra_person_price: ev.target.value })} />
          </label>
          <label className="block">
            <span className="label">{e.maxPeople}</span>
            <input className="input" type="number" min="1" step="1" value={state.max_people} onChange={(ev) => update({ max_people: ev.target.value })} />
          </label>
        </div>
      </Card>

      <Card title={e.locations}>
        {locations.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {locations.map((loc) => (
              <label key={loc.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={state.locationIds.includes(loc.id)} onChange={() => update((s) => ({ locationIds: toggle(s.locationIds, loc.id) }))} />
                {loc.name}
                {!loc.is_active ? <span className="text-xs text-neutral-400">({e.inactive})</span> : null}
              </label>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">{e.noLocations}</p>
        )}
      </Card>

      <Card title={e.extras} help={e.extrasHelp}>
        {products.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {products.map((p) => {
              const selected = state.productIds.includes(p.id);
              return (
                <label
                  key={p.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl p-2 text-sm transition ${selected ? "bg-neutral-950 text-white" : "bg-[#f4f4f7]"} ${p.is_active ? "" : "opacity-60"}`}
                >
                  <input type="checkbox" className="sr-only" checked={selected} onChange={() => update((s) => ({ productIds: toggle(s.productIds, p.id) }))} />
                  {p.images?.[0]?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.images[0].url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  ) : (
                    <span className="h-10 w-10 rounded-lg bg-black/10" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{(locale === "es" && p.name_es) || p.name}</span>
                    <span className="block text-xs opacity-70">
                      {money(p.price_cents, p.currency)}
                      {!p.is_active ? ` · ${e.inactive}` : ""}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">{e.noExtras}</p>
        )}
      </Card>

      {focal !== null && focalUrl ? (
        <FocalPointPicker
          imageUrl={focalUrl}
          value={focal === "hero" ? { x: state.hero_focal_x, y: state.hero_focal_y } : { x: focalItem?.focal_x ?? 50, y: focalItem?.focal_y ?? 50 }}
          onSave={(pt) =>
            focal === "hero"
              ? update({ hero_focal_x: pt.x, hero_focal_y: pt.y })
              : update((s) => ({ gallery: s.gallery.map((g, i) => (i === focal ? { ...g, focal_x: pt.x, focal_y: pt.y } : g)) }))
          }
          onClose={() => setFocal(null)}
        />
      ) : null}

      {/* Barra fija para guardar: siempre a mano en el teléfono. */}
      <div className="dash-floatbar dash-tabbar fixed z-40 rounded-[28px] border border-black/[.06] px-4 py-3 shadow-[0_10px_30px_-8px_rgba(17,17,20,.22),0_2px_6px_rgba(17,17,20,.08)]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={saving} onClick={save}>
            {saving ? e.saving : e.save}
          </button>
          {message ? (
            <span role="status" className={`text-sm ${message.ok ? "text-green-700" : "text-red-700"}`}>{message.text}</span>
          ) : dirty ? (
            <span className="text-sm text-neutral-500">{e.unsaved}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
