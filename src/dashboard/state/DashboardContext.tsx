import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Company, DashboardBackend, IndustryId } from '../backend/types';
import { useOnboarding, type OnboardingPaths, type Strings } from '../shared';
import { dashboardDictionaries, type DashboardStrings } from '../strings';
import { createQueryCache, useCachedQuery, type QueryCache } from './query';

export const TAB_SLUGS = ['competitor-spy', 'hook-feed', 'lemonade', 'mentors'] as const;
export type TabSlug = (typeof TAB_SLUGS)[number];
export const isTabSlug = (value: string | undefined | null): value is TabSlug => TAB_SLUGS.includes(value as TabSlug);

export interface Toast {
  id: number;
  message: string;
  tone: 'neutral' | 'error';
  action?: { label: string; onClick: () => void };
}

export interface Formatters {
  /** "Mon 7 Dec" */
  day(iso: string | Date): string;
  /** "Mon 7 Dec 2026" */
  longDay(iso: string | Date): string;
  /** "18:30" */
  time(iso: string | Date): string;
  /** A UTC week key ("2026-12-07") as "7 Dec". */
  week(key: string): string;
  number(n: number, digits?: number): string;
}

interface DashboardContextValue {
  backend: DashboardBackend;
  t: DashboardStrings;
  /** Onboarding strings, for shared labels such as industry names. */
  ot: Strings;
  company: Company;
  userId: string;
  paths: OnboardingPaths & { tab: (slug: TabSlug) => string; profile: string };
  cache: QueryCache;
  fmt: Formatters;
  industryLabel: (id: IndustryId) => string;
  /** Fixed when the dashboard opens, so lists don't reshuffle while you use them. */
  now: Date;
  toasts: Toast[];
  notify: (message: string, options?: Partial<Omit<Toast, 'id' | 'message'>>) => void;
  dismissToast: (id: number) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used inside <DashboardModule>.');
  return ctx;
}

/** Cached backend read, scoped to the signed-in company. */
export function useDashboardQuery<T>(key: string | null, load: () => Promise<T>, options?: { keepPrevious?: boolean }) {
  const { cache, company } = useDashboard();
  // updated_at is part of the key: editing the profile (industries, Instagram) refetches everything.
  return useCachedQuery(cache, key ? `${company.id}:${company.updated_at}:${key}` : null, load, options);
}

export function DashboardProvider({ backend, company, children }: { backend: DashboardBackend; company: Company; children: ReactNode }) {
  const { t: ot, locale, paths, user } = useOnboarding();
  const t = dashboardDictionaries[locale];
  const cache = useMemo(() => createQueryCache(), []);
  const [now] = useState(() => new Date());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const fmt = useMemo<Formatters>(() => {
    const day = new Intl.DateTimeFormat(t.dateLocale, { weekday: 'short', day: 'numeric', month: 'short' });
    const longDay = new Intl.DateTimeFormat(t.dateLocale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const time = new Intl.DateTimeFormat(t.dateLocale, { hour: '2-digit', minute: '2-digit' });
    const week = new Intl.DateTimeFormat(t.dateLocale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const toDate = (value: string | Date) => (typeof value === 'string' ? new Date(value) : value);
    return {
      day: (v) => day.format(toDate(v)),
      longDay: (v) => longDay.format(toDate(v)),
      time: (v) => time.format(toDate(v)),
      week: (key) => week.format(new Date(`${key}T00:00:00Z`)),
      number: (n, digits = 0) => n.toLocaleString(t.dateLocale, { maximumFractionDigits: digits, minimumFractionDigits: digits }),
    };
  }, [t.dateLocale]);

  const industryLabel = useCallback(
    (id: IndustryId) => (id === 'other' && company.other_industry?.trim() ? company.other_industry.trim() : ot.industry.options[id]),
    [company.other_industry, ot],
  );

  const dismissToast = useCallback((id: number) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);
  const notify = useCallback<DashboardContextValue['notify']>((message, options) => {
    const id = ++toastId.current;
    // Newest last; at most three on screen.
    setToasts((list) => [...list.slice(-2), { id, message, tone: options?.tone ?? 'neutral', action: options?.action }]);
  }, []);

  const value = useMemo<DashboardContextValue>(
    () => ({
      backend,
      t,
      ot,
      company,
      userId: user?.id ?? '',
      paths: {
        ...paths,
        tab: (slug: TabSlug) => `${paths.dashboard}/${slug}`,
        profile: `${paths.dashboard}/profile`,
      },
      cache,
      fmt,
      industryLabel,
      now,
      toasts,
      notify,
      dismissToast,
    }),
    [backend, t, ot, company, user?.id, paths, cache, fmt, industryLabel, now, toasts, notify, dismissToast],
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}
