import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SUMMARY_MAX, parseCuratedEvents, parseManualNews, type CuratedEventsFile, type ManualNewsFile } from './entries';

const json = (name: string) => JSON.parse(readFileSync(new URL(`./data/${name}`, import.meta.url), 'utf8'));
const now = new Date('2026-12-07T05:00:00Z');

type NewsRow = ManualNewsFile['items'][number];
const newsRow = (patch: Partial<NewsRow> & Record<string, unknown> = {}): NewsRow => ({
  title: 'Retail media opens up',
  summary: 'Retailers are lowering minimum spends for ads on their own sites.',
  source_url: 'https://www.example.com/article-1',
  published_at: '2026-12-01T13:00:00Z',
  topic: 'ad_tech',
  ...patch,
});

type EventRow = CuratedEventsFile[number];
const eventRow = (patch: Partial<EventRow> = {}): EventRow => ({
  title: 'Example Meetup',
  description: 'An evening for founders.',
  starts_at: '2027-01-14T16:00:00Z',
  ends_at: '2027-01-14T18:00:00Z',
  city: 'Vilnius',
  venue: 'Somewhere',
  format: 'meetup',
  price_cents: 0,
  currency: 'EUR',
  organiser: 'Example Club',
  url: 'https://example.com/event-1',
  industry_tags: [],
  ...patch,
});

describe('parseManualNews', () => {
  it('accepts the example file', () => {
    const { items, summary } = parseManualNews(json('news.example.json'));
    expect(items.length).toBeGreaterThanOrEqual(5);
    expect(summary.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.import_source).toBe('manual');
      expect(item.source_name).toBe('Marketing Brew');
    }
  });

  it('stores only title, date, link, our summary and tags', () => {
    const [item] = parseManualNews({ items: [newsRow({ keywords: ['Retail', 'ADS'] })] }).items;
    expect(Object.keys(item).sort()).toEqual(
      ['id', 'title', 'summary', 'source_name', 'source_url', 'published_at', 'topic', 'industry_tags', 'keywords', 'import_source'].sort(),
    );
    expect(item.keywords).toEqual(['retail', 'ads']);
    expect(item.published_at).toBe('2026-12-01T13:00:00.000Z');
  });

  it('gives the same article the same id on every run', () => {
    const a = parseManualNews({ items: [newsRow()] }).items[0];
    const b = parseManualNews({ items: [newsRow({ title: 'Edited title' })] }).items[0];
    const c = parseManualNews({ items: [newsRow({ source_url: 'https://www.example.com/article-2' })] }).items[0];
    expect(a.id).toBe(b.id);
    expect(a.id).not.toBe(c.id);
  });

  it.each(['text', 'body', 'content', 'article', 'excerpt', 'html'])('rejects a "%s" field (no article text)', (field) => {
    expect(() => parseManualNews({ items: [newsRow({ [field]: 'Pasted article…' })] })).toThrow(`has "${field}"`);
  });

  it(`rejects summaries over ${SUMMARY_MAX} characters`, () => {
    expect(() => parseManualNews({ items: [newsRow({ summary: 'x'.repeat(SUMMARY_MAX + 1) })] })).toThrow('max 280');
    expect(() => parseManualNews({ items: [newsRow({ summary: 'x'.repeat(SUMMARY_MAX) })] })).not.toThrow();
  });

  it('requires an https link', () => {
    expect(() => parseManualNews({ items: [newsRow({ source_url: 'http://www.example.com/a' })] })).toThrow('https');
    expect(() => parseManualNews({ items: [newsRow({ source_url: 'javascript:alert(1)' })] })).toThrow('https');
  });

  it('checks title, summary, date, topic and industry tags', () => {
    expect(() => parseManualNews({ items: [newsRow({ title: ' ' })] })).toThrow('title is required');
    expect(() => parseManualNews({ items: [newsRow({ summary: '' })] })).toThrow('summary is required');
    expect(() => parseManualNews({ items: [newsRow({ published_at: 'last Tuesday' })] })).toThrow('published_at');
    expect(() => parseManualNews({ items: [newsRow({ topic: 'gossip' as never })] })).toThrow('topic must be one of');
    expect(() => parseManualNews({ items: [newsRow({ industry_tags: ['space_travel' as never] })] })).toThrow('unknown industry');
  });

  it('lists every problem at once', () => {
    try {
      parseManualNews({ items: [newsRow({ title: '' }), newsRow({ source_url: 'http://x' })] });
      expect.unreachable();
    } catch (error) {
      expect((error as Error).message).toContain('items[0]: title is required');
      expect((error as Error).message).toContain('items[1]: source_url');
    }
  });
});

describe('parseCuratedEvents', () => {
  it('accepts the example file', () => {
    const events = parseCuratedEvents(json('events.example.json'), now);
    expect(events.length).toBeGreaterThanOrEqual(3);
    for (const e of events) {
      expect(e.source).toBe('curated');
      expect(e.last_updated).toBe(now.toISOString());
    }
  });

  it('keeps only known columns, so stray keys never reach the database', () => {
    const [event] = parseCuratedEvents([{ ...eventRow(), _note: 'hello', extra: 1 } as EventRow], now);
    expect(Object.keys(event).sort()).toEqual(
      ['id', 'title', 'description', 'starts_at', 'ends_at', 'city', 'venue', 'format', 'price_cents', 'currency', 'organiser', 'url', 'industry_tags', 'source', 'last_updated'].sort(),
    );
  });

  it('fills defaults: online when no city, EUR, no tags', () => {
    const { city: _c, venue: _v, currency: _cur, industry_tags: _t, ...rest } = eventRow();
    const [event] = parseCuratedEvents([rest as EventRow], now);
    expect(event.city).toBeNull();
    expect(event.venue).toBeNull();
    expect(event.currency).toBe('EUR');
    expect(event.industry_tags).toEqual([]);
  });

  it('gives the same event the same id on every run', () => {
    expect(parseCuratedEvents([eventRow()], now)[0].id).toBe(parseCuratedEvents([eventRow({ title: 'Renamed' })], new Date())[0].id);
  });

  it.each<[string, Partial<EventRow>, string]>([
    ['no title', { title: '' }, 'title is required'],
    ['no organiser', { organiser: ' ' }, 'organiser is required'],
    ['http link', { url: 'http://example.com/e' }, 'https'],
    ['bad date', { starts_at: 'soon' }, 'must be dates'],
    ['ends before it starts', { ends_at: '2027-01-14T15:00:00Z' }, 'ends before it starts'],
    ['unknown format', { format: 'party' as never }, 'format must be one of'],
    ['negative price', { price_cents: -100 }, 'price_cents'],
    ['fractional price', { price_cents: 9.5 }, 'price_cents'],
    ['unknown industry', { industry_tags: ['space_travel' as never] }, 'unknown industry'],
  ])('rejects %s', (_name, patch, message) => {
    expect(() => parseCuratedEvents([eventRow(patch)], now)).toThrow(message);
  });
});
