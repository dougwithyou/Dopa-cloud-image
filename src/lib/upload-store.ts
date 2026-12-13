// Registro local (IndexedDB) de las subidas en curso, para reanudarlas si se
// cierra la pestaña o se cae la conexión. Cuando el navegador lo permite se
// guarda también una copia del archivo, así la subida sigue sola al volver a
// abrir la página; si no hay espacio, se pide volver a elegir el archivo.
// Solo para el navegador.

export interface StoredUpload {
  /** Id local del elemento en la cola. */
  id: string;
  projectId: string;
  /** Asset reservado en el servidor (cuando ya existe). */
  assetId?: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  /** Copia del archivo, si cupo en el almacenamiento del navegador. */
  file?: Blob;
  createdAt: number;
}

const DB_NAME = "hidopa-uploads";
const STORE = "uploads";
/** Más allá de esto no se guardan copias de archivos (evita llenar el disco). */
const MAX_STORED_BYTES = 8 * 1024 ** 3;
/** Las reservas del servidor se liberan a las 72 h: no tiene sentido guardar más. */
const MAX_AGE_MS = 72 * 3600 * 1000;

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  dbPromise ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const store = req.result.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("projectId", "projectId");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null);
        try {
          const tx = db.transaction(STORE, mode);
          const req = fn(tx.objectStore(STORE));
          tx.oncomplete = () => resolve(req.result ?? null);
          tx.onerror = () => resolve(null);
          tx.onabort = () => resolve(null);
        } catch {
          resolve(null);
        }
      }),
  );
}

// Las escrituras van en fila: así un "borrar" nunca llega antes que el
// "guardar" del mismo archivo.
let chain: Promise<unknown> = Promise.resolve();
function queued<T>(fn: () => Promise<T>): Promise<T> {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
}

let storedBytes = 0;

async function hasRoomFor(size: number): Promise<boolean> {
  if (storedBytes + size > MAX_STORED_BYTES) return false;
  try {
    const est = await navigator.storage?.estimate?.();
    if (est?.quota != null && est.usage != null) return est.quota - est.usage > size * 1.5;
  } catch {
    // Sin estimación: se intenta igual; si no cabe, falla la escritura y se guarda sin archivo.
  }
  return true;
}

/** Guarda (o actualiza) un elemento; con `withFile` intenta guardar la copia del archivo. */
export function saveUpload(record: StoredUpload, withFile?: Blob): Promise<void> {
  return queued(async () => {
    if (withFile && (await hasRoomFor(withFile.size))) {
      const ok = await run("readwrite", (s) => s.put({ ...record, file: withFile }));
      if (ok !== null) {
        storedBytes += withFile.size;
        return;
      }
    }
    if (withFile) {
      await run("readwrite", (s) => s.put({ ...record, file: undefined }));
      return;
    }
    // Actualización sin tocar la copia guardada.
    const prev = await run<StoredUpload | undefined>("readonly", (s) => s.get(record.id));
    await run("readwrite", (s) => s.put({ ...record, file: prev?.file }));
  });
}

export function removeUpload(id: string, size = 0): Promise<void> {
  return queued(async () => {
    await run("readwrite", (s) => s.delete(id));
    storedBytes = Math.max(0, storedBytes - size);
  });
}

/** Subidas guardadas de un proyecto; borra de paso las demasiado viejas. */
export async function loadUploads(projectId: string): Promise<StoredUpload[]> {
  const all = (await run<StoredUpload[]>("readonly", (s) => s.index("projectId").getAll(projectId))) ?? [];
  const now = Date.now();
  const fresh: StoredUpload[] = [];
  for (const r of all) {
    if (now - r.createdAt > MAX_AGE_MS) void removeUpload(r.id);
    else fresh.push(r);
  }
  storedBytes = fresh.reduce((sum, r) => sum + (r.file?.size ?? 0), 0);
  return fresh.sort((a, b) => a.createdAt - b.createdAt);
}

/** Pide que el navegador no borre este almacenamiento por su cuenta. */
export function requestPersistence(): void {
  try {
    void navigator.storage?.persist?.();
  } catch {
    // opcional
  }
}
