# OLEA: marketing assistant for young companies

OLEA is a marketing assistant for young companies: a public landing page, sign up / log in, a three-step onboarding
(industry → existing business info → company profile), then a dashboard with four tabs:

- **Competitor Spy:** track 3–5 competitors and compare their social media strategy with yours.
- **Hook Feed:** a weekly, industry-filtered digest of marketing news, each story turned into
  three free marketing ideas on request.
- **Lemonade:** business events near you and online, with a "Prepare" checklist and pitch.
- **Mentor Matching:** mentors from larger companies in your industry, with session requests.

There are two self-contained modules, [`src/onboarding/`](src/onboarding/) and
[`src/dashboard/`](src/dashboard/), each with its own routes, styles, strings and backend
adapter, so they can be moved into the company website later (see [EMBEDDING.md](EMBEDDING.md)).
A weekly job in [`jobs/`](jobs/) fills the dashboard's shared data.

> **Live or mocked?** No live third-party source is connected yet. Competitor analysis,
> news and events are **sample data**, and mentors are **example data**, each labelled in the
> UI. See [Data sources](#data-sources-live-or-mocked) and [DATA-SOURCES.md](DATA-SOURCES.md).

- **Look:** dark navy with soft blue light, frosted-glass cards and pill buttons, Geist type.
  See [Theme](#theme-olea).
- **Stack:** React 19, React Router, TypeScript, Vite, Supabase (auth, Postgres, storage)
- **No keys yet?** It runs in a local **demo mode** (data stays in your browser), so you can
  click through the whole flow before setting up Supabase.

---

## Quick start (demo mode, about 1 minute)

Requires Node.js 22.18 or newer (the weekly job runs `.ts` files directly with Node).

```bash
npm install
npm run dev
```

Open http://localhost:5173. With no Supabase keys, the app uses the local demo backend and
shows a **Demo mode** badge. A test account and profile are in
[`demo-account.example.json`](demo-account.example.json): sign up with it, go through the
three steps, and you land on the dashboard. The demo backend also does the weekly job's work
in the browser (digests for this week and three past weeks, sample analysis). Accounts, profiles and images are stored in this browser
(IndexedDB) only. In demo mode, "Forgot password" shows the reset link on screen instead of
emailing it.

---

## Set up Supabase (real accounts and data)

1. **Create a project** at [supabase.com](https://supabase.com) (the free tier is fine).
2. **Create the tables, security rules and storage bucket.** In the dashboard, open
   **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql),
   and click **Run**. Then do the same with [`supabase/dashboard.sql`](supabase/dashboard.sql)
   (it needs the `companies` table from the first script). Both scripts are safe to re-run.
3. **Configure Auth** (Authentication → Sign In / Providers → Email, and Authentication → URL
   Configuration):
   - **Minimum password length:** set to `8` to match the app's rule (8+ characters, a
     letter and a number).
   - **Confirm email:** on or off, both are supported.
     - *On* (recommended for production): after sign-up the founder sees "Check your inbox",
       and the link signs them in and lands them on step 1.
     - *Off* (fastest for local testing): sign-up goes straight to step 1.
   - **Site URL:** `http://localhost:5173` for local development (your real domain later).
   - **Redirect URLs:** add `http://localhost:5173/**` (and later your production URL with
     `/**`). Confirmation and password-reset links only work for allowed URLs.
4. **Add your keys.** Copy `.env.example` to `.env.local` and fill in the values from
   **Project Settings → API**:

   ```bash
   cp .env.example .env.local
   ```

5. **Restart** `npm run dev`. The Demo mode badge disappears once the app is talking to
   Supabase.
6. **Fill the shared data** (mentors, news, events, digests, insights) by running the weekly
   job once, then schedule it. See [Weekly jobs](#weekly-jobs).

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Project URL, e.g. `https://abcd1234.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable key (`sb_publishable_…`). `VITE_SUPABASE_ANON_KEY` (the legacy anon key) also works. |
| `VITE_SUPABASE_BUCKET` | No | Storage bucket for images. Defaults to `company-assets`, which the schema creates. |
| `VITE_BACKEND` | No | Set to `local` to force demo mode even when keys are present. |
| `VITE_SAMPLE_FALLBACK` | No | Dashboard. Default `true`: until the weekly job has run for a company this week, the browser fills the missing digest and competitor insights with the same sample logic the job uses (it writes nothing). Set `false` once a live provider fills `competitor_insights`. |

**Server-only variables** for the weekly job (`jobs/weekly.ts`). Set them in the job's
environment or as GitHub Actions secrets, **never with a `VITE_` prefix** (the job refuses to
start if it sees a `VITE_` variable that looks like a secret):

| Variable | Required | Description |
| --- | --- | --- |
| `SUPABASE_URL` | Yes, unless `--dry-run` | Same project URL as above. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes, unless `--dry-run` | The `service_role` / secret key. It bypasses row level security, so keep it on the server. |
| `NEWS_SOURCE` | No | `sample` (default) or `manual`. |
| `NEWS_MANUAL_FILE` | With `manual` | Path to a JSON file of hand-curated stories, like [`jobs/data/news.example.json`](jobs/data/news.example.json). |
| `EVENTS_SOURCE` | No | `sample` (default) or `curated`. |
| `EVENTS_CURATED_FILE` | With `curated` | Path to a JSON file of events checked by the team, like [`jobs/data/events.example.json`](jobs/data/events.example.json). |

Keys are read from the environment only and are never hard-coded. Never put the
`service_role` / secret key in these variables: anything prefixed `VITE_` is bundled into the
browser. The publishable key is safe to expose because row-level security (in
`schema.sql`) limits each founder to their own data.

A production build (`npm run build`) without Supabase keys shows a configuration error
instead of silently falling back to demo mode.

---

## Deploy to Vercel

[`vercel.json`](vercel.json) is already set up: Vite build, output in `dist`, and every route
falls back to `index.html`, so links like `/login` and `/dashboard/hook-feed` work on refresh.

1. On [vercel.com](https://vercel.com), click **Add New… → Project** and import this GitHub
   repository. Leave the build settings as detected.
2. Under **Environment Variables**, add one of these, then click **Deploy**:
   - **Demo mode** (no Supabase yet): `VITE_BACKEND` = `local`. Each visitor's data stays in
     their own browser.
   - **Real accounts:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Then add the
     Vercel address (for example `https://olea.vercel.app/**`) to Supabase → Authentication →
     URL Configuration → Redirect URLs, and set it as the Site URL.

   A production build with neither shows a configuration message instead of the app, so
   demo mode is never switched on by accident.
3. Every push to `main` redeploys. Variables are read at build time, so after changing one,
   redeploy (**Deployments → ⋯ → Redeploy**).

Never add `SUPABASE_SERVICE_ROLE_KEY` to Vercel: it belongs only to the weekly job.

---

## Deploy to Netlify

[`netlify.toml`](netlify.toml) sets the build (`npm run build`, output in `dist`, Node 22), and
[`public/_redirects`](public/_redirects) sends every route to `index.html`, so links like
`/login` work on refresh. There are two ways to publish.

**A. From GitHub (recommended: every push redeploys)**

1. On [app.netlify.com](https://app.netlify.com), sign up or log in with GitHub.
2. Click **Add new site → Import an existing project → GitHub**, and pick this repository.
   If it isn't listed, click **Configure the Netlify app on GitHub** and give it access.
3. Leave the build settings as filled in from `netlify.toml`.
4. Click **Add environment variables** and add one of these, then click **Deploy**:
   - **Demo mode** (no Supabase yet): `VITE_BACKEND` = `local`.
   - **Real accounts:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Then add the
     Netlify address (for example `https://olea.netlify.app/**`) to Supabase → Authentication →
     URL Configuration → Redirect URLs, and set it as the Site URL.
5. Rename the site under **Site configuration → Change site name** (the address becomes
   `your-name.netlify.app`).

Variables are read at build time. After adding or changing one, redeploy: **Deploys → Trigger
deploy → Deploy site**.

**B. Drag and drop (no GitHub, demo mode)**

1. On your computer, in the project folder: `npm install`, then `npm run build:demo`
   (a production build in demo mode, set by `.env.demo`).
2. Open [app.netlify.com/drop](https://app.netlify.com/drop) and drag the `dist` folder onto
   the page.

This site doesn't update itself: repeat both steps to publish changes.

Never add `SUPABASE_SERVICE_ROLE_KEY` to Netlify: it belongs only to the weekly job.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server at http://localhost:5173 |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests: onboarding rules, dashboard logic (relevance, competitors, events, mentors, ideas, dates, social handles), the demo backend's competitor limit, and the weekly job |
| `npm run typecheck` | TypeScript only (the app, then `jobs/` with Node types) |
| `npm run build:demo` | Production build in demo mode (`.env.demo`), for hosting without Supabase |
| `npm run build:demo-page` | One self-contained HTML file in demo mode (`dist-demo/olea-demo.html`) that can be hosted anywhere, even in a sandboxed frame. Data stays in the viewer's browser, or in memory where storage is blocked. |
| `npm run jobs:weekly` | Run the weekly job against Supabase (needs the server-only variables) |
| `npm run jobs:weekly:dry` | Run the weekly job in memory with an example company. Writes nothing, needs no keys. |

When deploying `dist/` as a single-page app, configure the host to serve `index.html` for
every route (e.g. `/onboarding/profile`).

---

## How it works

### Flow and routes

| Route | Screen |
| --- | --- |
| `/` | Landing page: what OLEA does, a dashboard preview with sample data, Get started / Log in (Open dashboard when signed in) |
| `/login` | Sign up / Log in toggle (`?mode=signup` or `?mode=login`) |
| `/forgot-password`, `/reset-password` | Request a reset email; set a new password from the link |
| `/onboarding/industry` | Step 1: industry cards (multi-select, "Other" asks for free text) |
| `/onboarding/business-info` | Step 2: website, Instagram, logo (all optional, "Skip for now") |
| `/onboarding/profile` | Step 3: name, profile picture, description, biggest problem, live preview |
| `/onboarding/done` | Confirmation, with a Continue button |
| `/dashboard` | Opens the last tab used (remembered per user), or Competitor Spy |
| `/dashboard/competitor-spy` | Tab 1: competitors, comparison, insight cards with a suggestion each |
| `/dashboard/hook-feed` | Tab 2: this week's digest, archive by week, Saved hooks |
| `/dashboard/lemonade` | Tab 3: events with filters, "Prepare" checklist, your upcoming events |
| `/dashboard/mentors` | Tab 4: mentor cards with match score, filters, session request form |
| `/dashboard/profile` | Company profile, mentor sessions and the feedback mentors left |

### Saving and resuming

- Each **Next** saves that step to the `companies` row and advances `onboarding_step`
  (1–3 = the step to resume at, 4 = finished). Progress never moves backwards, both in the
  app and via a database trigger.
- After logging in, or opening `/`, founders land on the step they reached, or the dashboard
  once finished. Typing a later step's URL redirects back. Earlier steps stay open, so
  **Back** works.
- **Unsaved typing** on the current step is kept in `localStorage`, so a refresh mid-step
  loses nothing. It's cleared when the step saves, and on **Log out** (in case the computer
  is shared).
- New users always start at step 1. A browser that has logged in before opens on **Log in**
  rather than **Sign up**.

### Validation

- Each step validates before saving. Errors appear next to the field when you leave it or
  press Next, and focus moves to the first problem.
- **Website:** optional. `https://` is added if missing, and the field shows the normalised
  address when you leave it.
- **Instagram:** optional. Accepts `@name`, `name` or a profile URL and stores the bare
  lowercase username (`name`). Post links are rejected with a specific message.
- **Images:** PNG, JPG or SVG, at most 5 MB, checked by type *and* by actually decoding the
  image, so renamed files are caught. Rejected files keep the previous image and explain why
  (e.g. "GIF files aren't supported…", "This file is 6.3 MB…"). The bucket enforces the same
  limits server-side.
- **Length limits** (name 80, description 500, problem 300) count characters the way Postgres
  does, so an emoji is one. Over-limit text isn't cut off silently: the counter turns red and
  Next is blocked. The database has matching `CHECK` constraints.

### Images

Images upload to Supabase Storage when you press Next (no orphaned files if you abandon the
step). Only the public URL is saved, in `logo_url` / `profile_picture_url`. Files go under
`<user id>/`, and storage policies only allow writes to your own folder. The profile picture
defaults to the logo from step 2.

### Data model

- **users** (`public.users`): `id`, `email`, `created_at`. Mirrored from Supabase Auth by a
  trigger. Passwords are handled by Supabase Auth and never touch this table.
- **companies:** `id`, `user_id`, `industries` (text array), `other_industry`, `website_url`,
  `instagram_handle`, `logo_url`, `name`, `profile_picture_url`, `description`,
  `biggest_problem`, `onboarding_step`, `created_at`, `updated_at`.

### Dashboard data model

Defined in [`supabase/dashboard.sql`](supabase/dashboard.sql), mirrored by
[`src/dashboard/backend/types.ts`](src/dashboard/backend/types.ts). Row level security lets a
company read and write only its own rows.

| Table | Written by | Notes |
| --- | --- | --- |
| `competitors` | Company | Instagram required; website, TikTok, LinkedIn optional. `status` accepted/removed (dismissed suggestions are kept as removed so they don't come back), `origin` suggested/manual. A trigger allows at most 5 accepted. |
| `competitor_insights` | Weekly job | One row per company, competitor and week. `competitor_id` null = the company's own account (the "You" column). Posting frequency, engagement, content mix, top posts, topics and hashtags, tone, posting times, suggestion, `source` sample/api. |
| `news_items` | Weekly job | Title, date, link, **our** one-sentence summary (max 280 characters), topic, industry tags, keywords, `import_source` feed/manual/newsletter/sample. Never article text. |
| `digests`, `digest_items` | Weekly job | One digest per company per Monday, with "Week in one minute" summary. Items store rank, relevance score and the reason it was picked, per company. |
| `hooks` | Company | Saved stories and the ideas kept from them, status idea/used/done. |
| `events`, `event_status` | Job / company | Events with city (null = online), price in cents, format, source sample/curated/eventbrite_api/partner_feed. Status interested/going/done per company. |
| `mentors`, `mentor_sessions`, `mentor_feedback` | Job / company / admin | Companies can only request sessions; confirming, completing and writing feedback needs the service key (an admin tool or the mentor's own flow, not built yet). |

A **week** is keyed by its Monday in UTC (`YYYY-MM-DD`). A digest or insight created on a
Monday covers the previous Monday to Sunday.

---

## Weekly jobs

[`jobs/weekly.ts`](jobs/weekly.ts) runs every Monday and, in this order:

1. Upserts the example mentors.
2. Imports news: sample stories, or the manually curated file (validated by
   [`jobs/entries.ts`](jobs/entries.ts): no article-text fields, summaries of at most 280
   characters, https links only).
3. Imports events: sample events, or the curated file (same kind of checks).
4. For each company that finished onboarding, ranks the news published in the week the digest
   covers and stores the 5–10 most relevant stories, grouped by topic in the UI, with the
   reason each was picked. The digest is upserted on `(company_id, week_start)` and its items
   replaced.
5. For each company, writes sample competitor insights for its own account and each accepted
   competitor.

Every row has a stable id, so re-running the job for the same week updates rows instead of
duplicating them.

```bash
node jobs/weekly.ts [--dry-run] [--company <id>] [--week YYYY-MM-DD]
```

- `--dry-run` runs every step against an in-memory store with one example company and prints
  the counts and the digest it would create. It never connects to Supabase.
- `--company <id>` only builds that company's digest and insights (shared tables are still
  refreshed). Useful right after a company signs up.
- `--week` re-runs a past week, or prepares a future one. It must be a Monday.

**Scheduling.** [`.github/workflows/weekly-jobs.yml`](.github/workflows/weekly-jobs.yml)
runs the job on Mondays at 05:00 UTC. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as
repository secrets (Settings → Secrets and variables → Actions), and optionally `NEWS_SOURCE`,
`NEWS_MANUAL_FILE`, `EVENTS_SOURCE` and `EVENTS_CURATED_FILE` as repository variables. It can
also be started by hand (Actions → Weekly jobs → Run workflow), with an optional week and a
dry-run switch. Any other scheduler that can run Node works too.

**Curating news by hand.** Copy `jobs/data/news.example.json`, replace each entry with a
public article (its title, date and link) and a one-sentence summary you wrote yourself, commit
it, and set `NEWS_SOURCE=manual` and `NEWS_MANUAL_FILE` to its path. The job refuses files
with fields such as `text`, `body` or `excerpt`. Events work the same way with
`EVENTS_SOURCE=curated`.

---

## Data sources: live or mocked

| Tab | Data | Status now | Labelled in the UI as | To go live |
| --- | --- | --- | --- | --- |
| Competitor Spy | Competitor suggestions | Mocked: fictional "Example …" brands per industry, handles never linked | Sample data | A licensed social data provider or a curated list |
| Competitor Spy | Analysis (frequency, mix, top posts, tone, times) | Mocked: deterministic sample generator (`source = 'sample'`) | Sample data | Official Instagram/TikTok/LinkedIn APIs or a licensed provider (out of scope for now) |
| Hook Feed | News items | Mocked: sample stories written by us, linking to the Marketing Brew homepage (`import_source = 'sample'`). Manual curation is ready (`'manual'`). | Sample data / Manual | Written permission or a licence from Marketing Brew before any automated collection |
| Hook Feed | Ranking, "Week in one minute", hook ideas | Live logic, run on sample input. Ideas come from templates using the profile. | — | — |
| Lemonade | Events | Mocked: fictional events linking to Eventbrite's Vilnius business listing (`source = 'sample'`). Curated lists are ready (`'curated'`). | Sample data, with last update time | Official Eventbrite API for specific organisers, a partner feed, or a team-curated list |
| Mentor Matching | Mentors | Example data: three fictional mentors | Example data | Recruit real mentors and add them to `mentors` with `example_data = false` |
| Mentor Matching | Sessions and feedback | Live in Supabase (requests). Feedback is written by an admin; demo mode has a "Demo: finish session" button. | — | An admin or mentor tool to confirm sessions and leave feedback |
| Everything else | Accounts, profiles, competitors, hooks, event statuses | Live (Supabase) | — | — |

Details, and why each source needs an agreement first, are in [DATA-SOURCES.md](DATA-SOURCES.md).

---

## Customising

### Theme (OLEA)

The look is set in three layers, so each can change on its own:

| File | What it holds |
| --- | --- |
| [`src/onboarding/styles/tokens.css`](src/onboarding/styles/tokens.css) | Colours, glass, radii and font as `--ob-*` tokens (dark `color-scheme`) |
| [`src/onboarding/styles/olea.css`](src/onboarding/styles/olea.css), [`src/dashboard/styles/olea.css`](src/dashboard/styles/olea.css) | The OLEA layer: the blue light behind every page, glass cards, pill buttons, frosted header, tabs and sticky footer |
| [`src/site/site.css`](src/site/site.css) | Landing page only (classes prefixed `site-`) |

The font is [Geist](https://fonts.google.com/specimen/Geist), loaded from Google Fonts in
`index.html`. Without it the pages fall back to the system sans-serif.

### Accent colour (one line)

In [`src/onboarding/styles/tokens.css`](src/onboarding/styles/tokens.css):

```css
.ob-root {
  --ob-accent: #6ea8ff; /* change this */
}
```

All tints, hovers and focus rings derive from it. The theme is dark, so pick a light accent:
text on it is dark (`--ob-on-accent`, 7.9:1 on the default). Measured against the page
background `#050a14`: accent text 11.9:1, body text 17.8:1, muted text 10.2:1 and subtle text
7.1:1 (5.7:1 on a raised card), so every text colour meets WCAG AA.

### Text and translations

All user-facing text is in [`src/onboarding/strings.ts`](src/onboarding/strings.ts) and
[`src/dashboard/strings.ts`](src/dashboard/strings.ts) (which also holds the templates for hook
ideas, pitches and event checklists). To add Lithuanian to the onboarding:

1. Add `const lt: Strings = { … }` in that file, with the same keys as `en` (TypeScript
   flags any missing key).
2. Add `'lt'` to the `Locale` type and to `dictionaries`.
3. Render `<OnboardingModule locale="lt" … />`.

Strings that depend on a number are functions, so each language can handle its own plural
forms (Lithuanian has three).

### Product name

The product is called OLEA. To rename it, change `appName` in `src/onboarding/strings.ts` and
the landing page text in [`src/site/strings.ts`](src/site/strings.ts) (also `<title>` in
`index.html`). The logo mark, a glowing blue orb drawn in CSS (`.ob-brand__mark`), is used by
`Brand` in `src/onboarding/components/Chrome.tsx` and in `src/site/LandingPage.tsx`.

---

## Accessibility and polish

- Every field has a visible label, errors are linked with `aria-describedby` and announced in
  a live region, and invalid fields get `aria-invalid`.
- Fully keyboard-operable: industry cards are real checkboxes (Space toggles), the logo picker
  is a real file input (Enter opens it), and the password reveal is a toggle button. Focus
  rings are visible, and after each step focus moves to the new heading so screen readers
  announce it.
- Mobile-first: inputs use 16px text (no iOS zoom on focus), Back/Next stick to the bottom
  with safe-area padding, and the main buttons are 44–50px tall (small secondary buttons are
  34px, above the WCAG 2.2 minimum of 24px).
- Motion is short and purposeful: steps slide in from the direction you're moving, and the
  progress bar fills. `prefers-reduced-motion` swaps movement for fades. Hover effects only
  apply to real pointers, not touch.

## Project structure

```
src/
├── main.tsx               Host app: router + backends from env (the only Vite-specific part)
├── app/backend.ts         Reads env vars, picks Supabase or demo backends (one shared client)
├── site/                  Landing page at / (LandingPage.tsx, strings.ts, site.css)
├── dashboard/             ← the dashboard module (classes prefixed db-, reuses ob- tokens)
│   ├── index.ts           Public API
│   ├── DashboardModule.tsx  Routes for the four tabs and the profile page
│   ├── strings.ts         All dashboard text, plus idea / pitch templates
│   ├── backend/           DashboardBackend interface + Supabase and local demo adapters
│   ├── data/              Sample and example data (competitors, news, events, mentors)
│   ├── lib/               Relevance, competitors, events, mentors, ideas, dates (+ unit tests)
│   ├── tabs/, screens/, components/, state/, styles/
└── onboarding/            ← the portable module
    ├── index.ts           Public API (import only from here)
    ├── OnboardingModule.tsx  Routes
    ├── mount.tsx          mountOnboarding() for non-React sites
    ├── strings.ts         All user-facing text
    ├── config.ts          Limits, industries, image rules
    ├── backend/           OnboardingBackend interface + Supabase and local demo adapters
    ├── state/             Context (session, company), paths, drafts
    ├── screens/           Auth, steps 1–3, done, dashboard
    ├── components/        Fields, buttons, image upload, preview card, step shell
    ├── lib/               Validation, normalisation, file checks (+ unit tests)
    └── styles/            tokens.css (accent colour), onboarding.css (scoped, ob- prefix), olea.css (theme)
supabase/schema.sql        Tables, RLS policies, triggers, storage bucket
supabase/dashboard.sql     Dashboard tables, RLS, the 5-competitor trigger (run after schema.sql)
jobs/
├── weekly.ts              The weekly job's command line
├── run.ts                 The job's steps (testable, store-agnostic)
├── supabase-store.ts      Reads and writes with the service role key
├── entries.ts             Validation for hand-curated news and events
└── data/*.example.json    Templates for curated news and events
.github/workflows/weekly-jobs.yml   Mondays 05:00 UTC
```

## Known limits

- Replacing or removing an image doesn't delete the old file from storage yet.
- SVG uploads are displayed with `<img>`, which never runs scripts inside them. If you ever
  link to raw SVG files directly, consider serving them from a separate domain or converting
  them to PNG on upload.
- The JavaScript bundle is about 200 KB gzipped (the dashboard included), mostly `supabase-js`
  and React. The dashboard can be lazy-loaded later if the login page needs to be lighter.
- The weekly job replaces a digest's items with a delete and an insert, not in one
  transaction. If it fails between the two, that digest is empty until the next run (re-run it
  with `--company <id>`).
- The weekly job writes one row per company per step. That is fine for hundreds of companies;
  batch the per-company queries before it needs to handle many thousands.
