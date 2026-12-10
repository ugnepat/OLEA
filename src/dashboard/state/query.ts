import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * A tiny cache for backend reads. Each tab keeps its data when you switch away, so
 * coming back is instant, and a mutation updates the cached value in place.
 */
export interface QueryEntry<T> {
  status: 'loading' | 'ready' | 'error';
  data?: T;
  error?: unknown;
}

export interface QueryCache {
  get<T>(key: string): QueryEntry<T> | undefined;
  subscribe(key: string, listener: () => void): () => void;
  fetch<T>(key: string, load: () => Promise<T>, force?: boolean): Promise<void>;
  set<T>(key: string, update: (previous: T | undefined) => T): void;
  clear(): void;
}

export function createQueryCache(): QueryCache {
  const entries = new Map<string, QueryEntry<unknown>>();
  const inflight = new Map<string, Promise<void>>();
  const listeners = new Map<string, Set<() => void>>();
  const emit = (key: string) => listeners.get(key)?.forEach((listener) => listener());
  const put = (key: string, entry: QueryEntry<unknown>) => {
    entries.set(key, entry);
    emit(key);
  };

  return {
    get: <T,>(key: string) => entries.get(key) as QueryEntry<T> | undefined,
    subscribe(key, listener) {
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key)!.add(listener);
      return () => listeners.get(key)?.delete(listener);
    },
    fetch(key, load, force = false) {
      const existing = entries.get(key);
      if (!force && (inflight.has(key) || existing?.status === 'ready')) return inflight.get(key) ?? Promise.resolve();
      // Keep showing old data while reloading; only a first load shows the loading state.
      if (!existing || existing.status === 'error') put(key, { status: 'loading', data: existing?.data });
      const promise = load().then(
        (data) => put(key, { status: 'ready', data }),
        (error) => put(key, { status: existing?.data === undefined ? 'error' : 'ready', data: existing?.data, error }),
      );
      const tracked = promise.finally(() => inflight.delete(key));
      inflight.set(key, tracked);
      return tracked;
    },
    set(key, update) {
      const existing = entries.get(key);
      put(key, { status: 'ready', data: update(existing?.data as never) });
    },
    clear() {
      entries.clear();
      inflight.clear();
    },
  };
}

const LOADING: QueryEntry<never> = { status: 'loading' };

/**
 * `keepPrevious`: while a new key loads (say, after adding a competitor), keep
 * showing the last data instead of blanking the section.
 */
export function useCachedQuery<T>(cache: QueryCache, key: string | null, load: () => Promise<T>, { keepPrevious = false } = {}) {
  const previous = useRef<T | undefined>(undefined);
  const entry = useSyncExternalStore(
    useCallback((listener) => (key ? cache.subscribe(key, listener) : () => {}), [cache, key]),
    () => (key ? (cache.get<T>(key) ?? LOADING) : LOADING),
  );

  useEffect(() => {
    if (key) void cache.fetch(key, load);
    // `load` is a new closure each render; the key identifies what it loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, key]);

  const reload = useCallback(() => (key ? cache.fetch(key, load, true) : Promise.resolve()), [cache, key, load]);
  const set = useCallback((update: (previous: T | undefined) => T) => key && cache.set<T>(key, update), [cache, key]);
  if (entry.data !== undefined) previous.current = entry.data;
  const data = entry.data ?? (keepPrevious ? previous.current : undefined);
  return { ...entry, data, stale: entry.data === undefined && data !== undefined, reload, set };
}
