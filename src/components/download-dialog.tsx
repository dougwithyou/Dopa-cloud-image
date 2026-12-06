"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { formatBytes } from "@/lib/format";
import { downloadAll, type ZipEntry } from "@/lib/zip-download";
import { hrefWithQuality, pickFile, type DownloadableMedia, type DownloadQuality } from "@/lib/download-choice";
import { MAX_SHARE_BYTES, SaveToPhotosButton, useSaveToPhotosPlatform } from "@/components/save-to-photos";

/**
 * "Descargar": primero pregunta para qué son las fotos —impresión (original en
 * calidad completa) o redes sociales (JPEG de hasta 2000 px)— y luego las
 * descarga. Sirve para toda la galería (ZIP) o para una sola foto.
 * En el teléfono ofrece además "Guardar en Fotos".
 */
export function DownloadDialog({
  media,
  entriesFor,
  zipNameFor,
  hrefFor,
  onClose,
  onDownloaded,
}: {
  media: DownloadableMedia[];
  /** Entradas del ZIP según la calidad (solo si son varios archivos). */
  entriesFor?: (quality: DownloadQuality) => ZipEntry[];
  zipNameFor?: (quality: DownloadQuality) => string;
  /** Enlace de descarga individual del servidor. */
  hrefFor: (id: string) => string;
  onClose: () => void;
  /** Descarga hecha (para las estadísticas de la galería); no se llama si se cancela. */
  onDownloaded?: (info: { assetIds: string[]; quality: DownloadQuality; method: "zip" | "files" | "photos" }) => void;
}) {
  const g = useI18n().t.gallery;
  const phone = useSaveToPhotosPlatform() !== null;
  const [choice, setChoice] = useState<DownloadQuality | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const many = media.length > 1;
  const busy = progress !== null;
  const hasVideos = media.some((m) => m.kind === "video");
  const hasPhotos = media.some((m) => m.kind === "photo");
  const originalBytes = media.reduce((n, m) => n + m.size_bytes, 0);
  // Sin fotos (solo videos) no hay nada que elegir: va el original.
  const quality: DownloadQuality | null = hasPhotos ? choice : "print";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  function finish() {
    setDone(true);
    setTimeout(onClose, 1200);
  }

  async function run() {
    if (!quality) return;
    setError(null);
    if (!many) {
      const m = media[0];
      const a = document.createElement("a");
      a.href = hrefWithQuality(hrefFor(m.id), quality);
      a.download = pickFile(m, quality).fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onDownloaded?.({ assetIds: [m.id], quality, method: "files" });
      finish();
      return;
    }
    setProgress(0);
    try {
      const result = await downloadAll(entriesFor!(quality), zipNameFor!(quality), setProgress);
      if (result !== "canceled") {
        onDownloaded?.({ assetIds: media.map((x) => x.id), quality, method: result === "zip" ? "zip" : "files" });
        finish();
      }
    } catch (err) {
      console.error("[download]", err);
      setError(g.downloadFailed);
    } finally {
      setProgress(null);
    }
  }

  const options: { value: DownloadQuality; title: string; help: string }[] = [
    { value: "print", title: g.dlPrint, help: g.dlPrintHelp(formatBytes(originalBytes)) },
    { value: "social", title: g.dlSocial, help: g.dlSocialHelp },
  ];

  const actionLabel = done
    ? g.doneBang
    : busy
      ? g.preparingZip(Math.round((progress ?? 0) * 100))
      : !quality
        ? g.dlChoose
        : many
          ? g.dlAll
          : g.dlOne;

  const shareable = quality
    ? media.map((m) => {
        const f = pickFile(m, quality);
        return { url: f.url, file_name: f.fileName, kind: m.kind, size_bytes: f.size ?? f.approxSize };
      })
    : [];
  const canSave = phone && shareable.length > 0 && shareable.reduce((n, f) => n + f.size_bytes, 0) <= MAX_SHARE_BYTES;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 text-neutral-900 sm:items-center sm:p-6"
      role="dialog"
      aria-modal
      aria-label={many ? g.dlTitleAll(media.length) : g.dlTitleOne(media[0]?.kind === "video")}
    >
      <button type="button" className="absolute inset-0 cursor-default" aria-label={g.close} onClick={busy ? undefined : onClose} />
      <div className="relative w-full max-w-md rounded-t-3xl bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl sm:rounded-3xl sm:p-6">
        <header className="flex items-center justify-between">
          <p className="font-semibold">{many ? g.dlTitleAll(media.length) : g.dlTitleOne(media[0]?.kind === "video")}</p>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="-mr-1 px-1 text-2xl leading-none text-neutral-400 hover:text-neutral-900 disabled:opacity-30"
            aria-label={g.close}
          >
            ×
          </button>
        </header>

        {hasPhotos ? (
          <fieldset className="mt-4" disabled={busy}>
            <legend className="mb-2 text-sm text-neutral-500">{g.dlAsk(many)}</legend>
            <div className="grid gap-2">
              {options.map((o) => {
                const selected = choice === o.value;
                return (
                  <label
                    key={o.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                      selected ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="download-quality"
                      value={o.value}
                      checked={selected}
                      onChange={() => {
                        setChoice(o.value);
                        setError(null);
                      }}
                      className="mt-1 h-4 w-4 accent-neutral-900"
                    />
                    <span>
                      <span className="block font-medium">{o.title}</span>
                      <span className="mt-0.5 block text-sm text-neutral-500">{o.help}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        {hasVideos && hasPhotos ? <p className="mt-3 text-xs text-neutral-500">{g.dlVideosNote}</p> : null}

        <button
          type="button"
          onClick={run}
          disabled={!quality || busy || done}
          className="mt-5 w-full rounded-full bg-neutral-900 px-4 py-3 text-sm font-semibold text-white transition disabled:opacity-40"
        >
          {actionLabel}
        </button>
        {error ? <p className="mt-2 text-center text-xs text-red-600">{error}</p> : null}

        {canSave && !busy && !done ? (
          <div className="mt-3 flex flex-col items-center gap-2 [&>span]:w-full [&>span]:items-stretch">
            <span className="text-center text-xs text-neutral-400">{g.dlOr}</span>
            <SaveToPhotosButton
              media={shareable}
              onSaved={() => quality && onDownloaded?.({ assetIds: media.map((x) => x.id), quality, method: "photos" })}
              className="w-full rounded-full border border-neutral-300 px-4 py-3 text-sm font-semibold"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
