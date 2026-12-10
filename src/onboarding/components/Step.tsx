import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TOTAL_STEPS, type StepNumber } from '../config';
import { useDocumentTitle } from '../lib/hooks';
import { useOnboarding } from '../state/OnboardingContext';
import { Button } from './Button';

/** Lives in the persistent layout, so the bar fills/unfills with a transition between steps. */
export function StepIndicator({ step }: { step: StepNumber }) {
  const { t } = useOnboarding();
  return (
    <div className="ob-progress">
      <p className="ob-progress__label">
        <strong>{t.steps.indicator(step, TOTAL_STEPS)}</strong>
        <span aria-hidden="true">·</span>
        <span>{t.steps.names[step - 1]}</span>
      </p>
      <ol className="ob-progress__track">
        {t.steps.names.map((name, index) => {
          const n = index + 1;
          const state = n < step ? 'complete' : n === step ? 'current' : 'upcoming';
          return (
            <li key={name} className="ob-progress__seg" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="ob-progress__fill" />
              <span className="ob-sr">{name}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

type Direction = 'forward' | 'back' | 'none';

interface StepShellProps {
  step: StepNumber;
  title: string;
  subtitle: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBack?: () => void;
  onSkip?: () => void;
  skipLabel?: string;
  nextLabel?: string;
  saving?: boolean;
  skipping?: boolean;
  saveError?: string | null;
  /** Second column on wide screens (the live preview on step 3). */
  aside?: ReactNode;
  children: ReactNode;
}

export function StepShell({
  step,
  title,
  subtitle,
  onSubmit,
  onBack,
  onSkip,
  skipLabel,
  nextLabel,
  saving = false,
  skipping = false,
  saveError,
  aside,
  children,
}: StepShellProps) {
  const { t, lastStepRef } = useOnboarding();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [direction] = useState<Direction>(() => {
    const previous = lastStepRef.current;
    if (previous == null || previous === step) return 'none';
    return step > previous ? 'forward' : 'back';
  });

  useDocumentTitle(t.pageTitles.step(step, TOTAL_STEPS, t.steps.names[step - 1]));

  useEffect(() => {
    lastStepRef.current = step;
  }, [step, lastStepRef]);

  // After moving between steps, start at the top and move focus to the new heading
  // so screen readers announce the step. Not on first load: that would steal focus.
  useEffect(() => {
    if (direction === 'none') return;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [direction]);

  const busy = saving || skipping;

  return (
    <form className="ob-step" onSubmit={onSubmit} noValidate>
      <div className="ob-step__body" data-direction={direction}>
        <div className="ob-step__header">
          <h1 ref={headingRef} tabIndex={-1} className="ob-title">
            {title}
          </h1>
          <p className="ob-subtitle">{subtitle}</p>
        </div>
        {aside ? (
          <div className="ob-step__grid">
            <div className="ob-step__fields">{children}</div>
            <aside className="ob-step__aside">{aside}</aside>
          </div>
        ) : (
          <div className="ob-step__fields">{children}</div>
        )}
      </div>

      <div className="ob-footer">
        {saveError && (
          <p className="ob-alert ob-footer__error" role="alert">
            {saveError}
          </p>
        )}
        <div className="ob-footer__row">
          {onBack && (
            <Button variant="secondary" onClick={onBack} disabled={busy} icon={<ArrowLeft aria-hidden="true" />}>
              {t.common.back}
            </Button>
          )}
          <div className="ob-footer__end">
            {onSkip && (
              <Button variant="ghost" onClick={onSkip} loading={skipping} disabled={saving}>
                {skipLabel}
              </Button>
            )}
            <Button type="submit" loading={saving} disabled={skipping} iconEnd={<ArrowRight aria-hidden="true" />}>
              {nextLabel ?? t.common.next}
            </Button>
          </div>
        </div>
        <span className="ob-sr" aria-live="polite">
          {busy ? t.common.saving : ''}
        </span>
      </div>
    </form>
  );
}
