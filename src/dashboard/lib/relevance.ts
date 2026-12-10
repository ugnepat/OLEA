/*
 * How the weekly digest picks and explains stories for one company.
 * Shared with Node (jobs/weekly.ts): no DOM, imports keep their .ts extension.
 */
import type { Company, DigestReason, IndustryId, NewsItem, NewsTopic } from '../backend/types.ts';
import { hashString } from './seed.ts';

export const DIGEST_MIN = 5;
export const DIGEST_MAX = 10;
/** Stories scoring at least this are "relevant"; the digest tops up to DIGEST_MIN if too few are. */
export const RELEVANT_SCORE = 45;

/** How useful each topic usually is to a small company, before personalising. */
const TOPIC_BASE: Record<NewsTopic, number> = {
  social_influencers: 24,
  brand_strategy: 22,
  world_trends: 16,
  data_tech: 14,
  ad_tech: 12,
  sports_marketing: 6,
};

const STOPWORDS = new Set(
  'a about after again all also an and any are as at be because been before being but by can could did do does doing for from get gets got had has have help helps how i if in into is it its just like make makes many more most much need needs not of off on once one only or other our out over own same so some such than that the their them then there these they this those through to too under until up very was way we were what when where which while who why will with would you your every week weeks day days time times small big new best good great lot lots people customers customer company companies business businesses'.split(
    ' ',
  ),
);

/** Lower-case word stems from the parts of the profile that describe the business. */
export function profileKeywords(company: Pick<Company, 'description' | 'biggest_problem' | 'other_industry'>): string[] {
  const text = [company.description, company.biggest_problem, company.other_industry].filter(Boolean).join(' ').toLowerCase();
  const words = text.match(/\p{L}[\p{L}\p{N}'’-]*/gu) ?? [];
  const out = new Set<string>();
  for (const raw of words) {
    const word = raw.replace(/['’].*$/, '');
    if (word.length < 4 || STOPWORDS.has(word)) continue;
    out.add(word);
  }
  return [...out];
}

/** "deliver" matches "delivery", "subscriptions" matches "subscription". */
function sameStem(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 4 && long.startsWith(short) && long.length - short.length <= 3;
}

export interface ScoredStory {
  item: NewsItem;
  score: number;
  reason: DigestReason;
}

export function scoreStory(item: NewsItem, company: Pick<Company, 'industries'>, keywords: string[]): ScoredStory {
  let score = TOPIC_BASE[item.topic];
  const industry = company.industries.find((id: IndustryId) => item.industry_tags.includes(id));
  if (industry) score += 40;
  else if (item.industry_tags.length === 0) score += 12;

  const matched = item.keywords.filter((k) => keywords.some((word) => sameStem(k, word)));
  score += Math.min(matched.length, 2) * 12;
  // Tiny, stable tie-breaker so equal scores don't always sort the same way.
  score += hashString(item.id) % 4;
  score = Math.min(98, score);

  let reason: DigestReason;
  if (industry) reason = { kind: 'industry', industry };
  else if (matched.length) reason = { kind: 'keyword', keyword: matched[0] };
  else if (item.topic === 'social_influencers' || item.topic === 'brand_strategy') reason = { kind: 'topic', topic: item.topic };
  else reason = { kind: 'general' };
  return { item, score, reason };
}

/** The 5–10 most relevant stories, best first. */
export function rankForDigest(items: NewsItem[], company: Pick<Company, 'industries' | 'description' | 'biggest_problem' | 'other_industry'>): ScoredStory[] {
  const keywords = profileKeywords(company);
  const scored = items
    .map((item) => scoreStory(item, company, keywords))
    .sort((a, b) => b.score - a.score || b.item.published_at.localeCompare(a.item.published_at));
  const relevant = scored.filter((s) => s.score >= RELEVANT_SCORE).length;
  return scored.slice(0, Math.min(DIGEST_MAX, Math.max(DIGEST_MIN, relevant)));
}
