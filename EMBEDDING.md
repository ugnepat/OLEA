# Embedding the login, onboarding and dashboard in the company website

The modules in `src/onboarding/` and `src/dashboard/` were built to move without rework:

- **Own routes:** it renders its own `<Routes>` under whatever path you mount it at.
- **Own styles:** every class starts with `ob-` (onboarding) or `db-` (dashboard), and every
  token is scoped to `.ob-root`, so they neither leak into nor inherit from the site's CSS
  (beyond the base font size). The dashboard reuses the onboarding tokens, so changing
  `--ob-accent` restyles both. The OLEA theme is dark and paints its own background (a fixed
  layer behind `.ob-root`), so it looks the same whatever the host page's colours are.
- **Own text:** everything is in each module's `strings.ts`.
- **No environment coupling:** the modules never read env vars. The host passes in backends.

The dashboard is not a separate app: it renders **inside** `OnboardingModule`, through the
`dashboard` prop, at `{basePath}/dashboard/*`. It uses the onboarding module's session,
company profile, route guards and styles, so a company only reaches it after logging in and
finishing onboarding. Without the `dashboard` prop, that route shows a "Coming next"
placeholder.

Copy both folders (plus the dependencies `react`, `react-dom`, `react-router`,
`@supabase/supabase-js` and `lucide-react`), then pick the option that matches the site.

## Option A: the website is a React app (Vite, Next.js, Remix…)

Mount it under a splat route and tell it the base path. Create **one** Supabase client and
give it to both backends, so they share the signed-in session:

```tsx
import { OnboardingModule, createSupabaseBackend, createSupabaseClient } from './onboarding';
import { DashboardModule, createSupabaseDashboardBackend } from './dashboard';

// Create once, outside components.
const client = createSupabaseClient(
  import.meta.env.VITE_SUPABASE_URL,             // Next.js: process.env.NEXT_PUBLIC_SUPABASE_URL
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, // Next.js: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);
const backend = createSupabaseBackend({ client });
const dashboardBackend = createSupabaseDashboardBackend({ client }); // sampleFallback: true by default

<Route
  path="/app/*"
  element={<OnboardingModule backend={backend} basePath="/app" dashboard={<DashboardModule backend={dashboardBackend} />} />}
/>
```

The founder now uses `/app/login`, `/app/onboarding/industry`, … and
`/app/dashboard/competitor-spy`, `/app/dashboard/hook-feed`, `/app/dashboard/lemonade`,
`/app/dashboard/mentors` and `/app/dashboard/profile`. `/app/dashboard` opens the last tab
the user had open.

`createSupabaseBackend({ url, key })` still works for the onboarding alone; pass `client`
when the dashboard is used too. For demo mode, use `createLocalBackend()` and
`createLocalDashboardBackend()` together.

- **Next.js App Router:** the module is client-side. Put it in a `'use client'` component,
  rendered from a catch-all page such as `app/app/[[...slug]]/page.tsx`, and wrap it in
  `<BrowserRouter>`, as `mount.tsx` does.
- **Using a different dashboard:** pass any element as `dashboard`; it is rendered at
  `{basePath}/dashboard/*` behind the same login and onboarding guards.

## Option B: the website isn't React (Webflow, WordPress, plain HTML)

Build the module as a script and mount it into an element:

```tsx
import { mountOnboarding, createSupabaseBackend, createSupabaseClient } from './onboarding';
import { DashboardModule, createSupabaseDashboardBackend } from './dashboard';

const client = createSupabaseClient('…url…', '…publishable key…');

mountOnboarding(document.getElementById('onboarding')!, {
  backend: createSupabaseBackend({ client }),
  basePath: '/app',
  dashboard: <DashboardModule backend={createSupabaseDashboardBackend({ client })} />,
});
```

(Save it as a `.tsx` file for the JSX, or use `createElement(DashboardModule, { backend })`.)

The site's server must return the same page for every URL under `/app/` (a rewrite rule), so
that refreshing `/app/onboarding/profile` works.

## Option C: keep it as its own app

Deploy this project as is to a subdomain such as `app.yourcompany.com`, and link the
website's "Get started" and "Log in" buttons to `/login?mode=signup` and `/login?mode=login`.
This needs no code changes.

## Checklist when moving

- [ ] Add the production URL (with `/**`) to Supabase → Authentication → URL Configuration →
      Redirect URLs, and update the Site URL. Confirmation and reset emails link back there.
- [ ] Set the accent colour to the brand colour: `--ob-accent` in `styles/tokens.css`, or
      override `.ob-root { --ob-accent: … }` from the site's CSS.
- [ ] Load the Geist font (the `<link>` in `index.html`) or set `--ob-font` to the site's font.
- [ ] Keep the theme files: `tokens.css`, `onboarding.css` and `olea.css` in each module. The
      landing page (`src/site/`) is optional. If the website has its own home page, link its
      buttons to `/login?mode=signup` and `/login?mode=login` instead.
- [ ] Change `appName` (and the `Brand` mark) to the product name.
- [ ] Remove `createLocalBackend` and `createLocalDashboardBackend` from the build if you don't
      want demo mode reachable.
- [ ] Run `supabase/dashboard.sql` after `supabase/schema.sql`, and schedule the weekly job
      (`jobs/weekly.ts`, see README → Weekly jobs) with the service role key kept server-side.
- [ ] If the site has its own deploy pipeline, move `.github/workflows/weekly-jobs.yml` (or
      an equivalent Monday 05:00 UTC schedule) there.
