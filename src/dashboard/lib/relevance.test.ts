import { describe, expect, it } from 'vitest';
import type { IndustryId, NewsItem } from '../backend/types';
import { sampleNewsForDigest } from '../data/news';
import { INDUSTRIES } from '../../onboarding/config';
import { makeCompany } from '../test-utils';
import { addWeeks } from './dates';
import { DIGEST_MAX, DIGEST_MIN, profileKeywords, rankForDigest, scoreStory } from './relevance';

function story(patch: Partial<NewsItem> = {}): NewsItem {
  return {
    id: 'story-1',
    title: 'A story',
    summary: 'One sentence we wrote.',
    source_name: 'Marketing Brew',
    source_url: 'https://www.marketingbrew.com/',
    published_at: '2026-12-01T13:00:00.000Z',
    topic: 'ad_tech',
    industry_tags: [],
    keywords: [],
    import_source: 'sample',
    ...patch,
  };
}

describe('profileKeywords', () => {
  it('keeps meaningful words and drops stopwords and short words', () => {
    const words = profileKeywords({ description: 'We roast coffee for our café and sell it online.', biggest_problem: null, other_industry: null });
    expect(words).toEqual(expect.arrayContaining(['roast', 'coffee', 'café', 'sell', 'online']));
    expect(words).not.toContain('we');
    expect(words).not.toContain('for');
    expect(words).not.toContain('and');
  });

  it('copes with an empty profile', () => {
    expect(profileKeywords({ description: null, biggest_problem: null, other_industry: null })).toEqual([]);
  });
});

describe('scoreStory', () => {
  const company = makeCompany();

  it('an industry match beats an untagged story, which beats another industry', () => {
    const mine = scoreStory(story({ industry_tags: ['food_beverage'] }), company, []);
    const general = scoreStory(story({ industry_tags: [] }), company, []);
    const other = scoreStory(story({ industry_tags: ['tech_software'] }), company, []);
    expect(mine.score).toBeGreaterThan(general.score);
    expect(general.score).toBeGreaterThan(other.score);
    expect(mine.reason).toEqual({ kind: 'industry', industry: 'food_beverage' });
  });

  it('explains a keyword match, matching word stems', () => {
    // The documented cases: "deliver" ↔ "delivery", "subscriptions" ↔ "subscription".
    const scored = scoreStory(story({ keywords: ['delivery'] }), company, ['deliver']);
    expect(scored.reason).toEqual({ kind: 'keyword', keyword: 'delivery' });
    expect(scored.score).toBeGreaterThan(scoreStory(story(), company, ['deliver']).score);
    expect(scoreStory(story({ keywords: ['subscription'] }), company, ['subscriptions']).reason.kind).toBe('keyword');
    expect(scoreStory(story({ keywords: ['coffee'] }), company, ['cof']).reason.kind).toBe('general'); // too short to count
  });

  it('falls back to a topic or general reason', () => {
    expect(scoreStory(story({ topic: 'brand_strategy' }), company, []).reason).toEqual({ kind: 'topic', topic: 'brand_strategy' });
    expect(scoreStory(story({ topic: 'ad_tech' }), company, []).reason).toEqual({ kind: 'general' });
  });

  it('stays within 0–98 even with every bonus', () => {
    const scored = scoreStory(story({ topic: 'social_influencers', industry_tags: ['food_beverage'], keywords: ['coffee', 'café', 'roast'] }), company, ['coffee', 'café', 'roast']);
    expect(scored.score).toBeLessThanOrEqual(98);
    expect(scored.score).toBeGreaterThanOrEqual(0);
  });
});

describe('rankForDigest gives 5–10 stories', () => {
  const weeks = [0, 1, 2, 3].map((i) => addWeeks('2026-12-07', i)); // all four sample sets
  const industries: IndustryId[][] = [...INDUSTRIES.map((id) => [id]), ['food_beverage', 'retail'], []];

  for (const week of weeks) {
    for (const ids of industries) {
      it(`week ${week}, industries [${ids.join(', ')}]`, () => {
        const { items } = sampleNewsForDigest(week);
        const ranked = rankForDigest(items, makeCompany({ industries: ids }));
        expect(ranked.length).toBeGreaterThanOrEqual(DIGEST_MIN);
        expect(ranked.length).toBeLessThanOrEqual(DIGEST_MAX);
        const scores = ranked.map((s) => s.score);
        expect(scores).toEqual([...scores].sort((a, b) => b - a));
        expect(new Set(ranked.map((s) => s.item.id)).size).toBe(ranked.length);
      });
    }
  }

  it('caps at 10 when many stories are relevant', () => {
    const items = Array.from({ length: 15 }, (_, i) => story({ id: `s${i}`, industry_tags: ['food_beverage'], topic: 'social_influencers' }));
    expect(rankForDigest(items, makeCompany())).toHaveLength(DIGEST_MAX);
  });

  it('tops up to 5 when few stories are relevant', () => {
    const items = Array.from({ length: 8 }, (_, i) => story({ id: `s${i}`, industry_tags: ['tech_software'], topic: 'sports_marketing' }));
    expect(rankForDigest(items, makeCompany({ description: null, biggest_problem: null }))).toHaveLength(DIGEST_MIN);
  });

  it('returns everything when fewer than 5 stories exist', () => {
    expect(rankForDigest([story({ id: 'a' }), story({ id: 'b' })], makeCompany())).toHaveLength(2);
  });

  it('puts the company’s industry first', () => {
    const { items } = sampleNewsForDigest('2026-12-07');
    const [top] = rankForDigest(items, makeCompany({ industries: ['food_beverage'] }));
    expect(top.item.industry_tags).toContain('food_beverage');
  });
});
