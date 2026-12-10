/**
 * Minimal IndexedDB key-value store for the local demo backend (images are too big for localStorage).
 * Where IndexedDB is blocked (some private windows, sandboxed previews), it falls back to memory:
 * the demo still works, and simply starts fresh on reload.
 */
const DB_NAME = 'ob-demo';
const STORE = 'kv';

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memory = new Map<string, unknown>();

function db(): Promise<IDBDatabase | null> {
  dbPromise ??= new Promise((resolve) => {
    const fallback = () => {
      console.info('[demo] IndexedDB is unavailable here, so demo data is kept in memory until the page reloads.');
      resolve(null);
    };
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = fallback;
      request.onblocked = fallback;
    } catch {
      fallback();
    }
  });
  return dbPromise;
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  const database = await db();
  if (!database) return structuredClone(memory.get(key)) as T | undefined;
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

export async function idbSet(key: string, value: unknown): Promise<void> {
  const database = await db();
  if (!database) {
    memory.set(key, structuredClone(value));
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
