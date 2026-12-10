import { COMPLETED_STEP, STEP_SLUGS, type StepNumber } from '../config';
import type { Company } from '../backend/types';

export type Paths = ReturnType<typeof makePaths>;

/** All module URLs, built from the base path the host mounts the module at (e.g. "/app"). */
export function makePaths(basePath: string) {
  const base = basePath.replace(/\/+$/, '');
  return {
    root: base || '/',
    login: `${base}/login`,
    forgot: `${base}/forgot-password`,
    reset: `${base}/reset-password`,
    step: (step: StepNumber) => `${base}/onboarding/${STEP_SLUGS[step - 1]}`,
    done: `${base}/onboarding/done`,
    dashboard: `${base}/dashboard`,
  };
}

/** Where a signed-in user should land: the step they reached, or the dashboard once finished. */
export function resumePath(paths: Paths, company: Company | null): string {
  const step = company?.onboarding_step ?? 1;
  if (step >= COMPLETED_STEP) return paths.dashboard;
  return paths.step(Math.min(Math.max(step, 1), 3) as StepNumber);
}

export function stepFromPathname(paths: Paths, pathname: string): StepNumber | null {
  for (const step of [1, 2, 3] as const) {
    if (pathname === paths.step(step)) return step;
  }
  return null;
}
