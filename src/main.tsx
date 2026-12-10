import './app/storage-fallback';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router';
import { OnboardingModule } from './onboarding';
import { DashboardModule } from './dashboard';
import { LandingPage } from './site/LandingPage';
import { createBackendFromEnv } from './app/backend';
import './app/host.css';

/*
 * The host app. Everything product-related lives in src/onboarding and
 * src/dashboard; this file only provides a router and the backends. A company
 * website would do the same, e.g.
 *   <Route path="/app/*" element={<OnboardingModule basePath="/app" backend={…} dashboard={<DashboardModule backend={…} />} />} />
 */
const result = createBackendFromEnv();

/** VITE_ROUTER=memory keeps the route in memory instead of the address bar (hosted previews). */
const Router = import.meta.env.VITE_ROUTER === 'memory' ? MemoryRouter : BrowserRouter;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {result.backends ? (
      <Router>
        <Routes>
          <Route index element={<LandingPage backend={result.backends.onboarding} />} />
          <Route
            path="/*"
            element={<OnboardingModule backend={result.backends.onboarding} dashboard={<DashboardModule backend={result.backends.dashboard} />} />}
          />
        </Routes>
      </Router>
    ) : (
      // Developer-facing only: shown when a production build has no backend configured.
      <pre className="host-config-error">{result.error}</pre>
    )}
  </StrictMode>,
);
