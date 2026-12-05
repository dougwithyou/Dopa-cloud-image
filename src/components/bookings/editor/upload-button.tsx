"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { downscaleImage, uploadBookingMedia } from "@/lib/bookings/media-upload";
import { MAX_MUSIC_BYTES, MUSIC_ACCEPT, MUSIC_TYPES, type MediaFolder } from "@/lib/bookings/media-rules";

/**
 * Botón que elige un archivo, lo sube al bucket del estudio y entrega la URL.
 * Fotos: se reducen (sin recortar) a JPEG. Música: se valida por extensión,
 * porque iOS a veces no informa el tipo.
 */
export function UploadButton({
  folder,
  label,
  onUploaded,
  onError,
  className = "btn-secondary",
}: {
  folder: MediaFolder;
  label: string;
  onUploaded: (url: string) => void;
  onError: (message: string) => void;
  className?: string;
}) {
  const e = useI18n().t.bookings.editor;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const music = folder === "music";
  const logo = folder === "logo";

  async function handle(file: File) {
    let blob: Blob = file;
    let ext = "jpg";
    if (music) {
      ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!MUSIC_TYPES[ext]) return onError(e.musicType);
      if (file.size > MAX_MUSIC_BYTES) return onError(e.musicTooBig);
    } else {
      blob = await downscaleImage(file, { png: logo });
      if (logo) ext = "png";
    }
    setBusy(true);
    try {
      onUploaded(await uploadBookingMedia(folder, blob, ext));
    } catch {
      onError(e.errors.upload);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept={music ? MUSIC_ACCEPT : "image/*"}
        className="sr-only"
        tabIndex={-1}
        onChange={(ev) => {
          const file = ev.target.files?.[0];
          ev.target.value = "";
          if (file) void handle(file);
        }}
      />
      <button type="button" className={className} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? e.uploading : label}
      </button>
    </>
  );
}
