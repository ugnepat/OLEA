import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { useOnboarding } from './OnboardingContext';

/**
 * Unsaved field values for the current step, kept in localStorage so a refresh
 * mid-step doesn't lose what the founder typed. Saved data always comes from the
 * database; a draft is cleared as soon as its step is saved.
 */
const PREFIX = 'ob-draft:';
const draftKey = (userId: string, step: string) => `${PREFIX}${userId}:${step}`;

export function clearDrafts(userId: string) {
  try {
    const prefix = `${PREFIX}${userId}:`;
    Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    /* storage unavailable: nothing to clear */
  }
}

export function useDraft<T extends object>(step: string, initial: () => T) {
  const { user } = useOnboarding();
  const storageKey = draftKey(user?.id ?? 'anonymous', step);
  const dirty = useRef(false);

  const [value, setValue] = useState<T>(() => {
    const base = initial();
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        dirty.current = true;
        return { ...base, ...(JSON.parse(raw) as Partial<T>) };
      }
    } catch {
      /* corrupt or unavailable: fall back to saved values */
    }
    return base;
  });

  useEffect(() => {
    if (!dirty.current) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* quota or private mode: drafts are a nicety, not a requirement */
    }
  }, [storageKey, value]);

  const update = useCallback((action: SetStateAction<T>) => {
    dirty.current = true;
    setValue(action);
  }, []);

  const clear = useCallback(() => {
    dirty.current = false;
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  return [value, update, clear] as const;
}
