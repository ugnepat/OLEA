import { useEffect, useState } from 'react';
import { useHref } from 'react-router';
import { useOnboarding } from '../state/OnboardingContext';

export function useDocumentTitle(title: string) {
  const { t } = useOnboarding();
  useEffect(() => {
    document.title = `${title} · ${t.appName}`;
  }, [title, t.appName]);
}

/**
 * A preview URL for a local file. Created and revoked inside an effect so it
 * survives React StrictMode's double-mount in development.
 */
export function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url;
}

/** Absolute URL for a module path, including any router basename (needed for email links). */
export function useAbsoluteUrl(path: string): string {
  const href = useHref(path);
  // location.href, not origin: in a sandboxed frame origin is the string "null".
  return new URL(href, window.location.href).href;
}

export const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' ');
