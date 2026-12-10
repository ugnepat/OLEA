import { Navigate, Route, Routes } from 'react-router';
import type { DashboardBackend } from './backend/types';
import { DashboardLayout, lastTabKey } from './components/Layout';
import { FullPageLoader, useOnboarding } from './shared';
import { DashboardProvider, isTabSlug, useDashboard } from './state/DashboardContext';
import { ProfileScreen } from './screens/ProfileScreen';
import { CompetitorSpy } from './tabs/CompetitorSpy';
import { HookFeed } from './tabs/HookFeed';
import { Lemonade } from './tabs/Lemonade';
import { MentorMatching } from './tabs/MentorMatching';
import './styles/dashboard.css';
import './styles/olea.css';

export interface DashboardModuleProps {
  /** Data adapter: createLocalDashboardBackend() or createSupabaseDashboardBackend({ client }). */
  backend: DashboardBackend;
}

function LastTabRedirect() {
  const { paths, userId } = useDashboard();
  const saved = userId ? localStorage.getItem(lastTabKey(userId)) : null;
  return <Navigate to={paths.tab(isTabSlug(saved) ? saved : 'competitor-spy')} replace />;
}

/**
 * The main dashboard. Render it through <OnboardingModule dashboard={…} />: it
 * relies on that module for the session, the company profile, routing guards,
 * styles and tokens. Routes, relative to {basePath}/dashboard:
 *
 *   /competitor-spy   /hook-feed   /lemonade   /mentors   /profile
 */
export function DashboardModule({ backend }: DashboardModuleProps) {
  const { company } = useOnboarding();
  if (!company) return <FullPageLoader />;
  return (
    <DashboardProvider backend={backend} company={company}>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<LastTabRedirect />} />
          <Route path="competitor-spy" element={<CompetitorSpy />} />
          <Route path="hook-feed" element={<HookFeed />} />
          <Route path="lemonade" element={<Lemonade />} />
          <Route path="mentors" element={<MentorMatching />} />
          <Route path="profile" element={<ProfileScreen />} />
          <Route path="*" element={<LastTabRedirect />} />
        </Route>
      </Routes>
    </DashboardProvider>
  );
}
