import { describe, expect, it } from 'vitest';
import { EXAMPLE_MENTORS } from '../src/dashboard/data/mentors';
import { sampleNewsForDigest } from '../src/dashboard/data/news';
import { DIGEST_MAX, DIGEST_MIN } from '../src/dashboard/lib/relevance';
import { makeCompany, makeCompetitor } from '../src/dashboard/test-utils';
import { MemoryStore, exampleCompany, nowForWeek, parseArgs, runWeekly, type RunOptions } from './run';

const WEEK = '2026-12-07';
const options = (patch: Partial<RunOptions> = {}): RunOptions => ({
  week: WEEK,
  now: new Date('2026-12-07T05:00:00Z'),
  news: { kind: 'sample' },
  events: { kind: 'sample' },
  ...patch,
});

function seeded() {
  const a = makeCompany({ id: '00000000-0000-4000-a000-00000000000a', name: 'A' });
  const b = makeCompany({ id: '00000000-0000-4000-a000-00000000000b', name: 'B', industries: ['tech_software'], instagram_handle: null });
  const unfinished = makeCompany({ id: '00000000-0000-4000-a000-00000000000c', onboarding_step: 2 });
  const competitors = [
    makeCompetitor('one', { id: 'c1', company_id: a.id }),
    makeCompetitor('two', { id: 'c2', company_id: a.id }),
    makeCompetitor('gone', { id: 'c3', company_id: a.id, status: 'removed' }),
    makeCompetitor('bee', { id: 'c4', company_id: b.id }),
  ];
  return { a, b, store: new MemoryStore({ companies: [a, b, unfinished], competitors }) };
}

describe('runWeekly', () => {
  it('fills mentors, news, events, digests and insights', async () => {
    const { a, b, store } = seeded();
    const report = await runWeekly(store, options());

    expect(store.tables.mentors.map((m) => m.id)).toEqual(EXAMPLE_MENTORS.map((m) => m.id));
    expect(store.tables.news_items).toHaveLength(sampleNewsForDigest(WEEK).items.length);
    expect(store.tables.events.length).toBeGreaterThan(0);

    // Only companies that finished onboarding.
    expect(report.companies.map((c) => c.companyId)).toEqual([a.id, b.id]);
    expect(store.digests.map((d) => d.company_id)).toEqual([a.id, b.id]);
    for (const digest of store.digests) {
      expect(digest.week_start).toBe(WEEK);
      expect(digest.summary).toBe(sampleNewsForDigest(WEEK).summary);
      const items = store.digestItems.filter((i) => i.digest_id === digest.id);
      expect(items.length).toBeGreaterThanOrEqual(DIGEST_MIN);
      expect(items.length).toBeLessThanOrEqual(DIGEST_MAX);
      expect(items.map((i) => i.rank)).toEqual(items.map((_, i) => i + 1));
    }

    // A: own account + 2 accepted competitors (removed one skipped). B: no Instagram, 1 competitor.
    const insightsFor = (id: string) => store.tables.competitor_insights.filter((i) => i.company_id === id);
    expect(insightsFor(a.id).map((i) => i.competitor_id)).toEqual([null, 'c1', 'c2']);
    expect(insightsFor(b.id).map((i) => i.competitor_id)).toEqual(['c4']);
    expect(report.warnings).toEqual([]);
  });

  it('is safe to run twice: no duplicates, same digest id, items replaced', async () => {
    const { store } = seeded();
    await runWeekly(store, options());
    const firstIds = store.digests.map((d) => d.id);
    const counts = [store.tables.news_items.length, store.tables.events.length, store.tables.competitor_insights.length, store.digestItems.length];
    await runWeekly(store, options({ now: new Date('2026-12-07T09:00:00Z') }));
    expect(store.digests.map((d) => d.id)).toEqual(firstIds);
    expect([store.tables.news_items.length, store.tables.events.length, store.tables.competitor_insights.length, store.digestItems.length]).toEqual(counts);
    expect(store.digests[0].generated_at).toBe('2026-12-07T09:00:00.000Z');
  });

  it('--company limits digests and insights to one company', async () => {
    const { b, store } = seeded();
    const report = await runWeekly(store, options({ companyId: b.id }));
    expect(report.companies.map((c) => c.companyId)).toEqual([b.id]);
    expect(new Set(store.tables.competitor_insights.map((i) => i.company_id))).toEqual(new Set([b.id]));
  });

  it('warns about an unknown company', async () => {
    const { store } = seeded();
    const report = await runWeekly(store, options({ companyId: '00000000-0000-4000-a000-0000000000ff' }));
    expect(report.companies).toEqual([]);
    expect(report.warnings[0]).toMatch(/not found/);
  });

  it('skips digests, but still makes insights, when the covered week has no news', async () => {
    const { store } = seeded();
    const file = { items: [{ title: 'Old', summary: 'Old news.', source_url: 'https://example.com/old', published_at: '2026-10-01T10:00:00Z', topic: 'ad_tech' as const }] };
    const report = await runWeekly(store, options({ news: { kind: 'manual', file } }));
    expect(store.digests).toEqual([]);
    expect(report.companies.every((c) => c.digestStories === null && c.insights > 0)).toBe(true);
    expect(report.warnings[0]).toMatch(/No news published between 2026-11-30 and 2026-12-06/);
  });

  it('uses news already stored from earlier imports in the covered week', async () => {
    const { store } = seeded();
    await runWeekly(store, options({ news: { kind: 'manual', file: { items: [{ title: 'Earlier import', summary: 'Imported on Wednesday.', source_url: 'https://example.com/wed', published_at: '2026-12-02T10:00:00Z', topic: 'brand_strategy' }] } } }));
    await runWeekly(store, options());
    const titles = store.digestItems.map((i) => store.tables.news_items.find((n) => n.id === i.news_item_id)?.title);
    expect(titles).toContain('Earlier import');
  });

  it('refuses an invalid manual file and writes nothing after mentors', async () => {
    const { store } = seeded();
    const file = { items: [{ title: 'Bad', summary: 'x', source_url: 'http://insecure', published_at: '2026-12-01', topic: 'ad_tech' as const, body: 'article text' }] };
    await expect(runWeekly(store, options({ news: { kind: 'manual', file } }))).rejects.toThrow('Manual news file has problems');
    expect(store.tables.news_items).toEqual([]);
    expect(store.digests).toEqual([]);
  });

  it('the dry-run example company produces a digest and four insights', async () => {
    const { company, competitors } = exampleCompany();
    const store = new MemoryStore({ companies: [company], competitors });
    const report = await runWeekly(store, options());
    expect(report.companies[0].digestStories).toBeGreaterThanOrEqual(DIGEST_MIN);
    expect(report.companies[0].insights).toBe(4);
  });
});

describe('parseArgs', () => {
  const now = new Date('2026-12-10T12:00:00Z');

  it('defaults to this week, for real', () => {
    expect(parseArgs([], now)).toEqual({ dryRun: false, week: '2026-12-07' });
  });

  it('reads every option', () => {
    const id = '00000000-0000-4000-a000-000000000001';
    expect(parseArgs(['--dry-run', '--company', id, '--week', '2026-11-30'], now)).toEqual({ dryRun: true, companyId: id, week: '2026-11-30' });
  });

  it.each<[string[], RegExp]>([
    [['--week', '2026-12-08'], /must be a Monday.*2026-12-07/],
    [['--week', '2026-02-30'], /date like/],
    [['--week', '7 Dec'], /date like/],
    [['--week'], /needs a value/],
    [['--company', 'acme'], /uuid/],
    [['--company', '--dry-run'], /needs a value/],
    [['--force'], /Unknown option/],
  ])('rejects %j', (argv, message) => {
    expect(() => parseArgs(argv, now)).toThrow(message);
  });
});

describe('nowForWeek', () => {
  it('uses the real time for this week, and Monday 06:00 UTC for any other week', () => {
    const real = new Date('2026-12-10T12:00:00Z');
    expect(nowForWeek('2026-12-07', real)).toBe(real);
    expect(nowForWeek('2026-11-30', real).toISOString()).toBe('2026-11-30T06:00:00.000Z');
  });
});
