import { describe, expect, it } from 'vitest';
import { CONTENT_TYPES } from '../backend/types';
import { SUGGESTION_POOL } from '../data/competitors';
import { INDUSTRIES } from '../../onboarding/config';
import { makeCompany, makeCompetitor } from '../test-utils';
import { addWeeks } from './dates';
import { MAX_COMPETITORS, MIN_COMPETITORS, accepted, sampleInsight, sampleInsightsForWeek, suggestCompetitors } from './competitors';

describe('competitor limits', () => {
  it('asks for 3 to 5 competitors', () => {
    expect(MIN_COMPETITORS).toBe(3);
    expect(MAX_COMPETITORS).toBe(5);
  });

  it('accepted() ignores removed rows', () => {
    const list = [makeCompetitor('a'), makeCompetitor('b', { status: 'removed' })];
    expect(accepted(list).map((c) => c.instagram)).toEqual(['a']);
  });
});

describe('suggestCompetitors', () => {
  const company = makeCompany({ industries: ['food_beverage'] });
  const pool = SUGGESTION_POOL.food_beverage;

  it('suggests from the company’s industry', () => {
    const suggestions = suggestCompetitors(company, []);
    expect(suggestions.length).toBeGreaterThan(0);
    for (const s of suggestions) expect(pool.map((p) => p.instagram)).toContain(s.instagram);
  });

  it('skips handles already added and suggestions already dismissed', () => {
    const added = makeCompetitor(pool[0].instagram);
    const dismissed = makeCompetitor(pool[1].instagram, { status: 'removed', origin: 'suggested' });
    const handles = suggestCompetitors(company, [added, dismissed]).map((s) => s.instagram);
    expect(handles).not.toContain(pool[0].instagram);
    expect(handles).not.toContain(pool[1].instagram);
  });

  it('matches handles case-insensitively', () => {
    const handles = suggestCompetitors(company, [makeCompetitor(pool[0].instagram.toUpperCase())]).map((s) => s.instagram);
    expect(handles).not.toContain(pool[0].instagram);
  });

  it('mixes both industries for a company in two', () => {
    const handles = suggestCompetitors(makeCompany({ industries: ['food_beverage', 'beauty'] }), [], 4).map((s) => s.instagram);
    expect(handles.some((h) => SUGGESTION_POOL.food_beverage.some((p) => p.instagram === h))).toBe(true);
    expect(handles.some((h) => SUGGESTION_POOL.beauty.some((p) => p.instagram === h))).toBe(true);
  });

  it('respects the count and never repeats', () => {
    const suggestions = suggestCompetitors(makeCompany({ industries: [...INDUSTRIES] }), [], 6);
    expect(suggestions).toHaveLength(6);
    expect(new Set(suggestions.map((s) => s.instagram)).size).toBe(6);
  });

  it('runs out gracefully', () => {
    const all = pool.map((p) => makeCompetitor(p.instagram));
    expect(suggestCompetitors(company, all)).toEqual([]);
  });
});

describe('sample analysis', () => {
  const subjects = ['example.roasters', 'example.bakery', 'a', 'brand_with.dots', 'example.yogaloft'];
  const weeks = Array.from({ length: 12 }, (_, i) => addWeeks('2026-10-05', i));

  it('content mix is whole percentages that add up to 100', () => {
    for (const handle of subjects) {
      for (const week of weeks) {
        const insight = sampleInsight({ companyId: 'c', competitorId: 'x', name: 'X', handle, industries: ['food_beverage'] }, week);
        const values = CONTENT_TYPES.map((t) => insight.content_mix[t]);
        expect(values.reduce((a, b) => a + b, 0)).toBe(100);
        for (const v of values) {
          expect(Number.isInteger(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('is deterministic for the same account and week', () => {
    const subject = { companyId: 'c', competitorId: 'x', name: 'X', handle: 'example.bakery', industries: ['food_beverage'] as const };
    expect(sampleInsight(subject, '2026-12-07')).toEqual(sampleInsight(subject, '2026-12-07'));
    expect(sampleInsight(subject, '2026-12-07').id).not.toBe(sampleInsight(subject, '2026-12-14').id);
  });

  it('has top posts sorted by engagement, inside the covered week', () => {
    const insight = sampleInsight({ companyId: 'c', competitorId: 'x', name: 'X', handle: 'example.bakery', industries: ['food_beverage'] }, '2026-12-07');
    const rates = insight.top_posts.map((p) => p.engagement_rate);
    expect(rates).toEqual([...rates].sort((a, b) => b - a));
    for (const post of insight.top_posts) {
      expect(post.posted_at >= '2026-11-30').toBe(true);
      expect(post.posted_at < '2026-12-07').toBe(true);
    }
  });

  it('covers the company itself plus each accepted competitor, with a suggestion for each competitor', () => {
    const competitors = [makeCompetitor('one'), makeCompetitor('two'), makeCompetitor('gone', { status: 'removed' })];
    const insights = sampleInsightsForWeek(makeCompany(), competitors, '2026-12-07');
    expect(insights.map((i) => i.competitor_id)).toEqual([null, 'competitor-one', 'competitor-two']);
    expect(insights[0].suggestion).toBe('');
    for (const i of insights.slice(1)) {
      expect(i.suggestion.length).toBeGreaterThan(20);
      expect(i.source).toBe('sample');
    }
  });

  it('skips the "You" column when the company has no Instagram handle', () => {
    const insights = sampleInsightsForWeek(makeCompany({ instagram_handle: null }), [makeCompetitor('one')], '2026-12-07');
    expect(insights.map((i) => i.competitor_id)).toEqual(['competitor-one']);
  });
});
