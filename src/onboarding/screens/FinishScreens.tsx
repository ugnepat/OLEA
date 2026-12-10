import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { ArrowRight, PencilLine } from 'lucide-react';
import { ButtonContent, buttonClass } from '../components/Button';
import { AppHeader } from '../components/Chrome';
import { ProfilePreview } from '../components/ProfilePreview';
import { StepIndicator } from '../components/Step';
import type { Company } from '../backend/types';
import { useDocumentTitle } from '../lib/hooks';
import { stepFromPathname } from '../state/paths';
import { useOnboarding } from '../state/OnboardingContext';

/** Persistent frame for steps 1–3 and the confirmation: header + step indicator stay put. */
export function OnboardingLayout() {
  const { paths } = useOnboarding();
  const { pathname } = useLocation();
  const step = stepFromPathname(paths, pathname);
  return (
    <div className="ob-app">
      <AppHeader />
      <main className="ob-main" data-wide={step === 3 || undefined}>
        {step && <StepIndicator step={step} />}
        <Outlet />
      </main>
    </div>
  );
}

function SavedProfile({ company }: { company: Company | null }) {
  return (
    <ProfilePreview
      name={company?.name ?? ''}
      description={company?.description ?? ''}
      problem={company?.biggest_problem ?? ''}
      pictureUrl={company?.profile_picture_url ?? null}
      industries={company?.industries ?? []}
      otherIndustry={company?.other_industry}
      website={company?.website_url}
      instagram={company?.instagram_handle}
    />
  );
}

export function DoneScreen() {
  const { t, company, paths, lastStepRef } = useOnboarding();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useDocumentTitle(t.pageTitles.done);

  useEffect(() => {
    lastStepRef.current = null;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [lastStepRef]);

  return (
    <section className="ob-done">
      <span className="ob-done__badge" aria-hidden="true">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div className="ob-done__text">
        <h1 ref={headingRef} tabIndex={-1} className="ob-title">
          {t.done.title}
        </h1>
        <p className="ob-subtitle">{t.done.body}</p>
      </div>
      <SavedProfile company={company} />
      <Link className={`${buttonClass('primary', 'lg', true)} ob-done__cta`} to={paths.dashboard}>
        <ButtonContent iconEnd={<ArrowRight aria-hidden="true" />}>{t.done.continue}</ButtonContent>
      </Link>
    </section>
  );
}

/** Placeholder until the marketing tools exist. */
export function DashboardPlaceholder() {
  const { t, company, paths } = useOnboarding();
  useDocumentTitle(t.pageTitles.dashboard);
  return (
    <div className="ob-app">
      <AppHeader />
      <main className="ob-main ob-dashboard" data-wide>
        <div className="ob-dashboard__intro">
          <span className="ob-eyebrow">{t.dashboard.eyebrow}</span>
          <h1 className="ob-title">{t.dashboard.title}</h1>
          <p className="ob-subtitle">{t.dashboard.body(company?.name ?? null)}</p>
        </div>
        <section className="ob-dashboard__profile" aria-labelledby="ob-dashboard-profile">
          <h2 id="ob-dashboard-profile" className="ob-section-label">
            {t.dashboard.profileHeading}
          </h2>
          <SavedProfile company={company} />
          <Link className={`${buttonClass('secondary', 'sm')} ob-dashboard__edit`} to={paths.step(3)}>
            <ButtonContent icon={<PencilLine aria-hidden="true" />}>{t.dashboard.editProfile}</ButtonContent>
          </Link>
        </section>
      </main>
    </div>
  );
}
