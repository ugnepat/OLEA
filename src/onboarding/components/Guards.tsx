import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { RefreshCw } from 'lucide-react';
import { resumePath } from '../state/paths';
import { useOnboarding } from '../state/OnboardingContext';
import { Button } from './Button';
import { FullPageLoader } from './Chrome';

function LoadError() {
  const { t, reloadCompany } = useOnboarding();
  return (
    <div className="ob-load-error" role="alert">
      <h1 className="ob-title">{t.loadError.title}</h1>
      <p className="ob-subtitle">{t.loadError.body}</p>
      <Button variant="secondary" onClick={reloadCompany} icon={<RefreshCw aria-hidden="true" />}>
        {t.common.tryAgain}
      </Button>
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { ready, user, companyStatus, paths } = useOnboarding();
  if (!ready) return <FullPageLoader />;
  if (!user) return <Navigate to={paths.login} replace />;
  if (companyStatus === 'error') return <LoadError />;
  return <>{children}</>;
}

/** Steps up to the furthest one reached are open (so Back works); later ones redirect. */
export function RequireStep({ step, children }: { step: number; children: ReactNode }) {
  const { company, paths } = useOnboarding();
  if (step > (company?.onboarding_step ?? 1)) return <Navigate to={resumePath(paths, company)} replace />;
  return <>{children}</>;
}

/** "/" and "/onboarding": send people to the right place. */
export function ResumeRedirect() {
  const { ready, user, company, paths } = useOnboarding();
  if (!ready) return <FullPageLoader />;
  return <Navigate to={user ? resumePath(paths, company) : paths.login} replace />;
}
