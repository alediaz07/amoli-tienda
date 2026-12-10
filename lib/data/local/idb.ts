/** Mini-envoltorio Promise sobre IndexedDB (sin dependencias). */
import { isCatalogPreview } from "../preview-mode";
import type { Product, Settings } from "../../types";
const DB_NAME = isCatalogPreview ? "amoli-preview-catalog-v1" : "amoli-local";
const DB_VERSION = 1;
export const STORES = ["products", "orders", "movements", "events", "meta"] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of STORES) {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await open();
  return wrap(db.transaction(store).objectStore(store).getAll() as IDBRequest<T[]>);
}

export async function get<T>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await open();
  return wrap(db.transaction(store).objectStore(store).get(id) as IDBRequest<T | undefined>);
}

export async function put<T extends { id: string }>(store: StoreName, value: T): Promise<void> {
  const db = await open();
  await wrap(db.transaction(store, "readwrite").objectStore(store).put(value));
}

export async function putMany<T extends { id: string }>(store: StoreName, values: T[]): Promise<void> {
  const db = await open();
  const tx = db.transaction(store, "readwrite");
  const os = tx.objectStore(store);
  values.forEach((v) => os.put(v));
  await new Promise<void>((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

export async function del(store: StoreName, id: string): Promise<void> {
  const db = await open();
  await wrap(db.transaction(store, "readwrite").objectStore(store).delete(id));
}

export async function clear(store: StoreName): Promise<void> {
  const db = await open();
  await wrap(db.transaction(store, "readwrite").objectStore(store).clear());
}

/** Atomically seed products and public settings in the isolated preview database. */
export async function writePreviewCatalog(products: Product[], settings: Settings): Promise<void> {
  if (!isCatalogPreview) throw new Error("Solo disponible en desarrollo.");
  const db = await open();
  const tx = db.transaction(["products", "meta"], "readwrite");
  const productsStore = tx.objectStore("products");
  const meta = tx.objectStore("meta");
  productsStore.clear();
  products.forEach(product => productsStore.put(product));
  meta.put({ id: "settings", value: settings });
  meta.put({ id: "previewSyncedAt", value: Date.now() });
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Sincronización cancelada."));
  });
}
