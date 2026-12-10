import { createLocalBackend, createSupabaseBackend, createSupabaseClient, type OnboardingBackend } from '../onboarding';
import { createLocalDashboardBackend, createSupabaseDashboardBackend, type DashboardBackend } from '../dashboard';

export interface Backends {
  /** Auth, company profile and image uploads. */
  onboarding: OnboardingBackend;
  /** Competitors, digests, hooks, events and mentors. */
  dashboard: DashboardBackend;
}

type BackendResult = { backends: Backends; error?: undefined } | { backends?: undefined; error: string };

function local(): Backends {
  return { onboarding: createLocalBackend(), dashboard: createLocalDashboardBackend() };
}

/**
 * Reads keys from environment variables (never hard-coded). This file is the only
 * Vite-specific part: in Next.js, read process.env.NEXT_PUBLIC_* here instead.
 * Both modules share one Supabase client, so they share the signed-in session.
 */
export function createBackendFromEnv(): BackendResult {
  const env = import.meta.env;
  const url = env.VITE_SUPABASE_URL?.trim();
  const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY)?.trim();

  if (env.VITE_BACKEND === 'local') return { backends: local() };
  if (url && key) {
    const client = createSupabaseClient(url, key);
    return {
      backends: {
        onboarding: createSupabaseBackend({ client, bucket: env.VITE_SUPABASE_BUCKET || undefined }),
        dashboard: createSupabaseDashboardBackend({ client, sampleFallback: env.VITE_SAMPLE_FALLBACK !== 'false' }),
      },
    };
  }

  if (env.DEV) {
    console.info('[app] No Supabase keys found, so running in local demo mode (data stays in this browser). See README.md.');
    return { backends: local() };
  }
  return {
    error: [
      'This build has no backend configured. Add one environment variable on your host, then redeploy:',
      '',
      '  Demo mode (data stays in each visitor’s browser):  VITE_BACKEND = local',
      '  Real accounts:  VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY',
      '',
      'See README.md → Deploy to Vercel / Deploy to Netlify.',
    ].join('\n'),
  };
}
