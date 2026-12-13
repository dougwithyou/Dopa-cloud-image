"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { PhotoGalleryTemplate, type GalleryScene } from "@/components/templates/photo-gallery";
import type { FeedMedia } from "@/components/feed-post";
import { ArrowLeftIcon, EyeIcon } from "@/components/icons";
import {
  COVERS,
  FONTS,
  GOOGLE_FONTS_HREF,
  PALETTES,
  STYLES,
  STYLE_PRESETS,
  type CoverId,
  type GalleryDesign,
  type PaletteId,
  type StyleId,
} from "@/lib/gallery-design";
import { saveGalleryDesign } from "@/app/dashboard/actions";
import { useI18n } from "@/i18n/client";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-medium text-neutral-700">{title}</h3>
      {children}
    </section>
  );
}

/** Tipo de dato propio del arrastre, para no aceptar archivos ni texto. */
const DRAG_TYPE = "application/x-hidopa-asset";

function dragHasPhoto(e: React.DragEvent) {
  return Array.from(e.dataTransfer.types).includes(DRAG_TYPE);
}

function startPhotoDrag(e: React.DragEvent, id: string) {
  e.dataTransfer.setData(DRAG_TYPE, id);
  e.dataTransfer.effectAllowed = "copy";
}

/** Zona de portada: muestra la actual y recibe una foto arrastrada. */
function CoverDropZone({
  cover,
  onDropPhoto,
  className = "",
}: {
  cover: FeedMedia | undefined;
  onDropPhoto: (id: string) => void;
  className?: string;
}) {
  const d_ = useI18n().t.design;
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        if (!dragHasPhoto(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        const id = e.dataTransfer.getData(DRAG_TYPE);
        if (!id) return;
        e.preventDefault();
        onDropPhoto(id);
      }}
      className={`relative overflow-hidden rounded-lg border-2 border-dashed transition ${
        over ? "border-neutral-900 bg-neutral-100" : "border-neutral-300"
      } ${className}`}
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
        <img src={cover.thumbUrl ?? cover.url} alt="" className="h-full w-full object-cover" />
      ) : null}
      <span
        className={`absolute inset-x-0 bottom-0 px-2 py-1.5 text-center text-[11px] font-medium text-white ${
          over ? "bg-neutral-900/80" : "bg-black/50"
        }`}
      >
        {over ? d_.coverDropNow : d_.coverDrop}
      </span>
    </div>
  );
}

/** Cuadrícula de fotos: tocar elige la portada; también se pueden arrastrar. */
function PhotoGrid({
  photos,
  activeId,
  onPick,
  className,
}: {
  photos: FeedMedia[];
  activeId: string | undefined;
  onPick: (id: string) => void;
  className: string;
}) {
  return (
    <ul className={className}>
      {photos.map((m) => {
        const active = activeId === m.id;
        return (
          <li key={m.id}>
            <button
              type="button"
              draggable
              onDragStart={(e) => startPhotoDrag(e, m.id)}
              onClick={() => onPick(m.id)}
              title={m.file_name}
              aria-pressed={active}
              className={`relative block aspect-square w-full cursor-grab overflow-hidden rounded bg-neutral-100 active:cursor-grabbing ${
                active ? "ring-2 ring-neutral-900 ring-offset-1" : "opacity-85 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 */}
              <img src={m.thumbUrl ?? m.url} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Foto de portada: todas las fotos de la galería (no solo las primeras), con
 * búsqueda por nombre en la vista ampliada. Se elige tocando o arrastrando la
 * foto a la portada (aquí o en la vista previa).
 */
function CoverPhotoPicker({
  photos,
  cover,
  onChange,
}: {
  photos: FeedMedia[];
  cover: FeedMedia | undefined;
  onChange: (id: string) => void;
}) {
  const d_ = useI18n().t.design;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? photos.filter((p) => p.file_name.toLowerCase().includes(q)) : photos;
  }, [photos, query]);
  const pick = (id: string) => {
    if (photos.some((p) => p.id === id)) onChange(id);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <p className="mb-2 mt-4 flex items-baseline justify-between text-xs text-neutral-500">
        <span>{d_.coverPhoto}</span>
        <span>{d_.coverCount(photos.length)}</span>
      </p>
      <CoverDropZone cover={cover} onDropPhoto={pick} className="aspect-[3/2] w-full" />
      <PhotoGrid
        photos={photos}
        activeId={cover?.id}
        onPick={pick}
        className="mt-2 grid max-h-64 grid-cols-4 gap-1.5 overflow-y-auto pr-1"
      />
      <button type="button" className="btn-secondary mt-2 w-full py-1.5 text-xs" onClick={() => setOpen(true)}>
        {d_.coverAll(photos.length)}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex flex-col bg-white" role="dialog" aria-modal="true" aria-label={d_.coverPhoto}>
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-neutral-200 px-4 py-3">
            <p className="text-sm font-semibold">{d_.coverPhoto}</p>
            <input
              type="search"
              className="input min-w-0 flex-1 py-1.5 text-sm sm:max-w-xs"
              placeholder={d_.coverSearch}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="button" className="btn-primary ml-auto px-4 py-1.5" onClick={() => setOpen(false)}>
              {d_.coverDone}
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 md:flex-row">
            <div className="shrink-0 md:w-72">
              <CoverDropZone cover={cover} onDropPhoto={pick} className="aspect-[3/2] w-full md:sticky md:top-0" />
              <p className="mt-2 hidden text-xs text-neutral-500 md:block">{d_.coverHelp}</p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="p-6 text-center text-sm text-neutral-500">{d_.coverNoMatch}</p>
              ) : (
                <PhotoGrid
                  photos={filtered}
                  activeId={cover?.id}
                  onPick={pick}
                  className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7 xl:grid-cols-9"
                />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Miniatura esquemática de cada tipo de portada. */
function CoverSketch({ cover }: { cover: CoverId }) {
  const photo = "bg-neutral-400";
  if (cover === "split") {
    return (
      <span className="grid h-full w-full grid-cols-2">
        <span className="flex flex-col justify-center gap-1 bg-neutral-50 p-1.5">
          <span className="h-1.5 w-8 bg-neutral-700" />
          <span className="h-1 w-6 bg-neutral-300" />
        </span>
        <span className={photo} />
      </span>
    );
  }
  if (cover === "frame") {
    return (
      <span className="flex h-full w-full flex-col items-center gap-1 bg-neutral-50 p-1.5">
        <span className="h-1.5 w-10 bg-neutral-700" />
        <span className={`w-full flex-1 ${photo} ring-2 ring-white ring-offset-1 ring-offset-neutral-200`} />
      </span>
    );
  }
  return (
    <span className={`flex h-full w-full items-center justify-center ${photo}`}>
      <span className="h-1.5 w-10 bg-white" />
    </span>
  );
}

/**
 * Editor del diseño de la galería: vista previa en vivo a la izquierda y
 * panel de estilo, color, tipografía, portada y cuadrícula a la derecha.
 */
export function GalleryEditor({
  projectId,
  title,
  authorName,
  authorLogo = null,
  authorLogoDark = null,
  items,
  scenes,
  initialDesign,
}: {
  projectId: string;
  title: string;
  authorName: string;
  authorLogo?: string | null;
  authorLogoDark?: string | null;
  items: FeedMedia[];
  scenes: GalleryScene[];
  initialDesign: GalleryDesign;
}) {
  const [design, setDesign] = useState(initialDesign);
  const d_ = useI18n().t.design;
  const [saved, setSaved] = useState(initialDesign);
  const [notice, setNotice] = useState<{ error?: string; message?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(design) !== JSON.stringify(saved);
  const photos = items.filter((m) => m.kind === "photo");
  const cover = photos.find((m) => m.id === design.coverAssetId) ?? photos[0];
  const [previewDrop, setPreviewDrop] = useState(false);

  const set = <K extends keyof GalleryDesign>(key: K, value: GalleryDesign[K]) => {
    setNotice(null);
    setDesign((d) => ({ ...d, [key]: value }));
  };

  const applyStyle = (style: StyleId) => {
    setNotice(null);
    setDesign((d) => ({ ...STYLE_PRESETS[style], coverAssetId: d.coverAssetId }));
  };

  const save = () =>
    startTransition(async () => {
      const result = await saveGalleryDesign({ projectId, design });
      setNotice(result);
      if (!result?.error) setSaved(design);
    });

  return (
    <div className="flex h-dvh flex-col bg-neutral-100">
      <link rel="stylesheet" href={GOOGLE_FONTS_HREF} precedence="default" />
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-2.5">
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-neutral-900"
        >
          <ArrowLeftIcon className="h-4 w-4" /> {d_.back}
        </Link>
        <p className="hidden truncate text-sm font-semibold sm:block">{d_.heading(title)}</p>
        <div className="flex items-center gap-2">
          <Link href={`/preview/${projectId}`} target="_blank" className="btn-ghost px-2.5 py-1.5">
            <EyeIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{d_.preview}</span>
          </Link>
          <button type="button" className="btn-primary px-4 py-1.5" disabled={!dirty || pending} onClick={save}>
            {pending ? d_.saving : dirty ? d_.save : d_.saved}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col-reverse lg:flex-row">
        {/* Vista previa en vivo */}
        <div
          className="relative min-h-0 flex-1 overflow-y-auto lg:p-4"
          onDragOver={(e) => {
            if (!dragHasPhoto(e)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setPreviewDrop(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPreviewDrop(false);
          }}
          onDrop={(e) => {
            setPreviewDrop(false);
            const id = e.dataTransfer.getData(DRAG_TYPE);
            if (!id || !photos.some((p) => p.id === id)) return;
            e.preventDefault();
            set("coverAssetId", id);
          }}
        >
          {previewDrop ? (
            <div className="pointer-events-none sticky top-0 z-20 flex h-0 justify-center">
              <span className="mt-4 rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white shadow-lg">{d_.coverDropNow}</span>
            </div>
          ) : null}
          <div className="overflow-hidden bg-white lg:rounded-xl lg:shadow-sm">
            <PhotoGalleryTemplate
              title={title}
              authorName={authorName}
              authorLogo={authorLogo}
              authorLogoDark={authorLogoDark}
              items={items}
              scenes={scenes}
              design={design}
            />
          </div>
        </div>

        {/* Panel de diseño */}
        <aside className="max-h-[45vh] shrink-0 space-y-3 overflow-y-auto border-b border-neutral-200 bg-neutral-100 p-4 lg:max-h-none lg:w-80 lg:border-b-0 lg:border-l">
          {notice?.error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{notice.error}</p> : null}
          {notice?.message && !dirty ? (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice.message}</p>
          ) : null}

          <Panel title={d_.style}>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(STYLES) as StyleId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyStyle(id)}
                  title={d_.styleHelp[id] ?? STYLES[id].help}
                  className={`rounded-md border px-2 py-1.5 text-xs transition ${
                    design.style === id ? "border-neutral-900 font-semibold" : "border-transparent text-neutral-600 hover:border-neutral-300"
                  }`}
                >
                  {STYLES[id].label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-between">
              {(Object.keys(PALETTES) as PaletteId[]).map((id) => {
                const p = PALETTES[id];
                const active = design.palette === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => set("palette", id)}
                    title={d_.palettes[id] ?? p.label}
                    aria-label={d_.palette(d_.palettes[id] ?? p.label)}
                    className={`h-9 w-9 overflow-hidden rounded-full transition ${
                      active ? "ring-2 ring-neutral-900 ring-offset-2" : "ring-1 ring-neutral-300 hover:ring-neutral-500"
                    }`}
                  >
                    {/* Arriba: color del texto · abajo: fondo de la galería */}
                    <span className="block h-1/2" style={{ background: p.text }} />
                    <span className="block h-1/2" style={{ background: p.bg }} />
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel title={d_.typography}>
            <div className="grid grid-cols-2 gap-2">
              {(["sans", "serif"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => set("font", id)}
                  className={`rounded-lg border py-3 text-2xl transition ${
                    design.font === id ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"
                  }`}
                  style={{ fontFamily: FONTS[id].family }}
                >
                  Aa
                  <span className="block font-sans text-[10px] text-neutral-500">{FONTS[id].label}</span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title={d_.cover}>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(COVERS) as CoverId[]).map((id) => (
                <button key={id} type="button" onClick={() => set("cover", id)} className="text-left">
                  <span
                    className={`block aspect-[4/3] overflow-hidden rounded-md border transition ${
                      design.cover === id ? "border-neutral-900 ring-2 ring-neutral-900/20" : "border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    <CoverSketch cover={id} />
                  </span>
                  <span className="mt-1 block text-[11px] text-neutral-600">{d_.covers[id] ?? COVERS[id].label}</span>
                </button>
              ))}
            </div>
            {photos.length > 0 ? (
              <CoverPhotoPicker photos={photos} cover={cover} onChange={(id) => set("coverAssetId", id)} />
            ) : null}
          </Panel>

          <Panel title={d_.grid}>
            <label className="block text-xs text-neutral-600">
              <span className="flex justify-between">
                <span>{d_.smallPhotos}</span>
                <span>{d_.largePhotos}</span>
              </span>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={design.size}
                onChange={(e) => set("size", Number(e.target.value))}
                className="mt-1 w-full accent-neutral-900"
              />
            </label>
            <label className="mt-3 block text-xs text-neutral-600">
              <span className="flex justify-between">
                <span>{d_.tightSpacing}</span>
                <span>{d_.wideSpacing}</span>
              </span>
              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={design.spacing}
                onChange={(e) => set("spacing", Number(e.target.value))}
                className="mt-1 w-full accent-neutral-900"
              />
            </label>
          </Panel>

          <Panel title={d_.scenes}>
            <p className="text-xs leading-relaxed text-neutral-600">
              {scenes.length > 0
                ? d_.scenesSome(scenes.length)
                : d_.scenesNone}{" "}
              {d_.scenesHow}
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
