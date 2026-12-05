"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { DownloadAllButton } from "@/components/download-all-button";
import { MediaCarousel } from "@/components/media-carousel";
import { SaveToPhotosButton, useSaveToPhotosPlatform } from "@/components/save-to-photos";
import { pad, type ZipEntry } from "@/lib/zip-download";
import { useI18n } from "@/i18n/client";
import { intlLocale } from "@/i18n/config";
import { formatSchedule } from "@/lib/post-schedule";

export interface FeedMedia {
  id: string;
  kind: "photo" | "video";
  file_name: string;
  size_bytes: number;
  /** Original: descargas, ZIP y "Guardar en Fotos". */
  url: string;
  /** Miniatura para cuadrículas (si existe). */
  thumbUrl?: string;
  /** Vista previa para la foto abierta (si existe). */
  previewUrl?: string;
  /** Versión "para redes" (JPEG de 2000 px), si existe. */
  socialUrl?: string;
}

/** Imagen para una cuadrícula: la miniatura liviana o, si no hay, el original. */
export const thumbSrc = (m: Pick<FeedMedia, "url" | "thumbUrl">) => m.thumbUrl ?? m.url;
/** Imagen para verla en grande: la vista previa o, si no hay, el original. */
export const previewSrc = (m: Pick<FeedMedia, "url" | "previewUrl">) => m.previewUrl ?? m.url;

export interface FeedPostData {
  id: string;
  caption: string | null;
  /** Fecha de publicación (YYYY-MM-DD) y hora opcional; solo en el feed. */
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  media: FeedMedia[];
}

/** "Se publica: jue 24 dic · 10:30", si el post tiene fecha. */
export function ScheduleBadge({ post, className = "" }: { post: FeedPostData; className?: string }) {
  const { locale, t } = useI18n();
  if (!post.scheduledDate) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-700 ${className}`}>
      <CalendarGlyph />
      {t.gallery.scheduledFor}: {formatSchedule(post.scheduledDate, post.scheduledTime, intlLocale(locale))}
    </span>
  );
}

function CalendarGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

export function downloadHref(id: string) {
  return `/api/assets/${id}/download`;
}

/** Entradas del ZIP de una publicación: sus archivos y su copy. */
export function postZipEntries(post: FeedPostData, folder = ""): ZipEntry[] {
  const entries: ZipEntry[] = post.media.map((m, i) => ({
    name: `${folder}${pad(i + 1)}-${m.file_name}`,
    url: m.url,
    size: m.size_bytes,
    downloadHref: downloadHref(m.id),
  }));
  if (post.caption) entries.push({ name: `${folder}copy.txt`, text: post.caption });
  return entries;
}

/** Logo del fotógrafo para los avatares del feed (null: se muestra la inicial). */
export const AuthorLogoContext = createContext<string | null>(null);

export function Avatar({ name, size = "sm" }: { name: string; size?: "sm" | "lg" }) {
  const logo = useContext(AuthorLogoContext);
  const dims = size === "lg" ? "h-20 w-20 text-2xl sm:h-36 sm:w-36 sm:text-5xl p-[3px]" : "h-8 w-8 text-xs p-[2px]";
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-brand-500 to-purple-600 ${dims}`}>
      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white font-bold">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="h-[78%] w-[78%] object-contain" />
        ) : (
          name.slice(0, 1).toUpperCase()
        )}
      </span>
    </span>
  );
}

/** Acciones de una publicación: descargar el archivo visible, todo el carrusel y copiar el copy. */
export function PostActions({ post, current, zipBase }: { post: FeedPostData; current: number; zipBase: string }) {
  const count = post.media.length;
  const active = post.media[current];
  // En el teléfono, lo principal es guardar en Fotos; la descarga va a Archivos.
  const mobile = useSaveToPhotosPlatform() !== null;
  const g = useI18n().t.gallery;
  const pos = count > 1 ? ` ${current + 1}/${count}` : "";
  return (
    <div className="flex flex-wrap gap-2">
      {active ? (
        <SaveToPhotosButton
          media={[active]}
          label={g.saveItem(active.kind === "video", pos)}
          className="btn-primary px-3 py-1.5 text-xs"
        />
      ) : null}
      {count > 1 ? (
        <SaveToPhotosButton
          media={post.media}
          label={g.saveCarousel(count)}
          className="btn-secondary px-3 py-1.5 text-xs"
        />
      ) : null}
      {active ? (
        <a href={downloadHref(active.id)} className={`${mobile ? "btn-secondary" : "btn-primary"} px-3 py-1.5 text-xs`} download>
          ↓ {mobile ? g.files : g.downloadItem(active.kind === "video")}
          {pos}
        </a>
      ) : null}
      {count > 1 && !mobile ? (
        <DownloadAllButton
          entries={postZipEntries(post)}
          zipName={`${zipBase}.zip`}
          label={g.downloadCarousel(count)}
          className="btn-secondary px-3 py-1.5 text-xs"
        />
      ) : null}
      {post.caption ? <CopyButton text={post.caption} className="btn-secondary px-3 py-1.5 text-xs" label={g.copyCaption} /> : null}
    </div>
  );
}

/** Publicación como en el feed de Instagram del teléfono. */
export function FeedPost({
  post,
  authorName,
  index,
  zipPrefix,
}: {
  post: FeedPostData;
  authorName: string;
  index: number;
  zipPrefix: string;
}) {
  const [current, setCurrent] = useState(0);
  const onIndexChange = useCallback((i: number) => setCurrent(i), []);
  const count = post.media.length;
  const g = useI18n().t.gallery;

  return (
    <article id={`post-${post.id}`} className="bg-white">
      <header className="flex items-center gap-3 px-4 py-3">
        <Avatar name={authorName} />
        <span className="text-sm font-semibold">{authorName}</span>
        <span className="ml-auto text-xs text-neutral-400">{count > 1 ? g.carouselCount(count) : `#${index + 1}`}</span>
      </header>

      {count > 0 ? <MediaCarousel media={post.media} onIndexChange={onIndexChange} eager={index < 2} /> : null}

      <div className="px-4 pt-3">
        <PostActions post={post} current={current} zipBase={`${zipPrefix}-${g.postSlug}-${pad(index + 1)}`} />
      </div>

      {post.scheduledDate ? (
        <div className="px-4 pt-3">
          <ScheduleBadge post={post} />
        </div>
      ) : null}

      {post.caption ? (
        <p className="whitespace-pre-wrap px-4 pt-3 text-sm">
          <span className="mr-1 font-semibold">{authorName}</span>
          {post.caption}
        </p>
      ) : null}
      <div className="pb-6" />
    </article>
  );
}

