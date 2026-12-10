import type { ReactNode } from 'react';
import type { BackendErrorCode } from '../backend/types';
import { Brand, DemoBadge } from '../components/Chrome';
import { LIMITS } from '../config';
import type { Strings } from '../strings';
import { useOnboarding } from '../state/OnboardingContext';

/** Split layout on desktop (context panel + form), single column on mobile. */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useOnboarding();
  return (
    <div className="ob-auth">
      <aside className="ob-auth__aside">
        <Brand />
        <div>
          <h2 className="ob-aside__title">{t.auth.asideTitle}</h2>
          <p className="ob-aside__body">{t.auth.asideBody}</p>
          <ol className="ob-aside__steps">
            {t.auth.asideSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
        <p className="ob-aside__foot">{t.auth.asideFootnote}</p>
      </aside>
      <main className="ob-auth__main">
        <div className="ob-auth__panel">
          <div className="ob-auth__top">
            <Brand />
            <DemoBadge />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

export function authErrorMessage(t: Strings, code: BackendErrorCode): string {
  switch (code) {
    case 'invalid_credentials':
      return t.errors.invalidCredentials;
    case 'email_taken':
      return t.errors.emailTaken;
    case 'weak_password':
      return t.errors.passwordWeak(LIMITS.passwordMin);
    case 'email_not_confirmed':
      return t.errors.emailNotConfirmed;
    case 'rate_limited':
      return t.errors.rateLimited;
    case 'network':
      return t.errors.network;
    default:
      return t.errors.unknown;
  }
}

export function emailErrorMessage(t: Strings, problem: 'required' | 'invalid' | null): string | null {
  if (problem === 'required') return t.errors.emailRequired;
  if (problem === 'invalid') return t.errors.emailInvalid;
  return null;
}
