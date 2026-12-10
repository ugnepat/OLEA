import { useEffect, useState } from 'react';
import { FlaskConical, LogOut } from 'lucide-react';
import { useOnboarding } from '../state/OnboardingContext';
import { Button, Spinner } from './Button';

export function Brand() {
  const { t } = useOnboarding();
  return (
    <span className="ob-brand">
      <span className="ob-brand__mark" aria-hidden="true" />
      {t.appName}
    </span>
  );
}

/** Visible only when running on the local demo backend, so nobody mistakes it for production. */
export function DemoBadge() {
  const { t, backend } = useOnboarding();
  if (backend.mode !== 'local') return null;
  return (
    <span className="ob-demo" title={t.demo.tooltip}>
      <FlaskConical aria-hidden="true" />
      <span className="ob-demo__label">{t.demo.badge}</span>
    </span>
  );
}

export function AppHeader() {
  const { t, user, signOut } = useOnboarding();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="ob-header">
      <div className="ob-header__inner">
        <Brand />
        <div className="ob-header__end">
          <DemoBadge />
          {user && (
            <Button variant="ghost" size="sm" loading={signingOut} onClick={handleSignOut} icon={<LogOut aria-hidden="true" />}>
              {t.common.logOut}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

/** Shows nothing for the first 400ms: fast loads shouldn't flash a spinner. */
export function FullPageLoader() {
  const { t } = useOnboarding();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 400);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="ob-loader" role="status">
      {visible && (
        <span className="ob-loader__spinner">
          <Spinner />
          <span className="ob-sr">{t.common.loading}</span>
        </span>
      )}
    </div>
  );
}
