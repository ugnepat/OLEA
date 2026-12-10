/*
 * Data shapes for the dashboard. They mirror the tables in supabase/dashboard.sql.
 * This file is shared with the weekly jobs (Node), so imports keep their .ts extension.
 */
import type { Company } from '../../onboarding/backend/types.ts';
import type { IndustryId } from '../../onboarding/config.ts';

export type { Company, IndustryId };

/** Monday of a week, as YYYY-MM-DD (UTC). */
export type WeekKey = string;
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

/* ── Competitor Spy ───────────────────────────────────────────────────────── */

export type CompetitorStatus = 'accepted' | 'removed';

export interface Competitor {
  id: string;
  company_id: string;
  name: string;
  website: string | null;
  /** Normalised handle, without the @. */
  instagram: string;
  tiktok: string | null;
  linkedin: string | null;
  status: CompetitorStatus;
  /** "suggested" rows came from our sample suggestions; "manual" ones were typed in by the company. */
  origin: 'suggested' | 'manual';
  created_at: string;
}

export type CompetitorInput = Pick<Competitor, 'name' | 'website' | 'instagram' | 'tiktok' | 'linkedin' | 'origin'>;

export type ContentType = 'reel' | 'carousel' | 'static' | 'story';
export const CONTENT_TYPES: readonly ContentType[] = ['reel', 'carousel', 'static', 'story'];

export type ToneKey = 'playful' | 'expert' | 'warm' | 'bold' | 'calm' | 'witty' | 'inspiring' | 'straightforward';

export interface TopPost {
  type: ContentType;
  /** Our short description of the post, never the competitor's caption. */
  caption: string;
  posted_at: string;
  likes: number;
  comments: number;
  /** Interactions per follower, in percent. */
  engagement_rate: number;
}

export interface PostingTimes {
  /** Share of the week's posts published on each day, Monday first (0–1). */
  by_day: number[];
  best_days: Weekday[];
  /** Hour (0–23, local time) most posts go out. */
  best_hour: number;
}

/** One analysed week for a competitor, or for the company itself when competitor_id is null. */
export interface CompetitorInsight {
  id: string;
  company_id: string;
  competitor_id: string | null;
  week: WeekKey;
  posting_frequency: number;
  engagement_rate: number;
  content_mix: Record<ContentType, number>;
  top_posts: TopPost[];
  topics: { topics: string[]; hashtags: string[] };
  tone: ToneKey[];
  posting_times: PostingTimes;
  suggestion: string;
  source: 'sample' | 'api';
  created_at: string;
}

/* ── Hook Feed ────────────────────────────────────────────────────────────── */

export type NewsTopic = 'brand_strategy' | 'social_influencers' | 'ad_tech' | 'data_tech' | 'sports_marketing' | 'world_trends';
export const NEWS_TOPICS: readonly NewsTopic[] = [
  'brand_strategy',
  'social_influencers',
  'ad_tech',
  'data_tech',
  'sports_marketing',
  'world_trends',
];

export type ImportSource = 'feed' | 'manual' | 'newsletter' | 'sample';

/** We store only the title, date, link and a summary we wrote. Never article text. */
export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source_name: string;
  source_url: string;
  published_at: string;
  topic: NewsTopic;
  /** Empty means "useful for any industry". */
  industry_tags: IndustryId[];
  keywords: string[];
  import_source: ImportSource;
}

export interface Digest {
  id: string;
  company_id: string;
  /** The Monday the digest was created. It covers the previous Monday–Sunday. */
  week_start: WeekKey;
  generated_at: string;
  /** "Week in one minute", written by us. */
  summary: string;
}

export type DigestReason =
  | { kind: 'industry'; industry: IndustryId }
  | { kind: 'keyword'; keyword: string }
  | { kind: 'topic'; topic: NewsTopic }
  | { kind: 'general' };

export interface DigestItem {
  digest_id: string;
  news_item_id: string;
  rank: number;
  relevance_score: number;
  reason: DigestReason;
}

export type DigestEntry = DigestItem & { news_item: NewsItem };

export type HookStatus = 'idea' | 'used' | 'done';
export type IdeaKind = 'social_post' | 'short_video' | 'outreach';
export const IDEA_KINDS: readonly IdeaKind[] = ['social_post', 'short_video', 'outreach'];

export interface HookIdea {
  kind: IdeaKind;
  text: string;
}

export interface Hook {
  id: string;
  company_id: string;
  news_item_id: string;
  /** The ideas the company chose to keep. Empty when only the story was saved. */
  ideas: HookIdea[];
  status: HookStatus;
  created_at: string;
  updated_at: string;
}

export type HookWithStory = Hook & { news_item: NewsItem };

/* ── Lemonade ─────────────────────────────────────────────────────────────── */

export type EventFormat = 'meetup' | 'pitch' | 'networking' | 'fair' | 'online';
export const EVENT_FORMATS: readonly EventFormat[] = ['meetup', 'pitch', 'networking', 'fair', 'online'];
export type EventSource = 'sample' | 'curated' | 'eventbrite_api' | 'partner_feed';

export interface EventItem {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  /** Null for online-only events. */
  city: string | null;
  venue: string | null;
  format: EventFormat;
  /** 0 = free. */
  price_cents: number;
  currency: string;
  organiser: string;
  url: string;
  /** Empty means "open to every industry". */
  industry_tags: IndustryId[];
  source: EventSource;
  last_updated: string;
}

export type EventStatus = 'interested' | 'going' | 'done';

/* ── Mentor Matching ──────────────────────────────────────────────────────── */

export type Expertise =
  | 'brand_positioning'
  | 'retail_promotions'
  | 'paid_social'
  | 'campaign_measurement'
  | 'brand_storytelling'
  | 'influencer_partnerships'
  | 'social_media_strategy'
  | 'pricing'
  | 'pitching';

export interface AvailabilitySlot {
  day: Weekday;
  /** "17:00" (Europe/Vilnius). */
  start: string;
  end: string;
}

export interface Mentor {
  id: string;
  name: string;
  job_title: string;
  company_name: string;
  industry: IndustryId;
  experience_years: number;
  expertise: Expertise[];
  bio: string;
  photo_url: string | null;
  availability: { slots: AvailabilitySlot[] };
  /** True for the fictional mentors shipped with the app. */
  example_data: boolean;
}

export type SessionStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';

export interface MentorSession {
  id: string;
  company_id: string;
  mentor_id: string;
  topic: string;
  /** What the company wants feedback on. */
  message: string;
  /** ISO start times the company picked, in order of preference. */
  requested_slots: string[];
  status: SessionStatus;
  created_at: string;
}

export interface MentorFeedback {
  id: string;
  session_id: string;
  text: string;
  /** 1–5 */
  rating: number;
  created_at: string;
}

export type FeedbackWithContext = MentorFeedback & { mentor: Mentor; session: MentorSession };

export interface SessionRequest {
  mentor_id: string;
  topic: string;
  message: string;
  requested_slots: string[];
}

/* ── Backend contract ─────────────────────────────────────────────────────── */

/**
 * Everything the dashboard reads and writes. Weekly jobs (jobs/weekly.ts) fill
 * insights, news, digests and events; the company writes the rest.
 */
export interface DashboardBackend {
  readonly mode: 'supabase' | 'local';

  listCompetitors(company: Company): Promise<Competitor[]>;
  /** Adds a competitor, or re-activates a removed one with the same Instagram handle. */
  /** status "removed" records a dismissed suggestion (and skips the 5-competitor limit). */
  addCompetitor(company: Company, input: CompetitorInput & { status?: CompetitorStatus }): Promise<Competitor>;
  setCompetitorStatus(company: Company, competitorId: string, status: CompetitorStatus): Promise<Competitor>;
  /** Analysis for one week: the company's own account (competitor_id null) and each competitor. */
  listInsights(company: Company, week: WeekKey): Promise<CompetitorInsight[]>;

  /** Newest first. */
  listDigests(company: Company): Promise<Digest[]>;
  listDigestEntries(company: Company, digestId: string): Promise<DigestEntry[]>;
  listHooks(company: Company): Promise<HookWithStory[]>;
  /** Creates the company's hook for a story, or updates it. */
  saveHook(company: Company, newsItem: NewsItem, patch: { ideas?: HookIdea[]; status?: HookStatus }): Promise<HookWithStory>;
  deleteHook(company: Company, hookId: string): Promise<void>;

  listEvents(): Promise<EventItem[]>;
  listEventStatuses(company: Company): Promise<Record<string, EventStatus>>;
  setEventStatus(company: Company, eventId: string, status: EventStatus | null): Promise<void>;

  listMentors(): Promise<Mentor[]>;
  listSessions(company: Company): Promise<MentorSession[]>;
  requestSession(company: Company, request: SessionRequest): Promise<MentorSession>;
  listFeedback(company: Company): Promise<FeedbackWithContext[]>;
  /** Demo backend only: stands in for the mentor finishing a session and writing feedback. */
  simulateFeedback?(company: Company, sessionId: string): Promise<void>;
}
