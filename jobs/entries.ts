/**
 * Reading hand-curated news and events (JSON files) for the weekly job.
 * Kept separate from weekly.ts so the rules can be unit-tested.
 */
import { NEWS_TOPICS, EVENT_FORMATS, type EventItem, type IndustryId, type NewsItem, type NewsTopic, type EventFormat } from '../src/dashboard/backend/types.ts';
import { INDUSTRIES } from '../src/onboarding/config.ts';
import { stableId } from '../src/dashboard/lib/seed.ts';

export const SUMMARY_MAX = 280;

/** Fields that would mean someone pasted article text. We never store it. */
const FORBIDDEN_NEWS_FIELDS = ['text', 'body', 'content', 'article', 'excerpt', 'html'];

export interface ManualNewsFile {
  /** "Week in one minute", written by us. Optional. */
  week_summary?: string;
  items: Array<{
    title: string;
    /** One sentence, written by us. Not copied from the article. */
    summary: string;
    source_url: string;
    published_at: string;
    topic: NewsTopic;
    source_name?: string;
    industry_tags?: IndustryId[];
    keywords?: string[];
  }>;
}

export type CuratedEventsFile = Array<Omit<EventItem, 'id' | 'source' | 'last_updated'>>;

const isHttps = (value: unknown) => typeof value === 'string' && /^https:\/\/[^\s]+$/i.test(value);
const isIsoDate = (value: unknown) => typeof value === 'string' && !Number.isNaN(Date.parse(value));
const validIndustries = (tags: unknown): tags is IndustryId[] =>
  Array.isArray(tags) && tags.every((tag) => (INDUSTRIES as readonly string[]).includes(tag));

/** Returns the news rows to store, or throws with every problem listed. */
export function parseManualNews(file: ManualNewsFile, defaultSource = 'Marketing Brew'): { items: NewsItem[]; summary: string } {
  const problems: string[] = [];
  const items = (file.items ?? []).map((raw, i) => {
    const where = `items[${i}]`;
    for (const field of FORBIDDEN_NEWS_FIELDS) if (field in raw) problems.push(`${where}: has "${field}". Store only title, date, link and our own summary.`);
    if (!raw.title?.trim()) problems.push(`${where}: title is required`);
    const summary = raw.summary?.trim() ?? '';
    if (!summary) problems.push(`${where}: summary is required`);
    if (summary.length > SUMMARY_MAX) problems.push(`${where}: summary is ${summary.length} characters (max ${SUMMARY_MAX}). Write one sentence of your own.`);
    if (!isHttps(raw.source_url)) problems.push(`${where}: source_url must be an https link to the original article`);
    if (!isIsoDate(raw.published_at)) problems.push(`${where}: published_at must be a date`);
    if (!NEWS_TOPICS.includes(raw.topic)) problems.push(`${where}: topic must be one of ${NEWS_TOPICS.join(', ')}`);
    if (raw.industry_tags && !validIndustries(raw.industry_tags)) problems.push(`${where}: unknown industry tag`);
    return {
      id: stableId(`news:${raw.source_url}`),
      title: raw.title?.trim() ?? '',
      summary,
      source_name: raw.source_name?.trim() || defaultSource,
      source_url: raw.source_url,
      published_at: isIsoDate(raw.published_at) ? new Date(raw.published_at).toISOString() : raw.published_at,
      topic: raw.topic,
      industry_tags: raw.industry_tags ?? [],
      keywords: (raw.keywords ?? []).map((k) => k.toLowerCase()),
      import_source: 'manual' as const,
    };
  });
  if (problems.length) throw new Error(`Manual news file has problems:\n  - ${problems.join('\n  - ')}`);
  return { items, summary: file.week_summary?.trim() ?? '' };
}

export function parseCuratedEvents(file: CuratedEventsFile, now: Date): EventItem[] {
  const problems: string[] = [];
  const events = file.map((raw, i) => {
    const where = `[${i}]`;
    if (!raw.title?.trim()) problems.push(`${where}: title is required`);
    if (!raw.organiser?.trim()) problems.push(`${where}: organiser is required`);
    if (!isHttps(raw.url)) problems.push(`${where}: url must be an https link to the event page`);
    if (!isIsoDate(raw.starts_at) || !isIsoDate(raw.ends_at)) problems.push(`${where}: starts_at and ends_at must be dates`);
    else if (Date.parse(raw.ends_at) < Date.parse(raw.starts_at)) problems.push(`${where}: ends before it starts`);
    if (!EVENT_FORMATS.includes(raw.format as EventFormat)) problems.push(`${where}: format must be one of ${EVENT_FORMATS.join(', ')}`);
    if (!Number.isInteger(raw.price_cents) || raw.price_cents < 0) problems.push(`${where}: price_cents must be a whole number, 0 for free`);
    if (raw.industry_tags && !validIndustries(raw.industry_tags)) problems.push(`${where}: unknown industry tag`);
    // Copy known columns only: an extra key in the file would otherwise reach the database.
    return {
      id: stableId(`event:${raw.url}:${raw.starts_at}`),
      title: raw.title?.trim() ?? '',
      starts_at: isIsoDate(raw.starts_at) ? new Date(raw.starts_at).toISOString() : raw.starts_at,
      ends_at: isIsoDate(raw.ends_at) ? new Date(raw.ends_at).toISOString() : raw.ends_at,
      format: raw.format,
      price_cents: raw.price_cents,
      organiser: raw.organiser?.trim() ?? '',
      url: raw.url,
      description: raw.description ?? '',
      city: raw.city ?? null,
      venue: raw.venue ?? null,
      currency: raw.currency ?? 'EUR',
      industry_tags: raw.industry_tags ?? [],
      source: 'curated' as const,
      last_updated: now.toISOString(),
    };
  });
  if (problems.length) throw new Error(`Curated events file has problems:\n  - ${problems.join('\n  - ')}`);
  return events;
}
