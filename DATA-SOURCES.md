# Data sources: what needs an agreement before going live

Short version: **every third-party source the dashboard is designed around needs written
permission, an official API agreement or a licence before the app collects from it
automatically.** Until then the app uses sample data (Competitor Spy, Hook Feed, Lemonade) and
example data (Mentor Matching), each clearly labelled in the UI, and is ready for manually
curated entries.

Checked in December 2026. Terms change: check again before launch, and keep a copy of what
you agreed to.

| Source | Used for | Automated use allowed today? | What is needed | Until then |
| --- | --- | --- | --- | --- |
| Marketing Brew | Hook Feed news | **No.** The terms of service forbid automated access without written consent. | Written permission or a licence | Sample stories, then manual curation |
| Eventbrite | Lemonade events | **Only through the official API**, and the public search endpoint no longer exists | API access for specific organisers, or a partner feed | Sample events, then a team-curated list |
| Instagram, TikTok, LinkedIn | Competitor Spy analysis | **Only through official APIs** or a licensed provider | API approval per platform, or a data provider contract | Sample analysis |
| Mentors | Mentor Matching | Not a third-party source | Signed agreements with real mentors (consent to show name, photo, employer) | Three fictional example mentors |

---

## Marketing Brew (Hook Feed)

**What we found**

- `robots.txt` allows most paths and lists two sitemaps (`/sitemaps/news.xml` and
  `/sitemaps/site.xml`). The only RSS feed is for the podcast, not the articles.
- **The terms of service** (https://www.marketingbrew.com/terms-service, last updated
  26 Feb 2026) prohibit:
  - automated access, scraping and data mining without written consent,
  - use of the content for AI or machine learning, derivative works and commercial use.
- Linking to articles is allowed.

**What this means.** A sitemap being open in `robots.txt` is not permission: the terms are
stricter, and they apply. Reading the sitemap or the pages with a script, even only for titles
and dates, counts as automated access. Short summaries written from their articles for a
commercial product may also count as derivative or commercial use.

**Before going live**

1. Ask Marketing Brew (Morning Brew Inc.) for **written permission or a licence** covering:
   automated collection of titles, dates and links (for example from the news sitemap), short
   summaries written by us, display in a commercial product, and linking back.
2. If they agree, add a `feed` importer to the weekly job that uses only what the agreement
   allows, store rows with `import_source = 'feed'`, and keep the 280-character summary limit.
3. Never use the team's newsletter subscription, paid or logged-in content as a source
   (`import_source = 'newsletter'` exists in the schema only so that, if a licence ever covers
   it, it can be labelled separately).

**Until then.** Sample stories (`import_source = 'sample'`, labelled "Sample data", linking
to the Marketing Brew homepage). When the team wants real stories, someone reads the public
articles and adds entries by hand to a JSON file (`import_source = 'manual'`): title, date,
link and a one-sentence summary they wrote themselves. `jobs/entries.ts` rejects article-text
fields, summaries over 280 characters and non-https links. Check with whoever handles legal
whether hand-written summaries of their articles are acceptable without an agreement; linking
alone is allowed.

---

## Eventbrite (Lemonade)

**What we found**

- The public **event search API was shut down in December 2019.** What remains are endpoints
  scoped to an organisation, an event or a venue, which need an API key and only return
  events you have a relationship with.
- `robots.txt` disallows `/rss/`, `/api/v3/` and other paths, so scraping listing pages or
  feeds is off the table.
- The business listing for Vilnius (https://www.eventbrite.com/b/lithuania--vilnius/business/)
  inspired the tab; it can be linked to, not collected.

**Options to go live** (pick one or combine)

1. **Official API access for specific organisers:** agree with local organisers (startup
   hubs, accelerators, business associations) to import their events through Eventbrite's API
   with their organisation id. `source = 'eventbrite_api'`.
2. **A partner feed:** an events partner (city, chamber of commerce, accelerator network)
   provides a feed under a written agreement. `source = 'partner_feed'`.
3. **A curated list kept by the team:** someone checks events and adds them to a JSON file
   (`source = 'curated'`, already supported by the weekly job). This needs no agreement, but
   only the facts (name, date, place, price, organiser, link) and a description written by us
   should be stored.

The Lemonade tab already shows the data source and last update time.

---

## Instagram, TikTok and LinkedIn (Competitor Spy)

**What this needs.** Real numbers about other companies' accounts (posting frequency, content
mix, engagement, top posts) can only come from:

- the **official APIs**: Instagram Graph API (business discovery, limited fields, needs app
  review), TikTok's APIs (research and commercial access are separate programmes with their
  own approval), LinkedIn's Marketing APIs (partner programme), or
- a **licensed social data provider** that has those agreements (the kind of service tools
  like Atria build on).

Scraping these platforms breaks their terms. Real social media connections are out of scope
for this version.

**Until then.** The weekly job writes sample analysis (`competitor_insights.source = 'sample'`)
from a deterministic generator, so each competitor keeps a believable, stable profile, and
every card says "Sample data". Suggested competitors are fictional "Example …" brands, and
their handles are never linked, because a made-up handle could belong to a real account. When
a provider is connected, it writes rows with `source = 'api'`, and `VITE_SAMPLE_FALLBACK`
should be set to `false`.

Even with an API, store only what the agreement allows. Our own short description of a top
post, not the competitor's caption or media, is what the schema expects.

---

## Mentors (Mentor Matching)

Not a third-party data source, but it still needs agreements: real mentors must agree in
writing to having their name, photo, job title, employer and availability shown, and their
employer may need to approve the use of the company name. The three mentors shipped with the
app (Ieva Petrauskaitė, Tomas Vaitkus, Rūta Jankauskienė) are **fictional**, work at made-up
"Example … LT" companies, have `example_data = true`, and are labelled "Example data" on every
card.

---

## Checklist before launch

- [ ] Written permission or licence from Marketing Brew, or keep Hook Feed on manual entries.
- [ ] Event source chosen (organiser API keys, a partner agreement, or a curation routine).
- [ ] Social data provider or platform API approvals, or keep Competitor Spy labelled as sample.
- [ ] Real mentors recruited with consent, example mentors removed or kept clearly labelled.
- [ ] Privacy policy covers what we store about competitors (public business accounts only).
