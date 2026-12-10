import type { ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import type { OnboardingBackend } from './backend/types';
import { RequireAuth, RequireStep, ResumeRedirect } from './components/Guards';
import { COMPLETED_STEP } from './config';
import { AuthScreen } from './screens/AuthScreen';
import { BusinessInfoStep } from './screens/BusinessInfoStep';
import { DashboardPlaceholder, DoneScreen, OnboardingLayout } from './screens/FinishScreens';
import { IndustryStep } from './screens/IndustryStep';
import { ForgotPasswordScreen, ResetPasswordScreen } from './screens/PasswordScreens';
import { ProfileStep } from './screens/ProfileStep';
import { OnboardingProvider } from './state/OnboardingContext';
import type { Locale } from './strings';
import './styles/tokens.css';
import './styles/onboarding.css';
import './styles/olea.css';

export interface OnboardingModuleProps {
  /** Auth + database + storage adapter, e.g. createSupabaseBackend({ url, key }). */
  backend: OnboardingBackend;
  /**
   * The path this module is mounted at, matching the parent route.
   * <Route path="/app/*" element={<OnboardingModule basePath="/app" … />} />
   */
  basePath?: string;
  locale?: Locale;
  /**
   * What to show at {basePath}/dashboard/* once onboarding is complete, e.g.
   * <DashboardModule backend={…} />. Without it, a "Coming next" placeholder.
   */
  dashboard?: ReactNode;
}

/**
 * Login, sign-up and company onboarding as one drop-in unit. Renders its own
 * <Routes>, so it must sit inside the host's router, under a splat ("/*") route.
 *
 *   {basePath}/login                      sign up / log in
 *   {basePath}/forgot-password            request a reset email
 *   {basePath}/reset-password             set a new password (link target)
 *   {basePath}/onboarding/industry        step 1
 *   {basePath}/onboarding/business-info   step 2
 *   {basePath}/onboarding/profile         step 3
 *   {basePath}/onboarding/done            confirmation
 *   {basePath}/dashboard/*                the `dashboard` element (or a placeholder)
 */
export function OnboardingModule({ backend, basePath = '', locale = 'en', dashboard }: OnboardingModuleProps) {
  return (
    <div className="ob-root" lang={locale}>
      <OnboardingProvider backend={backend} basePath={basePath} locale={locale}>
        <Routes>
          <Route index element={<ResumeRedirect />} />
          <Route path="login" element={<AuthScreen />} />
          <Route path="forgot-password" element={<ForgotPasswordScreen />} />
          <Route path="reset-password" element={<ResetPasswordScreen />} />
          <Route
            path="onboarding"
            element={
              <RequireAuth>
                <OnboardingLayout />
              </RequireAuth>
            }
          >
            <Route index element={<ResumeRedirect />} />
            <Route path="industry" element={<RequireStep step={1}><IndustryStep /></RequireStep>} />
            <Route path="business-info" element={<RequireStep step={2}><BusinessInfoStep /></RequireStep>} />
            <Route path="profile" element={<RequireStep step={3}><ProfileStep /></RequireStep>} />
            <Route path="done" element={<RequireStep step={COMPLETED_STEP}><DoneScreen /></RequireStep>} />
          </Route>
          <Route
            path="dashboard/*"
            element={
              <RequireAuth>
                <RequireStep step={COMPLETED_STEP}>
                  {dashboard ?? <DashboardPlaceholder />}
                </RequireStep>
              </RequireAuth>
            }
          />
          <Route path="*" element={<ResumeRedirect />} />
        </Routes>
      </OnboardingProvider>
    </div>
  );
}
