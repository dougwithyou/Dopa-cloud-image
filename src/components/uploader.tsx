"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatBytes } from "@/lib/format";
import { useI18n } from "@/i18n/client";
import { loadUploads, removeUpload, requestPersistence, saveUpload } from "@/lib/upload-store";
import { blobReader, probeVideo } from "@/lib/video-probe";
import { videoRejection } from "@/lib/video-messages";

// Subida multipart directa del navegador a R2. Next.js solo firma las partes:
// los bytes nunca pasan por Vercel. Los archivos entran en la biblioteca del
// proyecto; las publicaciones se arman después eligiendo de la biblioteca.
//
// Reanudable: cada archivo queda anotado en el navegador (IndexedDB) hasta que
// termina. Si se cierra la pestaña o se cae la conexión, al volver se pregunta
// a R2 qué partes ya tiene y se sigue desde ahí. Las fallidas se pueden
// reintentar o borrar, y se avisa antes de cerrar con subidas en curso.

const CONCURRENCY_FILES = 2;
const CONCURRENCY_PARTS = 4;
const SIGN_BATCH = 20;
const MAX_RETRIES = 3;

const EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  avif: "image/avif",
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  qt: "video/quicktime",
};

function mimeFor(name: string, type: string): string {
  if (type) return type;
  const ext = name.toLowerCase().split(".").pop() ?? "";
  return EXT_MIME[ext] ?? "application/octet-stream";
}

type ItemState = "queued" | "uploading" | "done" | "error" | "canceled" | "needsFile";

interface Item {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  createdAt: number;
  file?: Blob;
  /** Asset reservado en el servidor. */
  assetId?: string;
  progress: number; // 0..1
  state: ItemState;
  error?: string;
  /** El archivo no cumple las reglas (formato, códec, tamaño): no se reintenta. */
  fatal?: boolean;
}

interface Started {
  assetId: string;
  partSize: number;
  partCount: number;
  /** Partes que R2 ya tiene (al reanudar). */
  parts?: { partNumber: number; etag: string; size: number }[];
}

/** El archivo no se acepta (p. ej. un video que no es H.264). */
class RejectedError extends Error {}

class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError((data as { error?: string }).error ?? `Error ${res.status}`, res.status);
  return data as T;
}

function putPart(url: string, blob: Blob, onProgress: (loaded: number) => void, signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const etag = xhr.getResponseHeader("ETag");
        if (!etag) {
          reject(new Error("R2 no expuso el ETag (revisa la configuración CORS del bucket)"));
          return;
        }
        resolve(etag);
      } else {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.onabort = () => reject(new DOMException("Cancelado", "AbortError"));
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(blob);
  });
}

/**
 * Sube las partes que falten de un archivo ya reservado y lo marca como
 * completo. Si falla, la reserva se conserva para poder reanudar.
 */
async function transfer(started: Started, file: Blob, onProgress: (fraction: number) => void, signal: AbortSignal) {
  const { assetId, partSize, partCount } = started;
  const loaded = new Array<number>(partCount).fill(0);
  const report = () => onProgress(Math.min(1, loaded.reduce((a, b) => a + b, 0) / file.size));

  const parts: { partNumber: number; etag: string }[] = [];
  const have = new Set<number>();
  for (const p of started.parts ?? []) {
    const expected = Math.min(partSize, file.size - (p.partNumber - 1) * partSize);
    // Una parte a medias (tamaño distinto) se vuelve a subir.
    if (p.partNumber <= partCount && p.size === expected) {
      have.add(p.partNumber);
      parts.push({ partNumber: p.partNumber, etag: p.etag });
      loaded[p.partNumber - 1] = expected;
    }
  }
  report();

  // Firma de URLs por lotes, bajo demanda.
  const batches = new Map<number, Promise<Map<number, string>>>();
  const urlFor = (partNumber: number) => {
    const batch = Math.floor((partNumber - 1) / SIGN_BATCH);
    if (!batches.has(batch)) {
      const first = batch * SIGN_BATCH + 1;
      const numbers = Array.from({ length: Math.min(SIGN_BATCH, partCount - first + 1) }, (_, i) => first + i).filter(
        (n) => !have.has(n),
      );
      const req = postJson<{ urls: { partNumber: number; url: string }[] }>(
        `/api/uploads/${assetId}/parts`,
        { partNumbers: numbers },
        signal,
      ).then((r) => new Map(r.urls.map((u) => [u.partNumber, u.url])));
      req.catch(() => batches.delete(batch));
      batches.set(batch, req);
    }
    return batches.get(batch)!.then((m) => m.get(partNumber)!);
  };

  const queue = Array.from({ length: partCount }, (_, i) => i + 1).filter((n) => !have.has(n));

  const worker = async () => {
    while (queue.length > 0) {
      const partNumber = queue.shift()!;
      const start = (partNumber - 1) * partSize;
      const blob = file.slice(start, Math.min(start + partSize, file.size));
      let attempt = 0;
      for (;;) {
        try {
          const url = await urlFor(partNumber);
          const etag = await putPart(
            url,
            blob,
            (l) => {
              loaded[partNumber - 1] = l;
              report();
            },
            signal,
          );
          loaded[partNumber - 1] = blob.size;
          report();
          parts.push({ partNumber, etag });
          break;
        } catch (err) {
          if ((err as Error).name === "AbortError" || ++attempt >= MAX_RETRIES) throw err;
          loaded[partNumber - 1] = 0;
          // La URL pudo vencer: se vuelve a firmar el lote.
          batches.delete(Math.floor((partNumber - 1) / SIGN_BATCH));
          await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        }
      }
    }
  };

  if (queue.length > 0) await Promise.all(Array.from({ length: Math.min(CONCURRENCY_PARTS, queue.length) }, worker));
  await postJson(`/api/uploads/${assetId}/complete`, { parts }, signal);
}

export interface PendingUpload {
  id: string;
  file_name: string;
  size_bytes: number;
}

export function Uploader({
  projectId,
  accept,
  disabledReason,
  pending = [],
  completeIds = [],
}: {
  projectId: string;
  accept: string;
  disabledReason?: string;
  /** Archivos 'pending' del proyecto según el servidor (subidas sin terminar). */
  pending?: PendingUpload[];
  /** Ids ya completos: limpian anotaciones locales que quedaron atrás. */
  completeIds?: string[];
}) {
  const router = useRouter();
  const { t } = useI18n();
  const u = t.editor.upload;
  const api = t.api;
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const [resumed, setResumed] = useState(0);
  const [offline, setOffline] = useState(false);

  const map = useRef(new Map<string, Item>());
  const order = useRef<string[]>([]);
  const queue = useRef<string[]>([]);
  const running = useRef(0);
  const finished = useRef(0);
  const controllers = useRef(new Map<string, AbortController>());
  const canceled = useRef(new Set<string>());
  const reserveChain = useRef<Promise<unknown>>(Promise.resolve());
  const restored = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const relinkRef = useRef<HTMLInputElement>(null);
  const relinkTarget = useRef<string | null>(null);

  const render = useCallback(() => setItems(order.current.map((id) => map.current.get(id)!).filter(Boolean)), []);
  const patch = useCallback(
    (id: string, p: Partial<Item>) => {
      const cur = map.current.get(id);
      if (!cur) return;
      map.current.set(id, { ...cur, ...p });
      render();
    },
    [render],
  );
  const record = (it: Item) => ({
    id: it.id,
    projectId,
    assetId: it.assetId,
    name: it.name,
    size: it.size,
    type: it.type,
    lastModified: it.lastModified,
    createdAt: it.createdAt,
  });

  // Las reservas se hacen en fila (la biblioteca respeta el orden de selección).
  const reserveInOrder = useCallback(<T,>(fn: () => Promise<T>) => {
    const next = reserveChain.current.then(fn, fn);
    reserveChain.current = next.catch(() => undefined);
    return next;
  }, []);

  /** Reserva nueva o estado de la reserva existente (para reanudar). */
  const prepare = useCallback(
    async (item: Item, signal: AbortSignal): Promise<Started | "done"> => {
      if (item.assetId) {
        const res = await fetch(`/api/uploads/${item.assetId}`, { signal });
        if (res.ok) return (await res.json()) as Started;
        // 409: el archivo ya quedó completo (se cortó justo al final).
        if (res.status === 409) return "done";
        if (res.status !== 404) throw new HttpError(`Error ${res.status}`, res.status);
        // 404: la reserva ya no existe; se empieza de nuevo con el mismo archivo.
      }
      const started = await reserveInOrder(() =>
        postJson<Started>(
          "/api/uploads",
          { projectId, fileName: item.name, mimeType: mimeFor(item.name, item.type), size: item.size },
          signal,
        ),
      );
      patch(item.id, { assetId: started.assetId });
      void saveUpload({ ...record(item), assetId: started.assetId });
      return started;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patch, projectId, reserveInOrder],
  );

  const pump = useCallback(() => {
    while (running.current < CONCURRENCY_FILES && queue.current.length > 0) {
      const id = queue.current.shift()!;
      const item = map.current.get(id);
      if (!item || item.state !== "queued" || !item.file) continue;
      running.current++;
      const controller = new AbortController();
      controllers.current.set(id, controller);
      patch(id, { state: "uploading", error: undefined });
      const file = item.file;
      (async () => {
        try {
          // Video nuevo: antes de subir nada se revisa que sea H.264 y hasta 4K.
          if (!item.assetId && mimeFor(item.name, item.type).startsWith("video/")) {
            const probe = await probeVideo(blobReader(file), file.size);
            if (!probe.ok) throw new RejectedError(videoRejection(api, probe));
          }
          const started = await prepare(item, controller.signal);
          if (started !== "done") {
            await transfer(started, file, (p) => patch(id, { progress: p }), controller.signal);
          }
          patch(id, { state: "done", progress: 1, file: undefined });
          void removeUpload(id, file.size);
        } catch (err) {
          const current = map.current.get(id);
          if (canceled.current.has(id)) {
            canceled.current.delete(id);
            if (current?.assetId) await fetch(`/api/uploads/${current.assetId}`, { method: "DELETE" }).catch(() => undefined);
            void removeUpload(id, file.size);
            patch(id, { state: "canceled", file: undefined });
          } else if (err instanceof RejectedError || (err instanceof HttpError && (err.status === 413 || err.status === 415))) {
            // No cumple las reglas: no hay nada que reanudar.
            void removeUpload(id, file.size);
            patch(id, { state: "error", fatal: true, error: err.message, assetId: undefined, file: undefined });
          } else {
            // Se conserva la reserva: "Reintentar" sigue desde la última parte.
            const msg = (err as Error).name === "AbortError" ? u.network : (err as Error).message;
            patch(id, { state: "error", error: msg });
          }
        } finally {
          controllers.current.delete(id);
          running.current--;
          if (++finished.current % 5 === 0 || (running.current === 0 && queue.current.length === 0)) router.refresh();
          pump();
        }
      })();
    }
  }, [api, patch, prepare, router, u.network]);

  const enqueue = useCallback(
    (ids: string[]) => {
      for (const id of ids) {
        if (map.current.get(id)?.fatal) continue;
        patch(id, { state: "queued", error: undefined });
        if (!queue.current.includes(id)) queue.current.push(id);
      }
      pump();
    },
    [patch, pump],
  );

  const addFiles = useCallback(
    (files: File[]) => {
      if (disabledReason || files.length === 0) return;
      requestPersistence();
      const fresh: string[] = [];
      const relinked: string[] = [];
      for (const file of files) {
        // ¿Es un archivo que faltaba para reanudar?
        const waiting = order.current
          .map((id) => map.current.get(id)!)
          .find((it) => it && it.state === "needsFile" && it.name === file.name && it.size === file.size);
        if (waiting) {
          map.current.set(waiting.id, { ...waiting, file, type: file.type || waiting.type, lastModified: file.lastModified });
          void saveUpload(record(map.current.get(waiting.id)!), file);
          relinked.push(waiting.id);
          continue;
        }
        const item: Item = {
          id: crypto.randomUUID(),
          name: file.name,
          size: file.size,
          type: file.type,
          lastModified: file.lastModified,
          createdAt: Date.now(),
          file,
          progress: 0,
          state: "queued",
        };
        map.current.set(item.id, item);
        fresh.push(item.id);
        void saveUpload(record(item), file);
      }
      order.current = [...fresh, ...order.current];
      render();
      enqueue([...relinked, ...fresh]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disabledReason, enqueue, render],
  );

  // Al abrir la página: retoma lo que quedó a medias en este navegador y
  // muestra las subidas sin terminar que el servidor todavía guarda.
  useEffect(() => {
    if (restored.current || disabledReason) return;
    restored.current = true;
    void (async () => {
      const complete = new Set(completeIds);
      const stored = await loadUploads(projectId);
      const seen = new Set<string>();
      const restoredItems: Item[] = [];
      for (const r of stored) {
        if (r.assetId && complete.has(r.assetId)) {
          void removeUpload(r.id, r.file?.size ?? 0);
          continue;
        }
        if (r.assetId) seen.add(r.assetId);
        restoredItems.push({
          id: r.id,
          name: r.name,
          size: r.size,
          type: r.type,
          lastModified: r.lastModified,
          createdAt: r.createdAt,
          file: r.file,
          assetId: r.assetId,
          progress: 0,
          state: r.file ? "queued" : "needsFile",
        });
      }
      for (const p of pending) {
        if (seen.has(p.id)) continue;
        restoredItems.push({
          id: `srv-${p.id}`,
          name: p.file_name,
          size: p.size_bytes,
          type: "",
          lastModified: 0,
          createdAt: Date.now(),
          assetId: p.id,
          progress: 0,
          state: "needsFile",
        });
      }
      if (restoredItems.length === 0) return;
      for (const it of restoredItems) map.current.set(it.id, it);
      order.current = [...order.current, ...restoredItems.map((it) => it.id)];
      render();
      const auto = restoredItems.filter((it) => it.file).map((it) => it.id);
      setResumed(auto.length);
      enqueue(auto);
    })();
    // Solo al montar: el estado vivo de la cola manda después.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = items.filter((i) => i.state === "uploading" || i.state === "queued").length;
  const failed = items.filter((i) => i.state === "error");
  const waitingFile = items.filter((i) => i.state === "needsFile").length;
  const done = items.filter((i) => i.state === "done").length;

  // Aviso antes de cerrar la pestaña con subidas en curso.
  useEffect(() => {
    if (active === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [active]);

  // Sin conexión → las fallidas siguen solas cuando vuelve.
  useEffect(() => {
    const onOnline = () => {
      setOffline(false);
      const retry = order.current.filter((id) => map.current.get(id)?.state === "error");
      if (retry.length > 0) enqueue(retry);
    };
    const onOffline = () => setOffline(true);
    setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [enqueue]);

  function cancel(item: Item) {
    if (item.state === "uploading") {
      canceled.current.add(item.id);
      controllers.current.get(item.id)?.abort();
      return;
    }
    // En cola: nunca empezó en esta sesión, pero puede tener reserva.
    queue.current = queue.current.filter((id) => id !== item.id);
    void remove(item, "canceled");
  }

  async function remove(item: Item, finalState?: ItemState) {
    if (item.assetId) await fetch(`/api/uploads/${item.assetId}`, { method: "DELETE" }).catch(() => undefined);
    void removeUpload(item.id, item.file?.size ?? 0);
    if (finalState) {
      patch(item.id, { state: finalState, file: undefined });
    } else {
      map.current.delete(item.id);
      order.current = order.current.filter((id) => id !== item.id);
      render();
    }
    if (item.assetId) router.refresh();
  }

  function clearFinished() {
    for (const it of items) {
      if (it.state === "done" || it.state === "canceled") {
        map.current.delete(it.id);
      }
    }
    order.current = order.current.filter((id) => map.current.has(id));
    render();
  }

  if (disabledReason) {
    return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{disabledReason}</div>;
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(Array.from(e.dataTransfer.files));
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
          dragging ? "border-brand-500 bg-brand-50" : "border-neutral-300 bg-white hover:border-neutral-400"
        }`}
      >
        <p className="text-sm font-semibold">{u.drop}</p>
        <p className="mt-1 text-sm text-neutral-500">{u.pick}</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept}
          className="hidden"
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <input
          ref={relinkRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            const target = relinkTarget.current ? map.current.get(relinkTarget.current) : undefined;
            relinkTarget.current = null;
            if (!file || !target) return;
            if (file.name !== target.name || file.size !== target.size) {
              patch(target.id, { error: u.wrongFile(target.name) });
              return;
            }
            addFiles([file]);
          }}
        />
      </div>

      {offline && active + failed.length > 0 ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{u.offline}</p>
      ) : null}
      {resumed > 0 ? <p className="mt-3 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800">{u.resumed(resumed)}</p> : null}
      {waitingFile > 0 ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{u.needsFileHelp(waitingFile)}</p>
      ) : null}

      {items.length > 0 ? (
        <details className="mt-3" open={active > 0 || failed.length > 0 || waitingFile > 0}>
          <summary className="cursor-pointer text-sm text-neutral-600">
            {active > 0 ? u.uploading(done, items.length) : u.finished(done, items.length)}
            {failed.length > 0 ? ` · ${u.failedCount(failed.length)}` : ""}
          </summary>
          <div className="mt-2 flex flex-wrap gap-3 text-xs">
            {failed.some((f) => !f.fatal) ? (
              <button type="button" className="font-semibold text-neutral-900 underline" onClick={() => enqueue(failed.map((f) => f.id))}>
                {u.retryAll}
              </button>
            ) : null}
            {active === 0 && done > 0 ? (
              <button type="button" className="text-neutral-500 hover:underline" onClick={clearFinished}>
                {u.clearDone}
              </button>
            ) : null}
          </div>
          <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto">
            {items.map((item) => (
              <li key={item.id} className="card p-3">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="text-xs text-neutral-500">
                      {item.state === "done"
                        ? u.done
                        : item.state === "error"
                          ? u.error
                          : item.state === "canceled"
                            ? u.canceled
                            : item.state === "needsFile"
                              ? u.paused
                              : item.state === "queued"
                                ? u.queued
                                : u.progress(Math.floor(item.progress * 100), formatBytes(item.size))}
                    </span>
                    {item.state === "uploading" || item.state === "queued" ? (
                      <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => cancel(item)}>
                        {u.cancel}
                      </button>
                    ) : null}
                    {item.state === "error" && !item.fatal ? (
                      <button type="button" className="text-xs font-semibold text-neutral-900 hover:underline" onClick={() => enqueue([item.id])}>
                        {u.retry}
                      </button>
                    ) : null}
                    {item.state === "needsFile" ? (
                      <button
                        type="button"
                        className="text-xs font-semibold text-neutral-900 hover:underline"
                        onClick={() => {
                          relinkTarget.current = item.id;
                          relinkRef.current?.click();
                        }}
                      >
                        {u.pickAgain}
                      </button>
                    ) : null}
                    {item.state === "error" || item.state === "needsFile" ? (
                      <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => void remove(item)}>
                        {u.remove}
                      </button>
                    ) : null}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className={`h-full transition-all ${
                      item.state === "error"
                        ? "bg-red-500"
                        : item.state === "done"
                          ? "bg-green-500"
                          : item.state === "needsFile"
                            ? "bg-amber-400"
                            : "bg-neutral-900"
                    }`}
                    style={{ width: `${Math.round(item.progress * 100)}%` }}
                  />
                </div>
                {item.error && (item.state === "error" || item.state === "needsFile") ? (
                  <p className="mt-1 text-xs text-red-600">{item.error}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
