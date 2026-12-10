import { useCallback, useState } from 'react';

/**
 * useState that survives tab switches and refreshes (sessionStorage by default).
 * Used for filters, so coming back to a tab shows what you left.
 */
export function usePersistentState<T>(key: string, initial: T, storage: 'session' | 'local' = 'session') {
  const store = () => (storage === 'session' ? sessionStorage : localStorage);
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = store().getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(previous) : next;
        try {
          store().setItem(key, JSON.stringify(resolved));
        } catch {
          // Private mode or full storage: keep it in memory only.
        }
        return resolved;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, storage],
  );

  return [value, update] as const;
}
