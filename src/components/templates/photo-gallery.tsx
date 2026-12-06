"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DownloadDialog } from "@/components/download-dialog";
import { downloadHref as defaultDownloadHref, previewSrc, thumbSrc, type FeedMedia } from "@/components/feed-post";
import { pad, slugify, type ZipEntry } from "@/lib/zip-download";
import { useSaveToPhotosPlatform } from "@/components/save-to-photos";
import { hrefWithQuality, pickFile, zipFileName, type DownloadQuality } from "@/lib/download-choice";
import { BuyPrintDialog, CartButton } from "@/components/store/buy-print-dialog";
import { StoreSheet } from "@/components/store/store-sheet";
import { LanguageSwitch } from "@/components/language-switch";
import { useI18n } from "@/i18n/client";
import { isPrintable, type StoreConfig } from "@/lib/store-types";
import {
  FONTS,
  GAP_PX,
  GOOGLE_FONTS_HREF,
  PALETTES,
  columnsFor,
  type GalleryDesign,
} from "@/lib/gallery-design";
import { isDarkColor, pickLogo } from "@/components/studio-brand";
import { recordDownload, toggleFavorite } from "@/lib/gallery-activity/actions";
import type { GalleryTarget } from "@/lib/gallery-activity/types";

export interface GalleryScene {
  id: string;
  title: string;
  media: FeedMedia[];
}

/**
 * Columnas del mosaico según el tamaño elegido y el ancho del CONTENEDOR (no
 * de la ventana), para que la vista previa del editor sea fiel.
 */
function useColumnCount(size: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1280);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width + 64));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, count: columnsFor(size, width) };
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HeartIcon({ filled, className = "h-4 w-4" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden>
      <path
        d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Visor a pantalla completa: flechas, teclado, deslizar con el dedo y descarga. */
function Lightbox({
  items,
  index,
  onClose,
  onNavigate,
  onDownload,
  paused,
  store,
  isFavorite,
  onToggleFavorite,
}: {
  items: FeedMedia[];
  index: number;
  onClose: () => void;
  onNavigate: (i: number) => void;
  /** Abre "Descargar" (para impresión o redes) con esta foto. */
  onDownload: (m: FeedMedia) => void;
  /** Hay un diálogo encima: el visor no responde al teclado. */
  paused: boolean;
  store?: StoreConfig | null;
  /** Favoritos (solo clientes y visitantes del enlace, no la vista previa). */
  isFavorite?: (id: string) => boolean;
  onToggleFavorite?: (m: FeedMedia) => void;
}) {
  const g = useI18n().t.gallery;
  const item = items[index];
  const fav = isFavorite?.(item.id) ?? false;
  const [buying, setBuying] = useState(false);
  const canBuy = Boolean(store?.products.some((p) => p.completion === "api")) && isPrintable(item);
  const touchX = useRef<number | null>(null);
  const prev = () => index > 0 && onNavigate(index - 1);
  const next = () => index < items.length - 1 && onNavigate(index + 1);

  // Precarga las vistas previas vecinas para que al pasar de foto ya estén listas.
  useEffect(() => {
    for (const neighbor of [items[index + 1], items[index - 1]]) {
      if (neighbor?.kind === "photo") new Image().src = previewSrc(neighbor);
    }
  }, [items, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (buying || paused) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  });

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-neutral-950 text-white"
      role="dialog"
      aria-modal
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (dx > 50) prev();
        if (dx < -50) next();
        touchX.current = null;
      }}
    >
      <header className="flex h-14 shrink-0 items-center justify-between px-4 text-sm">
        <span className="tabular-nums text-white/70">
          {index + 1} / {items.length}
        </span>
        <div className="flex items-center gap-2">
          {onToggleFavorite ? (
            <button
              type="button"
              onClick={() => onToggleFavorite(item)}
              aria-pressed={fav}
              aria-label={fav ? g.unfavorite : g.favorite}
              className={`flex h-8 w-8 items-center justify-center rounded-full border border-white/30 hover:bg-white/10 ${fav ? "text-rose-400" : "text-white"}`}
            >
              <HeartIcon filled={fav} />
            </button>
          ) : null}
          {canBuy ? (
            <button
              type="button"
              onClick={() => setBuying(true)}
              className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-neutral-900"
            >
              {g.buyPrint}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onDownload(item)}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs ${
              canBuy ? "border border-white/30 hover:bg-white/10" : "bg-white font-semibold text-neutral-900"
            }`}
          >
            <DownloadIcon /> <span className={canBuy ? "hidden sm:inline" : ""}>{g.download}</span>
          </button>
          <button type="button" onClick={onClose} aria-label={g.close} className="px-2 text-3xl leading-none text-white/80 hover:text-white">
            ×
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6 sm:px-16">
        {item.kind === "photo" ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
          <img key={item.id} src={previewSrc(item)} alt={item.file_name} className="max-h-full max-w-full object-contain" />
        ) : (
          <video key={item.id} src={item.url} controls autoPlay playsInline className="max-h-full max-w-full" />
        )}
        {index > 0 ? (
          <button
            type="button"
            onClick={prev}
            aria-label={g.previous}
            className="absolute left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-3xl text-white/70 hover:bg-white/10 hover:text-white sm:flex"
          >
            ‹
          </button>
        ) : null}
        {index < items.length - 1 ? (
          <button
            type="button"
            onClick={next}
            aria-label={g.next}
            className="absolute right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-3xl text-white/70 hover:bg-white/10 hover:text-white sm:flex"
          >
            ›
          </button>
        ) : null}
      </div>
      {buying && store ? <BuyPrintDialog media={item} store={store} onClose={() => setBuying(false)} /> : null}
    </div>
  );
}

/** Tipografía del título según el estilo. */
function titleStyle(design: GalleryDesign): CSSProperties {
  const family = FONTS[design.font].family;
  if (design.style === "editorial") return { fontFamily: family, textTransform: "uppercase", letterSpacing: "0.18em", fontWeight: 400 };
  if (design.style === "airy") return { fontFamily: family, letterSpacing: "0.04em", fontWeight: 300 };
  return { fontFamily: family, fontWeight: 500 };
}

function CoverMedia({ item, className }: { item: FeedMedia | undefined; className: string }) {
  if (!item) return <div className={`bg-neutral-300 ${className}`} />;
  return item.kind === "photo" ? (
    // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
    <img src={previewSrc(item)} alt="" className={`object-cover ${className}`} />
  ) : (
    <video src={`${item.url}#t=0.1`} muted playsInline preload="metadata" className={`object-cover ${className}`} />
  );
}

/** Portada según el diseño: pantalla completa, dividida o con marco. */
function Cover({
  design,
  title,
  subtitle,
  cover,
}: {
  design: GalleryDesign;
  title: string;
  subtitle: string;
  cover: FeedMedia | undefined;
}) {
  const g = useI18n().t.gallery;
  const palette = PALETTES[design.palette];
  const ts = titleStyle(design);
  const cta = (light: boolean) => (
    <a
      href="#galeria"
      className="mt-8 inline-block border px-6 py-2.5 text-xs uppercase tracking-[0.3em] transition hover:opacity-70"
      style={{ borderColor: light ? "rgba(255,255,255,.8)" : palette.text, color: light ? "#fff" : palette.text }}
    >
      {g.viewGallery}
    </a>
  );

  if (design.cover === "split") {
    return (
      <section className="grid min-h-[80vh] md:grid-cols-2" style={{ background: palette.surface }}>
        <div className="order-2 flex flex-col justify-center px-8 py-14 md:order-1 md:px-16">
          <h1 className="text-4xl leading-tight sm:text-6xl" style={ts}>
            {title}
          </h1>
          <p className="mt-5 text-xs uppercase tracking-[0.3em]" style={{ color: palette.muted }}>
            {subtitle}
          </p>
          <div>{cta(false)}</div>
        </div>
        <CoverMedia item={cover} className="order-1 h-[55vh] w-full md:order-2 md:h-full" />
      </section>
    );
  }

  if (design.cover === "frame") {
    return (
      <section className="px-4 pb-10 pt-14 text-center sm:px-10 sm:pt-20" style={{ background: palette.bg }}>
        <h1 className="text-4xl sm:text-6xl" style={ts}>
          {title}
        </h1>
        <p className="mt-4 text-xs uppercase tracking-[0.3em]" style={{ color: palette.muted }}>
          {subtitle}
        </p>
        <div className="mx-auto mt-10 max-w-5xl p-2 sm:p-3" style={{ background: palette.surface, boxShadow: `0 0 0 1px ${palette.accent}` }}>
          <CoverMedia item={cover} className="aspect-[3/2] w-full" />
        </div>
        {cta(false)}
      </section>
    );
  }

  return (
    <section className="relative flex h-[70vh] min-h-[420px] items-center justify-center overflow-hidden bg-neutral-900 sm:h-[88vh]">
      <CoverMedia item={cover} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/30 to-black/60" />
      <div className="relative px-6 text-center text-white">
        <h1 className="text-4xl sm:text-6xl" style={ts}>
          {title}
        </h1>
        <p className="mt-4 text-xs uppercase tracking-[0.3em] text-white/80 sm:text-sm">{subtitle}</p>
        {cta(true)}
      </div>
    </section>
  );
}

/** Mosaico ordenado de izquierda a derecha. */
function Masonry({
  items,
  offset,
  design,
  onOpen,
  onDownload,
  isFavorite,
  onToggleFavorite,
}: {
  items: FeedMedia[];
  offset: number;
  design: GalleryDesign;
  onOpen: (index: number) => void;
  onDownload: (m: FeedMedia) => void;
  isFavorite?: (id: string) => boolean;
  onToggleFavorite?: (m: FeedMedia) => void;
}) {
  const g = useI18n().t.gallery;
  const { ref, count: columnCount } = useColumnCount(design.size);
  // En el teléfono se guarda desde el visor ("Guardar en Fotos"); el ícono de
  // descarga directa enviaría el archivo a la app Archivos.
  const mobile = useSaveToPhotosPlatform() !== null;
  const gap = GAP_PX[design.spacing] ?? 10;
  const columns = Array.from({ length: columnCount }, (_, c) =>
    items.map((m, i) => ({ m, i })).filter(({ i }) => i % columnCount === c),
  );
  return (
    <div ref={ref} className="flex" style={{ gap }}>
      {columns.map((column, c) => (
        <div key={c} className="flex min-w-0 flex-1 flex-col" style={{ gap }}>
          {column.map(({ m, i }) => (
            <div key={m.id} className="group relative">
              <button type="button" onClick={() => onOpen(offset + i)} className="block w-full" aria-label={g.view(m.file_name)}>
                {m.kind === "photo" ? (
                  // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
                  <img src={thumbSrc(m)} alt={m.file_name} loading={offset + i < 8 ? "eager" : "lazy"} decoding="async" className="block h-auto w-full bg-black/5" />
                ) : (
                  <span className="relative block">
                    <video src={`${m.url}#t=0.1`} muted playsInline preload="metadata" className="block h-auto w-full bg-neutral-900" />
                    <span className="absolute inset-0 flex items-center justify-center text-4xl text-white drop-shadow">▶</span>
                  </span>
                )}
              </button>
              {onToggleFavorite ? (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(m)}
                  aria-pressed={isFavorite?.(m.id) ?? false}
                  aria-label={isFavorite?.(m.id) ? g.unfavorite : g.favorite}
                  className={`absolute bottom-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow transition ${
                    isFavorite?.(m.id) ? "text-rose-500 opacity-100" : "text-neutral-900 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  }`}
                >
                  <HeartIcon filled={isFavorite?.(m.id) ?? false} />
                </button>
              ) : null}
              {mobile ? null : (
              <button
                type="button"
                onClick={() => onDownload(m)}
                aria-label={g.downloadName(m.file_name)}
                className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-neutral-900 opacity-100 shadow transition sm:opacity-0 sm:group-hover:opacity-100"
              >
                <DownloadIcon />
              </button>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Plantilla "Galería de fotos" (estilo Pixieset), personalizable desde el
 * editor de diseño: estilo, paleta, tipografía, portada, tamaño y espaciado.
 * Si hay escenas, se muestran como secciones con título y pestañas.
 */
export function PhotoGalleryTemplate({
  title,
  authorName,
  authorLogo = null,
  authorLogoDark = null,
  date,
  items,
  scenes = [],
  design,
  downloadBase,
  store,
  activity = null,
  initialFavorites = [],
}: {
  title: string;
  authorName: string;
  /** Logo del fotógrafo (perfil de marca): va en el pie en lugar del nombre. */
  authorLogo?: string | null;
  /** Logo para fondos oscuros (paleta "Noche"); si falta, el principal. */
  authorLogoDark?: string | null;
  date: string;
  /** Todo el material del proyecto. */
  items: FeedMedia[];
  /** Escenas (publicaciones del proyecto) con sus fotos. */
  scenes?: GalleryScene[];
  design: GalleryDesign;
  /**
   * Ruta base de descarga para visitantes sin cuenta (enlace público), p. ej.
   * "/api/share/TOKEN/download/". Por defecto, la descarga con sesión.
   */
  downloadBase?: string;
  /** Tienda de impresiones de la galería (si el fotógrafo la activó). */
  store?: StoreConfig | null;
  /**
   * Quién ve la galería (cliente del portal o visitante del enlace): activa
   * los favoritos y registra las descargas. Sin esto (vista previa), nada.
   */
  activity?: GalleryTarget | null;
  /** Fotos que la persona ya marcó como favoritas. */
  initialFavorites?: string[];
}) {
  const g = useI18n().t.gallery;
  const palette = PALETTES[design.palette];
  const footerLogo = pickLogo({ logoUrl: authorLogo, logoDarkUrl: authorLogoDark }, isDarkColor(palette.bg) ? "dark" : "light");
  /** Visor abierto: la lista se fija al abrirlo (quitar una favorita no la mueve). */
  const [lightbox, setLightbox] = useState<{ items: FeedMedia[]; index: number } | null>(null);
  const [shopping, setShopping] = useState(false);
  /** Archivos del diálogo "Descargar" abierto (toda la galería, las favoritas o una foto). */
  const [downloading, setDownloading] = useState<{ media: FeedMedia[]; scope: "all" | "favorites" | "one" } | null>(null);
  const [favs, setFavs] = useState<Set<string>>(() => new Set(initialFavorites));
  const [showFavs, setShowFavs] = useState(false);
  const [favError, setFavError] = useState(false);
  const isFavorite = (id: string) => favs.has(id);

  function setFav(id: string, on: boolean) {
    setFavs((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleFav(m: FeedMedia) {
    if (!activity) return;
    const on = !favs.has(m.id);
    setFav(m.id, on);
    setFavError(false);
    toggleFavorite(activity, m.id, on)
      .then((res) => {
        if (!res.ok) {
          setFav(m.id, res.on);
          setFavError(true);
        }
      })
      .catch(() => {
        setFav(m.id, !on);
        setFavError(true);
      });
  }
  const onToggleFavorite = activity ? toggleFav : undefined;
  const hrefFor = (id: string) => (downloadBase ? `${downloadBase}${id}` : defaultDownloadHref(id));

  // Secciones: escenas con fotos y, al final, las fotos sin escena.
  const withMedia = scenes.filter((s) => s.media.length > 0);
  const inScenes = new Set(withMedia.flatMap((s) => s.media.map((m) => m.id)));
  const rest = items.filter((m) => !inScenes.has(m.id));
  const sections: GalleryScene[] =
    withMedia.length > 0
      ? [...withMedia, ...(rest.length > 0 ? [{ id: "mas-fotos", title: g.morePhotos, media: rest }] : [])]
      : [{ id: "todas", title: "", media: items }];
  const ordered = sections.flatMap((s) => s.media);

  const favList = ordered.filter((m) => favs.has(m.id));

  const cover = ordered.find((m) => m.id === design.coverAssetId) ?? ordered.find((m) => m.kind === "photo") ?? ordered[0];
  const zipPrefix = slugify(title);
  const multi = withMedia.length > 0;
  // ZIP con carpetas por escena; para redes, las versiones de 2000 px.
  const galleryEntries = (quality: DownloadQuality): ZipEntry[] =>
    sections.flatMap((s, si) =>
      s.media.map((m, i) => {
        const f = pickFile(m, quality);
        return {
          name: `${multi ? `${pad(si + 1)}-${slugify(s.title)}/` : ""}${pad(i + 1, 3)}-${f.fileName}`,
          url: f.url,
          size: f.size,
          approxSize: f.approxSize,
          downloadHref: hrefWithQuality(hrefFor(m.id), quality),
        };
      }),
    );
  // Favoritas: un ZIP sin carpetas, en el orden de la galería.
  const flatEntries = (list: FeedMedia[], quality: DownloadQuality): ZipEntry[] =>
    list.map((m, i) => {
      const f = pickFile(m, quality);
      return {
        name: `${pad(i + 1, 3)}-${f.fileName}`,
        url: f.url,
        size: f.size,
        approxSize: f.approxSize,
        downloadHref: hrefWithQuality(hrefFor(m.id), quality),
      };
    });
  const ts = titleStyle(design);
  let offset = 0;
  const openSection = (list: FeedMedia[]) => (index: number) => setLightbox({ items: list, index });

  return (
    <div style={{ background: palette.bg, color: palette.text, fontFamily: FONTS.sans.family }}>
      <link rel="stylesheet" href={GOOGLE_FONTS_HREF} precedence="default" />
      <Cover design={design} title={title} subtitle={`${authorName} · ${date}`} cover={cover} />

      {/* Barra con escenas y descarga */}
      <div id="galeria" className="sticky top-0 z-20 border-b backdrop-blur" style={{ background: `${palette.bg}f2`, borderColor: palette.accent }}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-8">
          <div className={`min-w-0 ${store ? "basis-full sm:basis-auto" : ""}`}>
            <p className="truncate text-lg" style={ts}>
              {title}
            </p>
            <p className="text-xs" style={{ color: palette.muted }}>
              {g.fileCount(ordered.length)} · {authorName}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-2">
          {store ? (
            <button
              type="button"
              onClick={() => setShopping(true)}
              className="btn shrink-0 rounded-none border border-current px-3 py-2 text-[11px] uppercase tracking-widest"
            >
              {g.store}
            </button>
          ) : null}
          {store ? (
            <CartButton
              store={store}
              className="btn shrink-0 rounded-none border border-current px-3 py-2 text-[11px] uppercase tracking-widest"
            />
          ) : null}
          {activity ? (
            <button
              type="button"
              onClick={() => {
                setShowFavs((v) => !v);
                document.getElementById("galeria")?.scrollIntoView();
              }}
              aria-pressed={showFavs}
              className="btn inline-flex shrink-0 items-center gap-1.5 rounded-none border border-current px-3 py-2 text-[11px] uppercase tracking-widest"
            >
              <HeartIcon filled={showFavs || favs.size > 0} className="h-3.5 w-3.5" /> {g.favorites(favList.length)}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setDownloading({ media: ordered, scope: "all" })}
            disabled={ordered.length === 0}
            className="btn shrink-0 whitespace-nowrap rounded-none px-3 py-2 text-[11px] uppercase tracking-widest sm:px-4 sm:text-xs"
            style={{ background: palette.text, color: palette.bg }}
          >
            {g.downloadOpen}
          </button>
          </div>
        </div>
        {multi && !showFavs ? (
          <nav className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 pb-2 text-sm sm:px-8" aria-label={g.scenes}>
            {sections.map((s) => (
              <a key={s.id} href={`#escena-${s.id}`} className="shrink-0 whitespace-nowrap py-1 hover:underline" style={{ fontFamily: FONTS[design.font].family }}>
                {s.title}
              </a>
            ))}
          </nav>
        ) : null}
      </div>

      {favError ? (
        <p role="status" className="mx-auto mt-4 max-w-7xl px-4 text-center text-sm text-red-600 sm:px-8">
          {g.favoriteFailed}
        </p>
      ) : null}

      <section className="mx-auto max-w-7xl px-2 py-6 sm:px-8 sm:py-10">
        {showFavs ? (
          <div>
            <div className="mb-6 flex flex-col items-center gap-3 text-center sm:mb-10">
              <h2 className="text-xl sm:text-2xl" style={ts}>
                {g.favoritesTitle}
              </h2>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setShowFavs(false)} className="px-3 py-2 text-xs underline-offset-4 hover:underline" style={{ color: palette.muted }}>
                  {g.favoritesBack}
                </button>
                {favList.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setDownloading({ media: favList, scope: "favorites" })}
                    className="btn rounded-none px-4 py-2 text-[11px] uppercase tracking-widest"
                    style={{ background: palette.text, color: palette.bg }}
                  >
                    {g.favoritesDownload}
                  </button>
                ) : null}
              </div>
            </div>
            {favList.length === 0 ? (
              <p className="mx-auto max-w-sm py-10 text-center text-sm" style={{ color: palette.muted }}>
                {g.favoritesEmpty}
              </p>
            ) : (
              <Masonry
                items={favList}
                offset={0}
                design={design}
                onOpen={openSection(favList)}
                onDownload={(m) => setDownloading({ media: [m], scope: "one" })}
                isFavorite={isFavorite}
                onToggleFavorite={onToggleFavorite}
              />
            )}
          </div>
        ) : ordered.length === 0 ? (
          <p className="py-16 text-center text-sm" style={{ color: palette.muted }}>
            {g.emptyGallery}
          </p>
        ) : (
          sections.map((s, si) => {
            const start = offset;
            offset += s.media.length;
            return (
              <div key={s.id} id={`escena-${s.id}`} className={`scroll-mt-28 ${si > 0 ? "mt-16 sm:mt-24" : ""}`}>
                {s.title ? (
                  <h2 className="mb-6 text-center text-xl sm:mb-10 sm:text-2xl" style={ts}>
                    {s.title}
                  </h2>
                ) : null}
                <Masonry
                  items={s.media}
                  offset={start}
                  design={design}
                  onOpen={openSection(ordered)}
                  onDownload={(m) => setDownloading({ media: [m], scope: "one" })}
                  isFavorite={isFavorite}
                  onToggleFavorite={onToggleFavorite}
                />
              </div>
            );
          })
        )}
      </section>

      <footer className="flex flex-col items-center gap-4 py-12 text-center text-xs uppercase tracking-[0.3em]" style={{ color: palette.muted }}>
        {footerLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={footerLogo} alt={authorName} className="h-12 max-w-[200px] object-contain" />
        ) : (
          authorName
        )}
        <LanguageSwitch className="tracking-wide" />
      </footer>

      {lightbox ? (
        <Lightbox
          items={lightbox.items}
          index={lightbox.index}
          onClose={() => setLightbox(null)}
          onNavigate={(index) => setLightbox({ items: lightbox.items, index })}
          onDownload={(m) => setDownloading({ media: [m], scope: "one" })}
          paused={downloading !== null}
          store={store}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
        />
      ) : null}
      {downloading ? (
        <DownloadDialog
          media={downloading.media}
          entriesFor={(q) => (downloading.scope === "all" ? galleryEntries(q) : flatEntries(downloading.media, q))}
          zipNameFor={(q) =>
            zipFileName(downloading.scope === "favorites" ? `${zipPrefix}-${g.favoritesZip}` : zipPrefix, q, g.dlZipSuffix)
          }
          hrefFor={hrefFor}
          onClose={() => setDownloading(null)}
          onDownloaded={
            activity
              ? (info) => {
                  const scope = downloading.scope;
                  recordDownload(activity, { ...info, scope }).catch(() => {});
                }
              : undefined
          }
        />
      ) : null}
      {shopping && store ? <StoreSheet store={store} media={ordered} onClose={() => setShopping(false)} /> : null}
    </div>
  );
}
