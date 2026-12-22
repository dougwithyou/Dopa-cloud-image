"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import type { AiCredits } from "@/lib/ai-credits";
import {
  MAX_HERO_IMAGES,
  MAX_STATS,
  MAX_FAQ,
  MAX_TESTIMONIALS,
  KIND_TEMPLATES,
  type BiText,
  type WebsiteContent,
  type WebsiteImage,
  type WebsiteKind,
  type WebsiteTemplate,
} from "@/lib/website/content";
import { DEFAULT_PALETTE, WEBSITE_PALETTES } from "@/lib/website/palettes";
import { MAX_WEBSITE_BRIEF_LENGTH, applyWebsiteCopy, type WebsiteCopy } from "@/lib/website/ai-shared";
import { AiCreditsNote } from "@/components/bookings/ai-credits-note";
import { CopyButton } from "@/components/copy-button";
import { UploadButton } from "@/components/bookings/editor/upload-button";
import { FocalPointPicker } from "@/components/bookings/editor/focal-point-picker";
import { saveWebsite, setWebsitePublished } from "@/app/dashboard/bookings/website/actions";
import { TemplateCard } from "@/components/bookings/template-picker";
import { templateFontClasses } from "@/lib/template-fonts";
import { WEBSITE_FONTS } from "@/lib/website/fonts";

export type PortfolioPhoto = { id: string; section: string; url: string };
type Lang = "es" | "en";
type ImageSlot = { kind: "hero"; index: number } | { kind: "about" };

function Card({ title, help, children, aside }: { title: string; help?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {help ? <p className="mt-1 max-w-xl text-sm text-neutral-500">{help}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Editor del sitio web: plantilla, paleta, IA, textos por sección, fotos, vista previa y publicar. */
export function WebsiteEditor({
  kind,
  initial,
  portfolio,
  credits,
  siteUrl,
}: {
  kind: WebsiteKind;
  initial: { template: WebsiteTemplate; palette: string; content: WebsiteContent; published: boolean };
  portfolio: PortfolioPhoto[];
  credits: AiCredits;
  siteUrl: string | null;
}) {
  const { t: all, locale } = useI18n();
  // El bio-site usa sus propios textos de estado y publicación.
  const t = kind === "bio" ? { ...all.bookings.website, ...all.bookings.website.bio } : all.bookings.website;
  const [template, setTemplate] = useState<WebsiteTemplate>(initial.template);
  const [palette, setPalette] = useState(initial.palette);
  const [content, setContent] = useState<WebsiteContent>(initial.content);
  const [published, setPublished] = useState(initial.published);
  const [dirty, setDirty] = useState(false);
  const [lang, setLang] = useState<Lang>(locale === "en" ? "en" : "es");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [picker, setPicker] = useState<ImageSlot | null>(null);
  const [focal, setFocal] = useState<ImageSlot | null>(null);
  const [pending, run] = useTransition();
  const photoUrls = new Map(portfolio.map((p) => [p.id, p.url]));

  const touch = () => {
    setDirty(true);
    setMessage(null);
  };
  const edit = (fn: (c: WebsiteContent) => WebsiteContent) => {
    setContent((c) => fn(c));
    touch();
  };
  const imageUrl = (img: WebsiteImage | null | undefined) => (img ? (img.p ? photoUrls.get(img.p) : img.u) ?? null : null);

  function chooseTemplate(next: WebsiteTemplate) {
    if (next === template) return;
    // Si la paleta era la de la plantilla anterior, pasa a la de la nueva.
    if (palette === DEFAULT_PALETTE[template]) setPalette(DEFAULT_PALETTE[next]);
    setTemplate(next);
    touch();
  }

  async function persist(): Promise<boolean> {
    // Las cifras y testimonios a medio escribir (sin cifra o sin nombre) no se guardan.
    const clean: WebsiteContent = {
      ...content,
      about: { ...content.about, stats: content.about.stats.filter((s) => s.value.trim()) },
      testimonials: { ...content.testimonials, items: content.testimonials.items.filter((x) => x.name.trim()) },
      faq: { ...content.faq, items: content.faq.items.filter((x) => (x.q.es || x.q.en).trim() && (x.a.es || x.a.en).trim()) },
    };
    const res = await saveWebsite({ kind, template, palette, content: clean });
    if (res?.error) {
      setMessage({ ok: false, text: res.error });
      return false;
    }
    setDirty(false);
    setPreviewVersion((v) => v + 1);
    setMessage({ ok: true, text: res?.message ?? t.saved });
    return true;
  }

  function save() {
    run(async () => {
      await persist();
    });
  }

  function togglePublished() {
    const next = !published;
    if (!next && !window.confirm(t.confirmUnpublish)) return;
    run(async () => {
      if (next && dirty && !(await persist())) return;
      const res = await setWebsitePublished(kind, next);
      if (res?.error) setMessage({ ok: false, text: res.error });
      else {
        setPublished(next);
        setMessage({ ok: true, text: res?.message ?? "" });
      }
    });
  }

  // ----- Fotos -----
  const getSlot = (slot: ImageSlot): WebsiteImage | null =>
    slot.kind === "about" ? content.about.image : content.hero.images[slot.index] ?? null;
  const setSlot = (slot: ImageSlot, img: WebsiteImage | null) =>
    edit((c) => {
      if (slot.kind === "about") return { ...c, about: { ...c.about, image: img } };
      const images = [...c.hero.images];
      if (img) images[slot.index] = img;
      else images.splice(slot.index, 1);
      return { ...c, hero: { ...c.hero, images: images.filter(Boolean) } };
    });

  const photoTile = (slot: ImageSlot, img: WebsiteImage | null, aspect: string) => {
    const url = imageUrl(img);
    return (
      <div className="w-28 space-y-1.5 sm:w-32">
        <div className={`relative ${aspect} overflow-hidden rounded-xl bg-neutral-100`}>
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- URL firmada o del bucket del estudio
            <img src={url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `${img?.x ?? 50}% ${img?.y ?? 50}%` }} />
          ) : (
            <span className="absolute inset-0 grid place-items-center p-2 text-center text-[11px] text-neutral-500">{t.photo.auto}</span>
          )}
        </div>
        {img ? (
          <div className="flex flex-wrap gap-x-2 text-xs">
            {url ? (
              <button type="button" className="font-medium text-neutral-700 underline" onClick={() => setFocal(slot)}>
                ⌖ {all.bookings.editor.setCenter}
              </button>
            ) : null}
            <button type="button" className="font-medium text-red-600 underline" onClick={() => setSlot(slot, null)}>
              {t.photo.remove}
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  const photoButtons = (slot: ImageSlot) => (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn-secondary" onClick={() => setPicker(slot)}>
        {t.photo.fromPortfolio}
      </button>
      <UploadButton
        folder={slot.kind === "about" ? "about" : "hero"}
        label={t.photo.upload}
        className="btn-ghost"
        onError={(text) => setMessage({ ok: false, text })}
        onUploaded={(u) => {
          setSlot(slot, { u, x: 50, y: 50 });
          setFocal(slot);
        }}
      />
    </div>
  );

  // ----- Campos de texto (en el idioma elegido) -----
  type BiPath = [keyof WebsiteContent, string];
  const getBi = ([section, key]: BiPath): BiText => (content[section] as unknown as Record<string, BiText>)[key];
  const setBi = ([section, key]: BiPath, value: string) =>
    edit((c) => ({ ...c, [section]: { ...c[section], [key]: { ...getBiFrom(c, section, key), [lang]: value } } }));
  const text = (path: BiPath, label: string, opts: { rows?: number; max: number; help?: string }) => {
    const id = `w-${path.join("-")}`;
    const value = getBi(path)[lang];
    const other = getBi(path)[lang === "es" ? "en" : "es"];
    return (
      <div>
        <label className="label" htmlFor={id}>
          {label} <span className="font-normal text-neutral-400">· {lang.toUpperCase()}</span>
        </label>
        {opts.rows ? (
          <textarea id={id} className="input" rows={opts.rows} maxLength={opts.max} value={value} placeholder={other} onChange={(e) => setBi(path, e.target.value)} />
        ) : (
          <input id={id} className="input" maxLength={opts.max} value={value} placeholder={other} onChange={(e) => setBi(path, e.target.value)} />
        )}
        {opts.help ? <p className="mt-1 text-xs text-neutral-500">{opts.help}</p> : null}
      </div>
    );
  };
  const showToggle = (section: "about" | "sessions" | "portfolio" | "testimonials" | "contact" | "faq") => (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input
        type="checkbox"
        className="h-5 w-5"
        checked={content[section].show}
        onChange={(e) => edit((c) => ({ ...c, [section]: { ...c[section], show: e.target.checked } }))}
      />
      {t.show}
    </label>
  );

  const hasCopy = Boolean(content.hero.title.es || content.hero.title.en || content.about.body.es || content.about.body.en);
  const focalImg = focal ? getSlot(focal) : null;
  const focalUrl = imageUrl(focalImg);

  return (
    <div className="space-y-6 pb-24">
      {/* Enlace y publicar */}
      <Card title={t.linkTitle}>
        {siteUrl ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${published ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-600"}`}>
                {published ? t.statusLive : t.statusDraft}
              </span>
            </div>
            <p className="rounded-xl bg-neutral-100 px-4 py-3 font-semibold break-all">{siteUrl.replace(/^https?:\/\//, "")}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={published ? "btn-secondary" : "btn-primary"} disabled={pending} onClick={togglePublished}>
                {published ? t.unpublish : t.publish}
              </button>
              {published ? (
                <>
                  <CopyButton text={siteUrl} label={t.copy} className="btn-secondary" />
                  <a href={siteUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                    {t.open} ↗
                  </a>
                </>
              ) : null}
            </div>
            <p className="text-sm text-neutral-500">{t.publishHint(siteUrl.replace(/^https?:\/\//, ""))}</p>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3">
            <p className="text-sm text-amber-800">{t.noLink}</p>
            <Link href="/dashboard/bookings/settings" className="btn-secondary">
              {t.chooseLink}
            </Link>
          </div>
        )}
      </Card>

      {/* Plantillas en vivo con fotos de muestra */}
      <Card title={t.templatesTitle} help={t.templatesHelp}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup">
          {KIND_TEMPLATES[kind].map((key) => (
            <TemplateCard
              key={key}
              template={key}
              name={t.templates[key].name}
              desc={t.templates[key].desc}
              active={key === template}
              onClick={() => chooseTemplate(key)}
              selectedLabel={t.selected}
            />
          ))}
        </div>
      </Card>

      {/* Paletas */}
      <Card title={t.palettesTitle} help={t.palettesHelp}>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {WEBSITE_PALETTES.map((p) => {
            const active = p.key === palette;
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPalette(p.key);
                  touch();
                }}
                className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-sm transition ${active ? "border-neutral-950 ring-2 ring-neutral-950" : "border-black/10 hover:border-black/30"}`}
              >
                <span className="flex h-9 w-12 shrink-0 overflow-hidden rounded-lg border border-black/10" style={{ background: p.bg }}>
                  <span className="h-full w-1/3" style={{ background: p.surface }} />
                  <span className="h-full w-1/3" style={{ background: p.accent }} />
                  <span className="h-full w-1/3" style={{ background: p.dark }} />
                </span>
                <span className="min-w-0 truncate font-medium">{p.name[locale === "en" ? "en" : "es"]}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Fuentes: una para títulos y otra para texto */}
      <Card title={t.fontsTitle} help={t.fontsHelp}>
        <div className={`space-y-5 ${templateFontClasses}`}>
          {(["heading", "body"] as const).map((slot) => (
            <FontPicker
              key={slot}
              label={slot === "heading" ? t.fontHeading : t.fontBody}
              sample={slot === "heading" ? t.fontSampleHeading : t.fontSampleBody}
              templateLabel={t.fontTemplate}
              value={content.fonts[slot]}
              onChange={(key) => edit((c) => ({ ...c, fonts: { ...c.fonts, [slot]: key } }))}
            />
          ))}
        </div>
      </Card>

      <Preview kind={kind} template={template} palette={palette} fonts={content.fonts} version={previewVersion} dirty={dirty} />

      {/* IA */}
      <WebsiteAiCard
        template={template}
        hasExistingCopy={hasCopy}
        credits={credits}
        onApply={(copy) => edit((c) => applyWebsiteCopy(c, copy))}
      />

      {/* Idioma de edición */}
      <div className="sticky top-2 z-30 flex items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white/90 px-4 py-2.5 backdrop-blur">
        <span className="text-sm font-medium text-neutral-600">{t.editingIn}</span>
        <div className="flex rounded-full bg-neutral-100 p-1 text-sm">
          {(["es", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
              className="rounded-full px-3.5 py-1 font-semibold text-neutral-500 aria-pressed:bg-white aria-pressed:text-neutral-950 aria-pressed:shadow-sm"
            >
              {l === "es" ? "Español" : "English"}
            </button>
          ))}
        </div>
      </div>

      <Card title={t.hero.title}>
        <div className="grid gap-4">
          {text(["hero", "eyebrow"], t.hero.eyebrow, { max: 60 })}
          {text(["hero", "title"], t.hero.heading, { max: 140, rows: 2, help: t.hero.headingHelp })}
          {text(["hero", "lead"], t.hero.lead, { max: 400, rows: 3 })}
        </div>
        <div className="space-y-2">
          <p className="label">{t.hero.photos}</p>
          <p className="text-xs text-neutral-500">{t.hero.photosHelp}</p>
          <div className="flex flex-wrap gap-3">
            {content.hero.images.map((img, i) => (
              <div key={`${img.p ?? img.u}-${i}`}>{photoTile({ kind: "hero", index: i }, img, "aspect-[4/5]")}</div>
            ))}
            {content.hero.images.length === 0 ? photoTile({ kind: "hero", index: 0 }, null, "aspect-[4/5]") : null}
          </div>
          {content.hero.images.length < MAX_HERO_IMAGES ? photoButtons({ kind: "hero", index: content.hero.images.length }) : null}
        </div>
      </Card>

      <Card title={t.about.title} aside={showToggle("about")}>
        <div className="grid gap-4">
          {text(["about", "heading"], t.about.heading, { max: 300, rows: 3 })}
          {text(["about", "body"], t.about.body, { max: 1200, rows: 5 })}
        </div>
        <div className="space-y-2">
          <p className="label">{t.about.photo}</p>
          {photoTile({ kind: "about" }, content.about.image, "aspect-[4/5]")}
          {photoButtons({ kind: "about" })}
        </div>
        <div className="space-y-2">
          <p className="label">{t.about.stats}</p>
          <p className="text-xs text-neutral-500">{t.about.statsHelp}</p>
          {content.about.stats.map((st, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <div className="w-24">
                <label className="label text-xs" htmlFor={`w-stat-v-${i}`}>{t.about.statValue}</label>
                <input
                  id={`w-stat-v-${i}`}
                  className="input"
                  maxLength={12}
                  value={st.value}
                  onChange={(e) =>
                    edit((c) => ({ ...c, about: { ...c.about, stats: c.about.stats.map((s, j) => (j === i ? { ...s, value: e.target.value } : s)) } }))
                  }
                />
              </div>
              <div className="min-w-0 flex-1">
                <label className="label text-xs" htmlFor={`w-stat-l-${i}`}>
                  {t.about.statLabel} <span className="font-normal text-neutral-400">· {lang.toUpperCase()}</span>
                </label>
                <input
                  id={`w-stat-l-${i}`}
                  className="input"
                  maxLength={30}
                  value={st.label[lang]}
                  placeholder={st.label[lang === "es" ? "en" : "es"]}
                  onChange={(e) =>
                    edit((c) => ({
                      ...c,
                      about: { ...c.about, stats: c.about.stats.map((s, j) => (j === i ? { ...s, label: { ...s.label, [lang]: e.target.value } } : s)) },
                    }))
                  }
                />
              </div>
              <button
                type="button"
                className="btn-ghost px-3 text-sm text-red-600"
                onClick={() => edit((c) => ({ ...c, about: { ...c.about, stats: c.about.stats.filter((_, j) => j !== i) } }))}
              >
                {t.remove}
              </button>
            </div>
          ))}
          {content.about.stats.length < MAX_STATS ? (
            <button
              type="button"
              className="btn-ghost text-sm"
              onClick={() => edit((c) => ({ ...c, about: { ...c.about, stats: [...c.about.stats, { value: "", label: { es: "", en: "" } }] } }))}
            >
              {t.about.addStat}
            </button>
          ) : null}
        </div>
      </Card>

      <Card title={t.sessions.title} help={t.sessions.help} aside={showToggle("sessions")}>
        <div className="grid gap-4">
          {text(["sessions", "heading"], t.sessions.heading, { max: 80 })}
          {text(["sessions", "lead"], t.sessions.lead, { max: 300, rows: 2 })}
        </div>
      </Card>

      <Card title={t.portfolio.title} help={t.portfolio.help} aside={showToggle("portfolio")}>
        <div className="grid gap-4">
          {text(["portfolio", "heading"], t.portfolio.heading, { max: 80 })}
          {text(["portfolio", "lead"], t.portfolio.lead, { max: 300, rows: 2 })}
        </div>
      </Card>

      <Card title={t.testimonials.title} help={t.testimonials.help} aside={showToggle("testimonials")}>
        {text(["testimonials", "heading"], t.testimonials.heading, { max: 80 })}
        {content.testimonials.items.map((item, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-black/5 p-3">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <label className="label text-xs" htmlFor={`w-tn-${i}`}>{t.testimonials.name}</label>
                <input
                  id={`w-tn-${i}`}
                  className="input"
                  maxLength={60}
                  value={item.name}
                  onChange={(e) =>
                    edit((c) => ({
                      ...c,
                      testimonials: { ...c.testimonials, items: c.testimonials.items.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) },
                    }))
                  }
                />
              </div>
              <button
                type="button"
                className="btn-ghost px-3 text-sm text-red-600"
                onClick={() => edit((c) => ({ ...c, testimonials: { ...c.testimonials, items: c.testimonials.items.filter((_, j) => j !== i) } }))}
              >
                {t.remove}
              </button>
            </div>
            <div>
              <label className="label text-xs" htmlFor={`w-tq-${i}`}>
                {t.testimonials.quote} <span className="font-normal text-neutral-400">· {lang.toUpperCase()}</span>
              </label>
              <textarea
                id={`w-tq-${i}`}
                className="input"
                rows={3}
                maxLength={400}
                value={item.quote[lang]}
                placeholder={item.quote[lang === "es" ? "en" : "es"]}
                onChange={(e) =>
                  edit((c) => ({
                    ...c,
                    testimonials: {
                      ...c.testimonials,
                      items: c.testimonials.items.map((x, j) => (j === i ? { ...x, quote: { ...x.quote, [lang]: e.target.value } } : x)),
                    },
                  }))
                }
              />
            </div>
          </div>
        ))}
        {content.testimonials.items.length < MAX_TESTIMONIALS ? (
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() =>
              edit((c) => ({ ...c, testimonials: { ...c.testimonials, items: [...c.testimonials.items, { name: "", quote: { es: "", en: "" } }] } }))
            }
          >
            {t.testimonials.add}
          </button>
        ) : null}
      </Card>

      <Card title={t.contact.title} help={t.contact.help} aside={showToggle("contact")}>
        <div className="grid gap-4">
          {text(["contact", "heading"], t.contact.heading, { max: 120 })}
          {text(["contact", "body"], t.contact.body, { max: 400, rows: 2 })}
        </div>
      </Card>

      <Card title={t.faq.title} help={t.faq.help} aside={showToggle("faq")}>
        {text(["faq", "heading"], t.faq.heading, { max: 80 })}
        {content.faq.items.map((item, i) => {
          const setItem = (key: "q" | "a", value: string) =>
            edit((c) => ({ ...c, faq: { ...c.faq, items: c.faq.items.map((x, j) => (j === i ? { ...x, [key]: { ...x[key], [lang]: value } } : x)) } }));
          const other = lang === "es" ? "en" : "es";
          return (
            <div key={i} className="space-y-2 rounded-2xl border border-black/5 p-3">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label className="label text-xs" htmlFor={`w-fq-${i}`}>
                    {t.faq.q} <span className="font-normal text-neutral-400">· {lang.toUpperCase()}</span>
                  </label>
                  <input id={`w-fq-${i}`} className="input" maxLength={160} value={item.q[lang]} placeholder={item.q[other]} onChange={(e) => setItem("q", e.target.value)} />
                </div>
                <button
                  type="button"
                  className="btn-ghost px-3 text-sm text-red-600"
                  onClick={() => edit((c) => ({ ...c, faq: { ...c.faq, items: c.faq.items.filter((_, j) => j !== i) } }))}
                >
                  {t.remove}
                </button>
              </div>
              <div>
                <label className="label text-xs" htmlFor={`w-fa-${i}`}>
                  {t.faq.a} <span className="font-normal text-neutral-400">· {lang.toUpperCase()}</span>
                </label>
                <textarea id={`w-fa-${i}`} className="input" rows={3} maxLength={600} value={item.a[lang]} placeholder={item.a[other]} onChange={(e) => setItem("a", e.target.value)} />
              </div>
            </div>
          );
        })}
        {content.faq.items.length < MAX_FAQ ? (
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => edit((c) => ({ ...c, faq: { ...c.faq, items: [...c.faq.items, { q: { es: "", en: "" }, a: { es: "", en: "" } }] } }))}
          >
            {t.faq.add}
          </button>
        ) : null}
      </Card>

      {picker ? (
        <PortfolioPicker
          photos={portfolio}
          onClose={() => setPicker(null)}
          onPick={(id) => {
            setSlot(picker, { p: id, x: 50, y: 50 });
            setPicker(null);
          }}
        />
      ) : null}

      {focal && focalImg && focalUrl ? (
        <FocalPointPicker
          imageUrl={focalUrl}
          value={{ x: focalImg.x, y: focalImg.y }}
          onSave={(pt) => setSlot(focal, { ...focalImg, x: pt.x, y: pt.y })}
          onClose={() => setFocal(null)}
        />
      ) : null}

      {/* Barra fija para guardar */}
      <div className="dash-floatbar dash-tabbar fixed z-40 rounded-[28px] border border-black/[.06] px-4 py-3 shadow-[0_10px_30px_-8px_rgba(17,17,20,.22),0_2px_6px_rgba(17,17,20,.08)]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-end gap-3">
          {message ? (
            <p role="status" className={`mr-auto text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>
              {message.text}
            </p>
          ) : null}
          <button type="button" className="btn-primary" disabled={pending} onClick={save}>
            {pending ? t.saving : t.save}
          </button>
        </div>
      </div>
    </div>
  );
}

function getBiFrom(c: WebsiteContent, section: keyof WebsiteContent, key: string): BiText {
  return (c[section] as unknown as Record<string, BiText>)[key];
}

/** Vista previa real (la misma página que verán los clientes), a escala. */
/** Lista de fuentes con una muestra de cada una; "" = la de la plantilla. */
function FontPicker({ label, sample, templateLabel, value, onChange }: { label: string; sample: string; templateLabel: string; value: string; onChange: (key: string) => void }) {
  const options = [{ key: "", name: templateLabel, css: "inherit" }, ...WEBSITE_FONTS];
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={label}>
        {options.map((f) => {
          const active = f.key === value;
          return (
            <button
              key={f.key || "template"}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(f.key)}
              className={`rounded-xl border px-3 py-2.5 text-left transition ${active ? "border-neutral-950 ring-2 ring-neutral-950" : "border-black/10 hover:border-black/30"}`}
            >
              <span className="block truncate text-[19px] leading-tight" style={{ fontFamily: f.css }}>
                {f.key ? sample : "Aa"}
              </span>
              <span className="mt-1 block truncate text-xs text-neutral-500">{f.name}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Preview({
  kind,
  template,
  palette,
  fonts,
  version,
  dirty,
}: {
  kind: WebsiteKind;
  template: WebsiteTemplate;
  palette: string;
  fonts: { heading: string; body: string };
  version: number;
  dirty: boolean;
}) {
  const t = useI18n().t.bookings.website;
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const src = `/preview/website?kind=${kind}&template=${template}&palette=${palette}&hf=${fonts.heading}&bf=${fonts.body}&v=${version}`;
  const frameW = device === "desktop" ? 1280 : 390;
  const frameH = device === "desktop" ? 800 : 780;
  const scale = width ? Math.min(1, width / frameW) : 0.5;

  return (
    <section className="card space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{t.previewTitle}</h2>
        <div className="flex items-center gap-2">
          <div className="flex rounded-full bg-neutral-100 p-1 text-sm">
            {(["desktop", "phone"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className="rounded-full px-3 py-1 font-semibold text-neutral-500 aria-pressed:bg-white aria-pressed:text-neutral-950 aria-pressed:shadow-sm"
              >
                {d === "desktop" ? t.previewDesktop : t.previewPhone}
              </button>
            ))}
          </div>
          <a href={src} target="_blank" rel="noopener noreferrer" className="btn-ghost text-sm">
            {t.previewOpen}
          </a>
        </div>
      </div>
      {dirty ? <p className="text-xs text-neutral-500">{t.previewUnsaved}</p> : null}
      <div ref={box} className="overflow-hidden rounded-2xl border border-black/10 bg-neutral-100">
        <div className="mx-auto" style={{ width: frameW * scale, height: frameH * scale }}>
          <iframe
            key={src}
            src={src}
            title={t.previewTitle}
            loading="lazy"
            style={{ width: frameW, height: frameH, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, display: "block" }}
          />
        </div>
      </div>
    </section>
  );
}

/** Elegir una foto del portafolio (agrupadas por carpeta). */
function PortfolioPicker({ photos, onPick, onClose }: { photos: PortfolioPhoto[]; onPick: (id: string) => void; onClose: () => void }) {
  const t = useI18n().t.bookings.website.photo;
  const groups = new Map<string, PortfolioPhoto[]>();
  for (const p of photos) groups.set(p.section, [...(groups.get(p.section) ?? []), p]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={t.pickerTitle}>
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-black/5 px-5 py-4">
          <h2 className="font-semibold">{t.pickerTitle}</h2>
          <button type="button" className="btn-ghost px-3 text-sm" onClick={onClose}>
            {t.close}
          </button>
        </div>
        <div className="space-y-5 overflow-y-auto p-5">
          {photos.length === 0 ? <p className="text-sm text-neutral-500">{t.pickerEmpty}</p> : null}
          {[...groups].map(([section, list]) => (
            <div key={section} className="space-y-2">
              <p className="text-sm font-semibold">{section}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {list.map((p) => (
                  <button key={p.id} type="button" onClick={() => onPick(p.id)} className="aspect-[4/5] overflow-hidden rounded-xl bg-neutral-100 outline-offset-2 hover:opacity-90 focus-visible:outline-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada */}
                    <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** "Rellenar con IA" de todo el sitio (1 crédito). */
function WebsiteAiCard({
  template,
  hasExistingCopy,
  onApply,
  credits: initialCredits,
}: {
  template: WebsiteTemplate;
  hasExistingCopy: boolean;
  onApply: (copy: WebsiteCopy) => void;
  credits: AiCredits;
}) {
  const b = useI18n().t.bookings;
  const a = b.editor.ai;
  const w = b.website.ai;
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [credits, setCredits] = useState(initialCredits);
  const empty = credits.remaining <= 0;

  async function generate() {
    if (!brief.trim()) return;
    if (hasExistingCopy && !window.confirm(w.confirmReplace)) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/bookings/website/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief, template }),
      });
      const data = (await res.json().catch(() => ({}))) as { copy?: WebsiteCopy; error?: string; credits?: AiCredits };
      if (data.credits) setCredits(data.credits);
      if (!res.ok || !data.copy) {
        if (data.error === "no_credits") return;
        setResult({ ok: false, text: data.error === "ai_not_configured" ? a.notConfigured : data.error === "rate_limited" ? a.rateLimited : a.failed });
        return;
      }
      onApply(data.copy);
      setResult({ ok: true, text: w.done });
    } catch {
      setResult({ ok: false, text: a.network });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-[26px] bg-dash-blue-soft p-5">
      <h2 className="font-semibold">✦ {w.title}</h2>
      <div>
        <label className="label" htmlFor="website-ai-brief">{w.brief}</label>
        <textarea
          id="website-ai-brief"
          className="input !bg-white"
          rows={4}
          maxLength={MAX_WEBSITE_BRIEF_LENGTH}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder={w.placeholder}
        />
        <p className="mt-1 text-xs text-neutral-600">{w.help}</p>
      </div>
      {result ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {result.text}
        </p>
      ) : null}
      <button type="button" className="btn-primary" disabled={busy || !brief.trim() || empty} onClick={generate}>
        {busy ? a.generating : a.generate}
      </button>
      <AiCreditsNote credits={credits} />
    </div>
  );
}
