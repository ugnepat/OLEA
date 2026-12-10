-- ============================================================================
-- Marketing Assistant: dashboard schema for Supabase
-- Run AFTER supabase/schema.sql (it needs public.companies).
-- SQL Editor → New query → paste → Run. Safe to re-run.
--
-- Who writes what:
--   company (browser, RLS)   competitors, hooks, event_status, mentor_sessions
--   weekly job (service key) competitor_insights, news_items, digests,
--                            digest_items, events, mentors
--   admin (service key)      mentor_feedback, mentor_sessions.status
-- The service role bypasses RLS, so job tables get read-only policies only.
-- ============================================================================

-- Helper: the signed-in user's company id. SECURITY DEFINER so policies can call
-- it without a policy on companies recursing.
create or replace function public.my_company_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.companies where user_id = (select auth.uid())
$$;

grant execute on function public.my_company_id() to authenticated;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- ── Competitor Spy ──────────────────────────────────────────────────────────

create table if not exists public.competitors (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  name        text not null,
  website     text,
  instagram   text not null,
  tiktok      text,
  linkedin    text,
  status      text not null default 'accepted',
  origin      text not null default 'manual',
  created_at  timestamptz not null default now(),

  -- One row per handle per company. Handles are stored lower-case, so a plain
  -- unique key works with upsert (on conflict company_id, instagram).
  constraint competitors_unique_handle unique (company_id, instagram),
  constraint competitors_name_length check (char_length(name) between 1 and 60),
  constraint competitors_instagram_format check (instagram ~ '^[a-z0-9._]{1,30}$'),
  constraint competitors_website_format check (website ~* '^https?://' and char_length(website) <= 2048),
  constraint competitors_tiktok_format check (tiktok ~ '^[a-z0-9._]{2,24}$'),
  constraint competitors_linkedin_length check (char_length(linkedin) <= 2048),
  constraint competitors_status_valid check (status in ('accepted', 'removed')),
  constraint competitors_origin_valid check (origin in ('suggested', 'manual'))
);

create index if not exists competitors_company_idx on public.competitors (company_id);

-- At most 5 accepted competitors. Removed rows are kept (so dismissed
-- suggestions stay dismissed) and don't count.
create or replace function public.competitors_enforce_limit()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'accepted' and (
    select count(*) from public.competitors
    where company_id = new.company_id and status = 'accepted' and id <> new.id
  ) >= 5 then
    raise exception 'competitor_limit' using hint = 'A company can track at most 5 competitors.';
  end if;
  return new;
end;
$$;

drop trigger if exists competitors_limit on public.competitors;
create trigger competitors_limit
  before insert or update of status on public.competitors
  for each row execute function public.competitors_enforce_limit();

alter table public.competitors enable row level security;

drop policy if exists "Competitors: own company" on public.competitors;
create policy "Competitors: own company"
  on public.competitors for all to authenticated
  using (company_id = (select public.my_company_id()))
  with check (company_id = (select public.my_company_id()));

grant select, insert, update, delete on public.competitors to authenticated;

-- competitor_id null = the company's own account, so the comparison has a "You" column.
create table if not exists public.competitor_insights (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies (id) on delete cascade,
  competitor_id      uuid references public.competitors (id) on delete cascade,
  week               date not null,
  posting_frequency  numeric(5, 1) not null,
  engagement_rate    numeric(5, 2) not null,
  content_mix        jsonb not null,
  top_posts          jsonb not null default '[]',
  topics             jsonb not null default '{"topics": [], "hashtags": []}',
  tone               text[] not null default '{}',
  posting_times      jsonb not null,
  suggestion         text not null default '',
  source             text not null default 'sample',
  created_at         timestamptz not null default now(),

  constraint competitor_insights_week_is_monday check (extract(isodow from week) = 1),
  constraint competitor_insights_source_valid check (source in ('sample', 'api'))
);

-- One insight per subject per week (nulls not distinct: one "own account" row per week).
create unique index if not exists competitor_insights_unique
  on public.competitor_insights (company_id, competitor_id, week) nulls not distinct;

alter table public.competitor_insights enable row level security;

drop policy if exists "Insights: read own" on public.competitor_insights;
create policy "Insights: read own"
  on public.competitor_insights for select to authenticated
  using (company_id = (select public.my_company_id()));

grant select on public.competitor_insights to authenticated;


-- ── Hook Feed ───────────────────────────────────────────────────────────────
-- We store only title, date, link and OUR summary. Never article text.

create table if not exists public.news_items (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  summary        text not null,
  source_name    text not null,
  source_url     text not null,
  published_at   timestamptz not null,
  topic          text not null,
  industry_tags  text[] not null default '{}',
  keywords       text[] not null default '{}',
  import_source  text not null,
  created_at     timestamptz not null default now(),

  -- One sentence we wrote, not an excerpt.
  constraint news_items_summary_length check (char_length(summary) between 1 and 280),
  constraint news_items_title_length check (char_length(title) between 1 and 200),
  constraint news_items_url_format check (source_url ~* '^https://'),
  constraint news_items_topic_valid check (topic in ('brand_strategy', 'social_influencers', 'ad_tech', 'data_tech', 'sports_marketing', 'world_trends')),
  constraint news_items_import_source_valid check (import_source in ('feed', 'manual', 'newsletter', 'sample'))
);

create index if not exists news_items_published_idx on public.news_items (published_at desc);
-- Each real article once. Sample rows all point at the source's homepage, so they're exempt.
create unique index if not exists news_items_unique_url on public.news_items (source_url) where import_source <> 'sample';

alter table public.news_items enable row level security;

drop policy if exists "News: signed-in users read" on public.news_items;
create policy "News: signed-in users read"
  on public.news_items for select to authenticated
  using (true);

grant select on public.news_items to authenticated;

create table if not exists public.digests (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  week_start    date not null,
  generated_at  timestamptz not null default now(),
  summary       text not null default '',

  constraint digests_unique_week unique (company_id, week_start),
  constraint digests_week_is_monday check (extract(isodow from week_start) = 1)
);

create table if not exists public.digest_items (
  digest_id        uuid not null references public.digests (id) on delete cascade,
  news_item_id     uuid not null references public.news_items (id) on delete cascade,
  rank             smallint not null,
  relevance_score  smallint not null,
  reason           jsonb not null,

  primary key (digest_id, news_item_id),
  constraint digest_items_rank_range check (rank between 1 and 10),
  constraint digest_items_score_range check (relevance_score between 0 and 100)
);

alter table public.digests enable row level security;
alter table public.digest_items enable row level security;

drop policy if exists "Digests: read own" on public.digests;
create policy "Digests: read own"
  on public.digests for select to authenticated
  using (company_id = (select public.my_company_id()));

drop policy if exists "Digest items: read own" on public.digest_items;
create policy "Digest items: read own"
  on public.digest_items for select to authenticated
  using (exists (select 1 from public.digests d where d.id = digest_id and d.company_id = (select public.my_company_id())));

grant select on public.digests, public.digest_items to authenticated;

create table if not exists public.hooks (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  news_item_id  uuid not null references public.news_items (id) on delete cascade,
  ideas         jsonb not null default '[]',
  status        text not null default 'idea',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint hooks_unique_story unique (company_id, news_item_id),
  constraint hooks_status_valid check (status in ('idea', 'used', 'done')),
  constraint hooks_ideas_shape check (jsonb_typeof(ideas) = 'array' and jsonb_array_length(ideas) <= 3)
);

drop trigger if exists hooks_touch on public.hooks;
create trigger hooks_touch before update on public.hooks
  for each row execute function public.touch_updated_at();

alter table public.hooks enable row level security;

drop policy if exists "Hooks: own company" on public.hooks;
create policy "Hooks: own company"
  on public.hooks for all to authenticated
  using (company_id = (select public.my_company_id()))
  with check (company_id = (select public.my_company_id()));

grant select, insert, update, delete on public.hooks to authenticated;


-- ── Lemonade ────────────────────────────────────────────────────────────────

create table if not exists public.events (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  description    text not null default '',
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  city           text,           -- null = online
  venue          text,
  format         text not null,
  price_cents    integer not null default 0,
  currency       text not null default 'EUR',
  organiser      text not null,
  url            text not null,
  industry_tags  text[] not null default '{}',
  source         text not null,
  last_updated   timestamptz not null default now(),

  constraint events_time_order check (ends_at >= starts_at),
  constraint events_price_non_negative check (price_cents >= 0),
  constraint events_url_format check (url ~* '^https://'),
  constraint events_format_valid check (format in ('meetup', 'pitch', 'networking', 'fair', 'online')),
  constraint events_source_valid check (source in ('sample', 'curated', 'eventbrite_api', 'partner_feed'))
);

create index if not exists events_starts_idx on public.events (starts_at);
-- Sample events link to the listing page they imitate, so they're exempt.
create unique index if not exists events_unique_url on public.events (url, starts_at) where source <> 'sample';

alter table public.events enable row level security;

drop policy if exists "Events: signed-in users read" on public.events;
create policy "Events: signed-in users read"
  on public.events for select to authenticated
  using (true);

grant select on public.events to authenticated;

create table if not exists public.event_status (
  company_id  uuid not null references public.companies (id) on delete cascade,
  event_id    uuid not null references public.events (id) on delete cascade,
  status      text not null,
  updated_at  timestamptz not null default now(),

  primary key (company_id, event_id),
  constraint event_status_valid check (status in ('interested', 'going', 'done'))
);

drop trigger if exists event_status_touch on public.event_status;
create trigger event_status_touch before update on public.event_status
  for each row execute function public.touch_updated_at();

alter table public.event_status enable row level security;

drop policy if exists "Event status: own company" on public.event_status;
create policy "Event status: own company"
  on public.event_status for all to authenticated
  using (company_id = (select public.my_company_id()))
  with check (company_id = (select public.my_company_id()));

grant select, insert, update, delete on public.event_status to authenticated;


-- ── Mentor Matching ─────────────────────────────────────────────────────────

create table if not exists public.mentors (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  job_title         text not null,
  company_name      text not null,
  industry          text not null,
  experience_years  smallint not null default 0,
  expertise         text[] not null default '{}',
  bio               text not null default '',
  photo_url         text,
  availability      jsonb not null default '{"slots": []}',
  example_data      boolean not null default false,
  created_at        timestamptz not null default now()
);

alter table public.mentors enable row level security;

drop policy if exists "Mentors: signed-in users read" on public.mentors;
create policy "Mentors: signed-in users read"
  on public.mentors for select to authenticated
  using (true);

grant select on public.mentors to authenticated;

create table if not exists public.mentor_sessions (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  mentor_id        uuid not null references public.mentors (id) on delete cascade,
  topic            text not null,
  message          text not null,
  requested_slots  jsonb not null,
  status           text not null default 'requested',
  created_at       timestamptz not null default now(),

  constraint mentor_sessions_topic_length check (char_length(topic) between 1 and 80),
  constraint mentor_sessions_message_length check (char_length(message) between 1 and 500),
  constraint mentor_sessions_slots_shape check (jsonb_typeof(requested_slots) = 'array' and jsonb_array_length(requested_slots) between 1 and 3),
  constraint mentor_sessions_status_valid check (status in ('requested', 'confirmed', 'completed', 'cancelled'))
);

create index if not exists mentor_sessions_company_idx on public.mentor_sessions (company_id);

alter table public.mentor_sessions enable row level security;

drop policy if exists "Sessions: read own" on public.mentor_sessions;
create policy "Sessions: read own"
  on public.mentor_sessions for select to authenticated
  using (company_id = (select public.my_company_id()));

-- Companies can only create requests; confirming and completing is done by an admin.
drop policy if exists "Sessions: request for own company" on public.mentor_sessions;
create policy "Sessions: request for own company"
  on public.mentor_sessions for insert to authenticated
  with check (company_id = (select public.my_company_id()) and status = 'requested');

grant select, insert on public.mentor_sessions to authenticated;

create table if not exists public.mentor_feedback (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null unique references public.mentor_sessions (id) on delete cascade,
  text        text not null,
  rating      smallint not null,
  created_at  timestamptz not null default now(),

  constraint mentor_feedback_text_length check (char_length(text) between 1 and 2000),
  constraint mentor_feedback_rating_range check (rating between 1 and 5)
);

alter table public.mentor_feedback enable row level security;

drop policy if exists "Feedback: read own" on public.mentor_feedback;
create policy "Feedback: read own"
  on public.mentor_feedback for select to authenticated
  using (exists (
    select 1 from public.mentor_sessions s
    where s.id = session_id and s.company_id = (select public.my_company_id())
  ));

grant select on public.mentor_feedback to authenticated;
