import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { BackendError, type AuthUser, type Company, type CompanyPatch, type OnboardingBackend } from '../backend/types';
import { dictionaries, type Locale, type Strings } from '../strings';
import { clearDrafts } from './drafts';
import { makePaths, type Paths } from './paths';

type CompanyStatus = 'loading' | 'ready' | 'error';

interface OnboardingContextValue {
  backend: OnboardingBackend;
  t: Strings;
  locale: Locale;
  paths: Paths;
  /** The initial session check has finished. */
  authResolved: boolean;
  /** Auth is resolved and, for a signed-in user, their company row has loaded. */
  ready: boolean;
  user: AuthUser | null;
  company: Company | null;
  companyStatus: CompanyStatus;
  reloadCompany: () => void;
  saveCompany: (patch: CompanyPatch) => Promise<Company>;
  signOut: () => Promise<void>;
  /** The last onboarding step shown, so the next one can slide in from the right direction. */
  lastStepRef: RefObject<number | null>;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used inside <OnboardingModule>.');
  return ctx;
}

interface ProviderProps {
  backend: OnboardingBackend;
  basePath: string;
  locale: Locale;
  children: ReactNode;
}

export function OnboardingProvider({ backend, basePath, locale, children }: ProviderProps) {
  const t = dictionaries[locale];
  const paths = useMemo(() => makePaths(basePath), [basePath]);
  const lastStepRef = useRef<number | null>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [companyState, setCompanyState] = useState<{ userId: string | null; status: CompanyStatus; company: Company | null }>({
    userId: null,
    status: 'loading',
    company: null,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const apply = (next: AuthUser | null) => {
      if (!active) return;
      setUser((prev) => (prev?.id === next?.id && prev?.email === next?.email ? prev : next));
      setAuthResolved(true);
    };
    backend.getUser().then(apply, () => apply(null));
    const unsubscribe = backend.onAuthChange(apply);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [backend]);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setCompanyState({ userId, status: 'loading', company: null });
    backend.getCompany(userId).then(
      (company) => {
        if (active) setCompanyState({ userId, status: 'ready', company });
      },
      () => {
        if (active) setCompanyState({ userId, status: 'error', company: null });
      },
    );
    return () => {
      active = false;
    };
  }, [backend, userId, reloadKey]);

  // Derived synchronously so a freshly signed-in user never sees another user's (or no) data.
  const companyStatus: CompanyStatus = !userId ? 'ready' : companyState.userId !== userId ? 'loading' : companyState.status;
  const company = userId && companyState.userId === userId ? companyState.company : null;
  const ready = authResolved && companyStatus !== 'loading';

  const saveCompany = useCallback(
    async (patch: CompanyPatch) => {
      if (!userId) throw new BackendError('unknown', 'Not signed in');
      const saved = await backend.saveCompany(userId, patch);
      setCompanyState({ userId, status: 'ready', company: saved });
      return saved;
    },
    [backend, userId],
  );

  const signOut = useCallback(async () => {
    // Unsaved typing stays on a refresh, but not after an explicit log out (shared computers).
    if (userId) clearDrafts(userId);
    await backend.signOut();
    lastStepRef.current = null;
    setUser(null);
  }, [backend, userId]);

  const reloadCompany = useCallback(() => setReloadKey((k) => k + 1), []);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      backend,
      t,
      locale,
      paths,
      authResolved,
      ready,
      user,
      company,
      companyStatus,
      reloadCompany,
      saveCompany,
      signOut,
      lastStepRef,
    }),
    [backend, t, locale, paths, authResolved, ready, user, company, companyStatus, reloadCompany, saveCompany, signOut],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}
