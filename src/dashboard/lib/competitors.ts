/*
 * Competitor rules and the SAMPLE analysis generator. Until a social media data
 * provider is connected, the weekly job (and the demo backend) use
 * sampleInsight() to produce believable, clearly labelled numbers.
 * Shared with Node: no DOM, imports keep their .ts extension.
 */
import {
  CONTENT_TYPES,
  type Company,
  type Competitor,
  type CompetitorInsight,
  type ContentType,
  type IndustryId,
  type ToneKey,
  type TopPost,
  type WeekKey,
  type Weekday,
} from '../backend/types.ts';
import { FLAVOUR_OF, FLAVOUR_POOLS, SUGGESTION_POOL, type Flavour, type SuggestedCompetitor } from '../data/competitors.ts';
import { WEEKDAYS, addDays, parseDateKey } from './dates.ts';
import { between, pick, pickSome, rng, stableId } from './seed.ts';

export const MIN_COMPETITORS = 3;
export const MAX_COMPETITORS = 5;

const ALL_TONES: ToneKey[] = ['playful', 'expert', 'warm', 'bold', 'calm', 'witty', 'inspiring', 'straightforward'];

export const accepted = (competitors: Competitor[]) => competitors.filter((c) => c.status === 'accepted');

export function flavourFor(industries: readonly IndustryId[]): Flavour {
  return FLAVOUR_OF[industries[0] ?? 'other'];
}

/**
 * Sample suggestions for the company's industries, skipping any brand it has
 * already added or dismissed (removed rows are kept for exactly this reason).
 */
export function suggestCompetitors(company: Pick<Company, 'industries'>, competitors: Competitor[], count = 4): SuggestedCompetitor[] {
  const taken = new Set(competitors.map((c) => c.instagram.toLowerCase()));
  const industries: IndustryId[] = company.industries.length ? [...company.industries] : ['other'];
  const pools = industries.map((id) => SUGGESTION_POOL[id].filter((s) => !taken.has(s.instagram)));
  const out: SuggestedCompetitor[] = [];
  // Round-robin, so a company in two industries sees both.
  for (let i = 0; out.length < count && pools.some((pool) => i < pool.length); i++) {
    for (const pool of pools) {
      if (pool[i] && out.length < count && !out.some((s) => s.instagram === pool[i].instagram)) out.push(pool[i]);
    }
  }
  return out;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Integer percentages that always add up to 100. */
function toPercentages(weights: Record<ContentType, number>): Record<ContentType, number> {
  const total = CONTENT_TYPES.reduce((sum, type) => sum + weights[type], 0);
  const exact = CONTENT_TYPES.map((type) => ({ type, value: (weights[type] / total) * 100 }));
  const result = Object.fromEntries(exact.map(({ type, value }) => [type, Math.floor(value)])) as Record<ContentType, number>;
  let missing = 100 - CONTENT_TYPES.reduce((sum, type) => sum + result[type], 0);
  for (const { type } of [...exact].sort((a, b) => (b.value % 1) - (a.value % 1))) {
    if (missing-- <= 0) break;
    result[type] += 1;
  }
  return result;
}

const PLURAL_DAYS: Record<Weekday, string> = {
  mon: 'Mondays',
  tue: 'Tuesdays',
  wed: 'Wednesdays',
  thu: 'Thursdays',
  fri: 'Fridays',
  sat: 'Saturdays',
  sun: 'Sundays',
};

/** One concrete, free thing to try this week. Stored with the insight, like the job would. */
export function suggestionFor(name: string, insight: Pick<CompetitorInsight, 'content_mix' | 'posting_times' | 'topics'>, random: () => number): string {
  const days = insight.posting_times.best_days.map((d) => PLURAL_DAYS[d]).join(' and ');
  const topic = (insight.topics.topics[0] ?? 'their products').toLowerCase();
  const tag = insight.topics.hashtags[0];
  const mix = insight.content_mix;
  if (tag && random() < 0.2) return `${name} uses ${tag} on most posts. Pick one hashtag of your own and use it on every post this week.`;
  if (mix.reel >= 40) return `${name} posts short reels on ${days}. Try a similar 15-second format this week.`;
  if (mix.carousel >= 32) return `${name}’s carousels about ${topic} get the most saves. Turn your most common customer question into a five-slide carousel this week.`;
  if (mix.story >= 30) return `${name} runs story polls several times a week. Add one poll to your stories this week to learn what customers want.`;
  return `${name} gets the most engagement around ${insight.posting_times.best_hour}:00 on ${days}. Schedule your next post for then.`;
}

interface Subject {
  companyId: string;
  /** Null for the company's own account. */
  competitorId: string | null;
  name: string;
  handle: string;
  industries: readonly IndustryId[];
}

/**
 * SAMPLE analysis of one account for the week whose report is created on `week`
 * (covering the 7 days before it). Stable traits come from the handle, so the
 * same account keeps its personality from week to week; the numbers wobble a bit.
 */
export function sampleInsight(subject: Subject, week: WeekKey): CompetitorInsight {
  const own = subject.competitorId === null;
  const pool = FLAVOUR_POOLS[flavourFor(subject.industries)];
  const persona = rng(`persona:${subject.handle}`);
  const weekly = rng(`week:${subject.handle}:${week}`);

  const favourite = pick(persona, ['reel', 'reel', 'carousel', 'carousel', 'static', 'story'] as const);
  const frequencyBase = own ? between(persona, 1, 3.2) : between(persona, 2.5, 8);
  const engagementBase = between(persona, 1.4, 5.6);
  const bestDays = pickSome(persona, ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'tue', 'thu'] as const, 3)
    .filter((d, i, all) => all.indexOf(d) === i)
    .slice(0, 2)
    .sort((a, b) => WEEKDAYS.indexOf(a) - WEEKDAYS.indexOf(b));
  const bestHour = pick(persona, [8, 9, 12, 13, 17, 18, 19, 20]);
  const tones = [pick(persona, pool.tones), pick(persona, ALL_TONES)].filter((t, i, all) => all.indexOf(t) === i);
  const topics = pickSome(persona, pool.topics, 3);
  const brandTag = `#${subject.handle.replace(/[^a-z0-9]/gi, '')}`;
  const hashtags = [...pickSome(persona, pool.hashtags, 3), brandTag];

  const weights = Object.fromEntries(
    CONTENT_TYPES.map((type) => [type, between(weekly, 0.4, 1.2) * (type === favourite ? 2.6 : 1)]),
  ) as Record<ContentType, number>;
  const contentMix = toPercentages(weights);
  const engagement = round1(engagementBase * between(weekly, 0.85, 1.15));

  const dayWeights = WEEKDAYS.map((day) => (0.15 + weekly() * 0.3) * (bestDays.includes(day) ? 3 : 1));
  const dayTotal = dayWeights.reduce((a, b) => a + b, 0);
  const byDay = dayWeights.map((w) => Math.round((w / dayTotal) * 100) / 100);

  const coveredMonday = addDays(parseDateKey(week), -7);
  const topPosts: TopPost[] = Array.from({ length: 3 }, () => {
    let roll = weekly() * 100;
    const type = CONTENT_TYPES.find((t) => (roll -= contentMix[t]) < 0) ?? favourite;
    const day = weekly() < 0.7 ? WEEKDAYS.indexOf(pick(weekly, bestDays)) : Math.floor(weekly() * 7);
    const postedAt = addDays(coveredMonday, day);
    postedAt.setUTCHours(bestHour - 2, Math.floor(weekly() * 50), 0, 0);
    const rate = round1(engagement * between(weekly, 1.1, 1.9));
    const likes = Math.round(between(weekly, 60, 700) * (rate / 3));
    return {
      type,
      caption: pick(weekly, pool.posts[type]),
      posted_at: postedAt.toISOString(),
      likes,
      comments: Math.max(1, Math.round(likes * between(weekly, 0.03, 0.12))),
      engagement_rate: rate,
    };
  }).sort((a, b) => b.engagement_rate - a.engagement_rate);

  const partial = {
    content_mix: contentMix,
    posting_times: { by_day: byDay, best_days: bestDays, best_hour: bestHour },
    topics: { topics, hashtags },
  };

  return {
    id: stableId(`insight:${subject.companyId}:${subject.competitorId ?? 'self'}:${week}`),
    company_id: subject.companyId,
    competitor_id: subject.competitorId,
    week,
    posting_frequency: round1(frequencyBase * between(weekly, 0.8, 1.2)),
    engagement_rate: engagement,
    content_mix: contentMix,
    top_posts: topPosts,
    topics: partial.topics,
    tone: tones,
    posting_times: partial.posting_times,
    suggestion: own ? '' : suggestionFor(subject.name, partial, weekly),
    source: 'sample',
    created_at: new Date(parseDateKey(week).getTime() + 6 * 60 * 60 * 1000).toISOString(),
  };
}

/** Insights for the company itself (if it has an Instagram handle) and each accepted competitor. */
export function sampleInsightsForWeek(company: Company, competitors: Competitor[], week: WeekKey): CompetitorInsight[] {
  const out: CompetitorInsight[] = [];
  if (company.instagram_handle) {
    out.push(
      sampleInsight(
        { companyId: company.id, competitorId: null, name: company.name ?? 'You', handle: company.instagram_handle.replace(/^@/, ''), industries: company.industries },
        week,
      ),
    );
  }
  for (const competitor of accepted(competitors)) {
    out.push(
      sampleInsight(
        { companyId: company.id, competitorId: competitor.id, name: competitor.name, handle: competitor.instagram, industries: company.industries },
        week,
      ),
    );
  }
  return out;
}
