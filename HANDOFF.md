# Handoff: OLEA (landing page, login, onboarding and dashboard)

This file is for whoever (person or Claude) continues this project. It records what is built, what is half-done, and what is left. **All 9 steps below are done as of 10 Dec 2026.** See "Open items" at the end of the progress list for what is left.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173, demo mode (no Supabase keys needed)
npm run typecheck    # app, then jobs/ with Node types
npm test             # 226 tests: onboarding, dashboard libs, demo backend, weekly job
npm run jobs:weekly:dry   # weekly job in memory, no keys needed
```

Demo mode keeps all data in the browser's IndexedDB. A test account and profile for demo mode are in `demo-account.example.json`. Sign up with it, go through the three onboarding steps, and you land on `/dashboard`.

Stack: Vite 8, React 19, react-router 8 (import from `'react-router'`), TypeScript 7, Vitest 5, supabase-js 2, lucide-react (it has no LinkedIn icon). Node 22.18+ runs `.ts` files directly (checked on 22.23; `engines` in package.json says `>=22.18`), so files shared with the Node jobs import each other **with `.ts` extensions** (tsconfig has `allowImportingTsExtensions` and `erasableSyntaxOnly`).

## What the project is

There are two modules:

- `src/onboarding/`: login, sign-up, password reset and 3-step company onboarding. **This was finished earlier.** It has its own README section, `EMBEDDING.md` and `supabase/schema.sql`.
- `src/dashboard/`: the main dashboard with 4 tabs (Competitor Spy, Hook Feed, Lemonade, Mentor Matching) plus a company profile page. **This is the current work.** The full spec is at the end of this file.

The dashboard renders inside the onboarding module through `<OnboardingModule dashboard={<DashboardModule backend={…} />} />`, at the route `{basePath}/dashboard/*`. It reuses the onboarding design tokens (`--ob-*`) and classes (`.ob-btn`, `.ob-alert`, `.ob-title`…). Classes specific to the dashboard use the prefix `db-`. `src/dashboard/shared.ts` re-exports everything the dashboard borrows from onboarding.

`src/app/backend.ts` reads environment variables and creates both backends. When Supabase keys are set, they share one Supabase client. Otherwise both use local IndexedDB backends (demo mode). `src/main.tsx` mounts it all.

## Progress (9 steps)

1. ✅ **Data model and sample data:** `src/dashboard/backend/types.ts`, `data/*.ts`, `lib/*.ts`
2. ✅ **Shell, top bar and tabs:** `components/Layout.tsx`, `DashboardModule.tsx`, `state/*`
3. ✅ **The four tabs and profile screen:** `tabs/*`, `screens/ProfileScreen.tsx`
4. ✅ **Styles:** `styles/dashboard.css`. Two fixes were made after checking in the browser: the comparison table no longer makes the page scroll sideways, and suggestion rows are wider.
5. ✅ **Wired into the app:** `OnboardingModule` has the `dashboard` prop, `createSupabaseClient` is exported, `src/app/backend.ts` and `main.tsx` are updated, and `VITE_SAMPLE_FALLBACK` is in `vite-env.d.ts`. Editing the profile from the dashboard now returns to the dashboard instead of the "all set" screen.
6. ✅ **Database schema and weekly jobs.**
   - `supabase/dashboard.sql`: all tables, constraints, RLS, the 5-competitor trigger, `my_company_id()`. Run it after `schema.sql`.
   - `jobs/entries.ts`: validates curated news and events JSON. **Fixed:** `parseCuratedEvents` used to spread `...raw`, so any extra key in the file was sent to Supabase as a column; it now copies known columns only.
   - `jobs/run.ts`: the job's steps as `runWeekly(store, options)` over a `JobStore` interface, plus `MemoryStore` (dry run and tests), `parseArgs` and the example company.
   - `jobs/supabase-store.ts`: `JobStore` using the service role key. Upserts by id in batches of 500; digests upsert on `company_id,week_start` without sending an id (an existing digest keeps its id), then delete and re-insert `digest_items`.
   - `jobs/weekly.ts`: the CLI. `--dry-run` never connects to Supabase. `--week` must be a Monday. A re-run for another week uses 06:00 UTC that Monday as "now". The job refuses to start if a `VITE_*` variable looks like a secret.
   - The digest is built from **all news in `news_items` inside the covered week** (not only this run's import), so manual entries added mid-week are included.
   - `jobs/tsconfig.json` (Node types, part of `npm run typecheck`), `jobs/data/news.example.json` and `events.example.json` (placeholder `https://example.com/replace-…` links, never fake Marketing Brew URLs), `.github/workflows/weekly-jobs.yml` (Mondays 05:00 UTC, manual run with week and dry-run inputs), npm scripts `jobs:weekly` and `jobs:weekly:dry`.
7. ✅ **Unit tests, typecheck and build.** 11 test files, 226 tests: `lib/{dates,relevance,competitors,events,mentors,ideas,social}.test.ts`, `backend/local.test.ts` (the 5-competitor limit and the comparison updating, with IndexedDB mocked by a Map), `jobs/entries.test.ts`, `jobs/run.test.ts` (idempotent re-runs, `--company`, empty weeks, invalid files, `parseArgs`). Shared fixtures are in `src/dashboard/test-utils.ts`. Vitest now also picks up `jobs/**/*.test.ts`. `tsc`, `vite build` and `node jobs/weekly.ts --dry-run` all pass. The build warns that the single JS chunk is over 500 kB (about 200 kB gzipped).
8. ✅ **Docs.** README (dashboard routes, data model, server-only variables, weekly jobs, live-vs-mocked table), new `DATA-SOURCES.md`, `EMBEDDING.md` (one shared client, the `dashboard` prop, routes), `.env.example` (`VITE_SAMPLE_FALLBACK` and a commented server-only section).
9. ✅ **Browser check** with Playwright, signing up with the demo account, at 375px and 1280px (plus overflow checks at 320px and 768px). No console errors or warnings, and no horizontal scroll on any page.
   - Competitor Spy: accept 3 suggestions, dismiss 1, add one by hand (bottom-sheet dialog on mobile, centred on desktop, Escape closes it and focus returns), and the duplicate-handle and post-link errors. Count goes 4 of 5 → 3 of 5 and the comparison columns update.
   - Hook Feed: this week's digest grouped by topic; "Read original" opens in a new tab with `noopener`; three ideas; copy to clipboard; save idea and story (toasts); past weeks archive; Saved list with Idea/Used/Done.
   - Lemonade: format and price filters, Going, Prepare (64 words, about 25 seconds), and "Your upcoming events".
   - Mentors: example labels (page badge, info box, a chip on each card), filters, form validation, a request sent with 2 slots, "Demo: finish session" (it's in the Mentor tab's session list), and feedback showing on `/dashboard/profile`.
   - The last tab is remembered, and the tab row scrolls at 375px.
   - **Fixed:** at 375px the Competitor Spy week select cut off "This week (7 Dec)". Under 640px it now gets its own row (`.db-filter--wide`).

**Hosted demo (added after step 9).** `npm run build:demo-page` builds a single-file demo (`.env.hosted-demo`: local backend and `VITE_ROUTER=memory`). It is published privately as a Claude artifact, now titled "OLEA demo". For it to work in a sandboxed frame: `src/app/storage-fallback.ts` swaps in memory storage when `localStorage` or `sessionStorage` is blocked, `idb.ts` falls back to a Map when IndexedDB is blocked, and `useAbsoluteUrl` now resolves against `location.href` (origin is `"null"` in a sandbox). Tested in an `<iframe sandbox="allow-scripts">`.

**OLEA redesign (added after the hosted demo).** The product is now called OLEA, restyled from the client's reference images: dark navy, soft blue light, frosted-glass cards, pill buttons, Geist type.
- Tokens: `src/onboarding/styles/tokens.css` (dark `color-scheme`, `--ob-accent: #6ea8ff`, `--ob-on-accent` for dark text on light fills, `--ob-surface-solid` for sticky table cells, `--ob-glass*` tokens). `color-mix(…, white/black)` in both module stylesheets now goes through `--ob-tint-base` and `--ob-ink-base`, so tints work on a dark background.
- Theme layers: `src/onboarding/styles/olea.css` and `src/dashboard/styles/olea.css`, imported after each module's main stylesheet. The sticky step footer is frosted (backdrop blur, faded in with a mask) rather than painted, so it shows no box over the background.
- Landing page: `src/site/` (`LandingPage.tsx`, `strings.ts`, `site.css`), routed at `/` in `src/main.tsx` as an index route ahead of the module's `/*`. Its preview of the dashboard is markup with sample data, not a screenshot.
- Checked with Playwright at 1280px and 375px: landing, sign up, steps 1–3, done, the four tabs, the add-competitor dialog, the profile page and the signed-in landing. No console errors, no horizontal overflow. Text contrast is in README → Theme.

**Hosting (added after the redesign).** The code is on GitHub at `ugnepat/OLEA`. `vercel.json` and `netlify.toml` + `public/_redirects` set the build and send every route to `index.html`. A production build needs `VITE_BACKEND=local` (demo) or the two Supabase variables on the host, otherwise it shows a message saying exactly that. `npm run build:demo` (`.env.demo`) builds demo mode without host settings, for Netlify drag-and-drop. Steps are in README → Deploy to Vercel / Deploy to Netlify.

**Open items (not started)**
- Real sources: see `DATA-SOURCES.md`. Nothing is live yet.
- Admin or mentor tooling to confirm sessions and write `mentor_feedback` (needs the service key).
- Possible mismatch: onboarding asks for "the biggest problem **your customers** have that you solve", but `lib/mentors.ts` matches that text against marketing words ("ads", "instagram"…), as if it were the company's own marketing problem. The pitch template reads it correctly. `demo-account.example.json` also uses a marketing-problem answer. Decide which meaning is wanted.
- Code-split the dashboard (`React.lazy`) if the login page needs to load faster.
- The digest items replace isn't atomic. A Postgres function (RPC) could do it in one transaction.

## Key decisions (keep these, or change them on purpose)

**Weeks**
- A week is keyed by its Monday in UTC (`"YYYY-MM-DD"`).
- A digest or insight created on a Monday covers the previous Monday to Sunday.
- The sample news rotates through 4 sets of stories, chosen by `weekIndex % 4`.

**Sample and example data**
- Sample rows use stable ids (`stableId(name)` makes UUID-shaped ids), so upserts are idempotent.
- Sample competitors are named "Example …" and their handles are never linked.
- Sample events have "Example …" organisers and link to the Eventbrite Vilnius business listing.
- Sample news links to the Marketing Brew homepage.
- Every sample item carries a visible "Sample data" badge. Mentors carry "Example data".

**Schema changes compared with the spec's suggested tables**
- `relevance_score` is stored on `digest_items`, because it differs per company.
- `digests` has `company_id` and `summary`.
- `news_items` has `keywords`.
- `competitor_insights` has:
  - `company_id`
  - a nullable `competitor_id` (null means the company's own account, which becomes the "You" column)
  - `tone`, `posting_times`, `engagement_rate` and `source`
- `competitors` has `origin` (`suggested` or `manual`).
- `mentors` has `experience_years`. `mentor_sessions` has `message`.
- `events` uses `city`/`venue` (null city means online) and `price_cents`/`currency`.

**Behaviour**
- Instagram is required for competitors; website, TikTok and LinkedIn are optional. Dismissed suggestions are stored with status `removed`, so they don't come back.
- Lemonade has a city filter, defaulting to Vilnius, because the company profile has no location field.
- Hook ideas and event pitches are written from templates using the profile (`lib/ideas.ts`). An LLM could replace this later.
- Mentor feedback appears on `/dashboard/profile`. In demo mode, the "Demo: finish session" button stands in for the mentor.
- In the Supabase backend, `sampleFallback` (default true) fills in a missing digest for the current week and missing insights in the browser until the job has run. It writes nothing.

**UI (Emil Kowalski design-engineering principles)**
- Tabs are routes, rendered as a `<nav>` of links with `aria-current`. The last tab is remembered in localStorage under `db-last-tab:<userId>`.
- The tab underline slides using `transform` only, with no animation on first paint.
- The segmented control uses clip-path. Buttons scale to 0.97 when pressed. Hover styles apply only on devices with a fine pointer.
- Dialogs use the native `<dialog>`: centred on larger screens, a bottom sheet under 640px.
- Toasts pause while hovered. Skeletons appear only after a 300ms delay. Charts never animate. Reduced-motion preferences are respected.

## Data-source findings (for DATA-SOURCES.md)

- **Marketing Brew:**
  - robots.txt allows most paths. It lists the sitemaps `/sitemaps/news.xml` and `/sitemaps/site.xml`. The only RSS feed is for the podcast.
  - **But the terms of service** (https://www.marketingbrew.com/terms-service, updated 26 Feb 2026) prohibit:
    - automated access, scraping and data mining without written consent
    - AI/ML use, derivative works and commercial use
    - Linking is allowed.
  - Conclusion: get **written permission or a licence** before any automated collection. Until then, use sample data and then manually curated entries (`import_source = 'manual'`, validated by `jobs/entries.ts`).
- **Eventbrite:**
  - The public event search API was shut down in December 2019. Only organisation-, event- and venue-scoped endpoints remain.
  - robots.txt disallows `/rss/`, `/api/v3/` and other paths.
  - Conclusion: use official API access for specific organisers, a partner feed, or a curated list kept by the team (`source = 'curated'`).
- **Competitor social data (Instagram, TikTok, LinkedIn):** this needs official APIs or a licensed data provider. Real social APIs are out of scope for now, so insights are sample data (`source = 'sample'`).

---

## Original spec (from the user)

Build the main dashboard for a marketing assistant web app for young companies. It opens after a company logs in and completes onboarding. The dashboard has four tabs: Competitor Spy, Hook Feed, Lemonade, and Mentor Matching. Build it as a module that fits the existing login and onboarding app (same design system, same routing, same company profile data).

### Layout
- Top bar: company name and logo (from the company profile), the selected industry, and a log-out button.
- A horizontal tab bar with four tabs: "Competitor Spy", "Hook Feed", "Lemonade", "Mentor Matching". The last tab the user opened is remembered.
- Each tab has a header with a short description, filters, and a content area. Show an empty state with a clear next step if there is no data yet.
- Mobile-first and responsive: tabs become a scrollable row on small screens.

### Tab 1: Competitor Spy
Analyses the social media strategies of the company's competitors, similar to Atria AI (https://www.tryatria.com/).
- The company adds 3 to 5 competitors (name, website, Instagram handle; TikTok or LinkedIn optional). Suggest competitors based on the company's industry and profile, and let the user accept or remove them.
- For each competitor, show: posting frequency, content types (reels, carousels, static posts, stories), top-performing posts by engagement, recurring topics and hashtags, tone of voice, and posting times.
- Show a side-by-side comparison of the company and its competitors.
- Each insight ends with a suggestion the company can act on for free, such as "Competitor X posts short reels on Tuesdays; try a similar format this week."
- Refresh the analysis weekly and show when it was last updated.

### Tab 2: Hook Feed
A weekly digest of marketing news from Marketing Brew (https://www.marketingbrew.com/), combined into one place and filtered for the company's industry. Marketing Brew publishes on weekdays and covers brand strategy, social and influencers, ad tech, data and tech, and sports marketing.

Data source:
- Use only publicly available information from Marketing Brew. Do not use paid, private, or logged-in content, and do not use the team's newsletter subscription as a source.
- For each story, store only: the article title, publication date, source link, and a short summary written by us. Never copy or store their article text.
- Link back to the original article for every story, and show the source name and date on each card.
- Do not bypass any access restrictions, paywalls, or robots.txt rules. If Marketing Brew blocks automated access, do not work around it; use manually curated entries marked "manual" until an allowed method is found.
- Until live public collection is set up and checked, use sample data shaped like the real stories, labelled "sample data".
- Before launch, check Marketing Brew's terms of service for any limits on automated access or reuse of short summaries.

Weekly digest:
- Every Monday, the app creates a digest of the 5 to 10 most relevant stories for each company, grouped by topic (Brand Strategy, Social & Influencers, Ad Tech, Data & Tech, Sports Marketing, plus "World & Trends" for general news).
- Relevance is based on the company's industry and keywords from its profile. Each story shows why it was picked (for example: "Matches your industry: Food & beverage").
- A "Week in one minute" summary, written by us, covers the main themes of the week.
- Past digests are viewable by week in an archive.

Each story card:
- Title, a one-sentence summary written by us, source (Marketing Brew), date, topic tag, relevance score, and a "Read original" link.
- A "Turn into a hook" button creates 3 free marketing ideas: a social post, a short video idea, and a message to a potential customer. The company can copy or save each idea.
- A "Save" button adds the story to a "Saved" list, with a status for each hook: idea, used, or done.

Data (suggested): digests (id, week_start, generated_at); news_items (id, title, summary, source_name, source_url, published_at, topic, industry_tags, relevance_score, import_source: feed/manual/newsletter/sample); digest_items (digest_id, news_item_id, rank, reason); hooks (id, company_id, news_item_id, ideas JSON, status, created_at).

### Tab 3: Lemonade
Shows the biggest business events and small local events in and around the company's location where it can pitch or take part. Inspired by Eventbrite's business listings for Vilnius (https://www.eventbrite.com/b/lithuania--vilnius/business/).
- Event cards with: name, date, location (or online), organiser, price (free events marked clearly), a short description, and a link to the event page.
- Filters: date range, format (meetup, pitch, networking, fair, online), price (free or paid), and industry relevance.
- Each event has a "Prepare" action that creates a short checklist: what to bring, a 30-second pitch draft based on the company profile, and a question to ask other attendees.
- Users can mark events as "Interested," "Going," or "Done," and the dashboard shows upcoming events.
- Developer note: Eventbrite's public search API has limited access, so first confirm which data source the app can legally use (official API access, a partner feed, or a curated list maintained by the team). Show the data source and last update time on the tab.

### Tab 4: Mentor Matching
Matches the company with mentors from large companies in the same industry, who give feedback on its work.
- Mentor cards show: photo, name, job title, company, industry, experience, what they can help with (for example: social media strategy, pricing, pitching), availability, and a match score based on the company's industry, profile, and biggest problem.
- Each card has a "Request session" button that opens a short form: topic, what the company wants feedback on, and preferred time slots.
- After a session, the mentor can leave feedback that appears on the company's profile.
- Build the example page with these fictional mentors (clearly labelled as example data, not real people):
  1. Ieva Petrauskaitė, Marketing Manager, "Example Grocer LT", food & beverage, 10 years of experience, helps with brand positioning and retail promotions.
  2. Tomas Vaitkus, Digital Marketing Lead, "Example Telco LT", tech & software, helps with paid social and campaign measurement.
  3. Rūta Jankauskienė, Brand Strategist, "Example Fashion Group LT", fashion & apparel, helps with brand storytelling and influencer partnerships.
- Add filters for industry, expertise, and availability.

### Data (suggested)
competitors (id, company_id, name, website, instagram, tiktok, linkedin, status accepted/removed); competitor_insights (id, competitor_id, week, posting_frequency, content_mix JSON, top_posts JSON, topics JSON, suggestion, created_at); events (id, title, starts_at, ends_at, location, format, price, organiser, url, industry_tags, source, last_updated); event_status (company_id, event_id, status interested/going/done); mentors (id, name, job_title, company_name, industry, expertise, bio, photo_url, availability JSON, example_data); mentor_sessions (id, company_id, mentor_id, topic, requested_slots JSON, status, created_at); mentor_feedback (id, session_id, text, rating, created_at).

Weekly jobs fill competitor insights, news items, and events. Use any standard auth and database service, and read all keys from environment variables.

### Deliverables
- Working dashboard with the four tabs, using example data for mentors and sample data for the other tabs where live sources are not yet connected.
- A README covering setup, environment variables, the weekly jobs, and which data sources are live or mocked.
- A short note on which data sources need API agreements or licences before going live.

### Acceptance criteria
- After login and onboarding, the company lands on the dashboard and can switch between all four tabs.
- The company can add and remove competitors, and the comparison view updates.
- The Hook Feed shows the current week's digest and past weeks. Each story links to its original source, with no full article text shown.
- Each story can be turned into three hook ideas that can be copied and saved.
- Events can be filtered and marked as interested, going, or done.
- Mentor cards can be filtered, and a session request form can be submitted.
- Example mentors are clearly labelled as example data.

### Out of scope for now
Real social media API connections (use sample data first), payments, and the public company website.
