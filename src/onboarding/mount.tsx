import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import type { OnboardingBackend } from './backend/types';
import { OnboardingModule } from './OnboardingModule';
import type { Locale } from './strings';

export interface MountOptions {
  backend: OnboardingBackend;
  /** URL prefix the module owns on the host site, e.g. "/app". */
  basePath?: string;
  locale?: Locale;
  /** Optional dashboard element, e.g. <DashboardModule backend={…} />. */
  dashboard?: ReactNode;
}

/**
 * For hosts that aren't React apps (Webflow, WordPress, plain HTML): renders the
 * module, with its own router, into an element. Returns an unmount function.
 * The host server must serve the same page for every URL under basePath.
 */
export function mountOnboarding(element: HTMLElement, { backend, basePath = '', locale = 'en', dashboard }: MountOptions) {
  const root = createRoot(element);
  root.render(
    <StrictMode>
      <BrowserRouter basename={basePath || undefined}>
        <Routes>
          <Route path="/*" element={<OnboardingModule backend={backend} locale={locale} dashboard={dashboard} />} />
        </Routes>
      </BrowserRouter>
    </StrictMode>,
  );
  return () => root.unmount();
}
