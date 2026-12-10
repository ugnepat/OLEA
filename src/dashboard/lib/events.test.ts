import { describe, expect, it } from 'vitest';
import type { EventItem } from '../backend/types';
import { sampleEvents } from '../data/events';
import { makeCompany } from '../test-utils';
import { DEFAULT_EVENT_FILTERS, citiesOf, filterEvents, isRelevant, upcomingPlans, type EventFilters } from './events';

const now = new Date('2026-12-10T10:00:00Z'); // Thursday
const events = sampleEvents(now);
const company = makeCompany({ industries: ['food_beverage'] });
const filter = (patch: Partial<EventFilters>) => filterEvents(events, { ...DEFAULT_EVENT_FILTERS, ...patch }, company, now);
const DAY = 24 * 60 * 60 * 1000;

describe('filterEvents', () => {
  it('defaults to upcoming events in the next quarter, soonest first, in Vilnius or online', () => {
    const result = filter({});
    expect(result.length).toBeGreaterThan(0);
    for (const e of result) {
      expect(Date.parse(e.ends_at)).toBeGreaterThanOrEqual(now.getTime());
      expect(Date.parse(e.starts_at)).toBeLessThanOrEqual(now.getTime() + 92 * DAY);
      expect([null, 'Vilnius']).toContain(e.city);
    }
    const starts = result.map((e) => e.starts_at);
    expect(starts).toEqual([...starts].sort());
  });

  it('date presets narrow the window', () => {
    const week = filter({ date: 'week', city: '' });
    const month = filter({ date: 'month', city: '' });
    expect(week.length).toBeLessThan(month.length);
    for (const e of week) expect(Date.parse(e.starts_at)).toBeLessThanOrEqual(now.getTime() + 7 * DAY);
  });

  it('"past" shows only ended events, most recent first', () => {
    const past = filter({ date: 'past', city: '' });
    expect(past.length).toBeGreaterThan(0);
    for (const e of past) expect(Date.parse(e.ends_at)).toBeLessThan(now.getTime());
    const starts = past.map((e) => e.starts_at);
    expect(starts).toEqual([...starts].sort().reverse());
  });

  it('filters by format', () => {
    const result = filter({ formats: ['pitch', 'online'], city: '' });
    expect(result.length).toBeGreaterThan(0);
    for (const e of result) expect(['pitch', 'online']).toContain(e.format);
  });

  it('filters by price', () => {
    const free = filter({ price: 'free', city: '' });
    const paid = filter({ price: 'paid', city: '' });
    expect(free.every((e) => e.price_cents === 0)).toBe(true);
    expect(paid.every((e) => e.price_cents > 0)).toBe(true);
    expect(free.length + paid.length).toBe(filter({ city: '' }).length);
  });

  it('filters by industry relevance', () => {
    const mine = filter({ relevance: 'mine', city: '' });
    expect(mine.length).toBeGreaterThan(0);
    for (const e of mine) expect(e.industry_tags).toContain('food_beverage');
  });

  it('a city filter keeps online events; an empty city means anywhere', () => {
    const kaunas = filter({ city: 'Kaunas' });
    expect(kaunas.some((e) => e.city === 'Kaunas')).toBe(true);
    expect(kaunas.some((e) => e.city === null)).toBe(true);
    expect(kaunas.some((e) => e.city === 'Vilnius')).toBe(false);
    expect(filter({ city: '' }).length).toBeGreaterThan(kaunas.length);
  });

  it('combines filters', () => {
    for (const e of filter({ formats: ['meetup'], price: 'free', relevance: 'all', city: 'Vilnius' })) {
      expect(e.format).toBe('meetup');
      expect(e.price_cents).toBe(0);
    }
  });
});

describe('event helpers', () => {
  it('isRelevant needs a shared industry tag', () => {
    const tagged = events.find((e) => e.industry_tags.includes('food_beverage')) as EventItem;
    const untagged = events.find((e) => e.industry_tags.length === 0) as EventItem;
    expect(isRelevant(tagged, company)).toBe(true);
    expect(isRelevant(untagged, company)).toBe(false);
  });

  it('upcomingPlans lists interested and going events that have not ended', () => {
    const [past] = filter({ date: 'past', city: '' });
    const [a, b, c] = filter({ city: '' });
    const plans = upcomingPlans(events, { [a.id]: 'going', [b.id]: 'interested', [c.id]: 'done', [past.id]: 'going' }, now);
    expect(plans.map((e) => e.id)).toEqual([a.id, b.id]);
  });

  it('citiesOf lists each city once, sorted, without online', () => {
    expect(citiesOf(events)).toEqual(['Kaunas', 'Klaipėda', 'Vilnius']);
  });

  it('sample events are labelled and link to the listing page over https', () => {
    for (const e of events) {
      expect(e.source).toBe('sample');
      expect(e.url.startsWith('https://')).toBe(true);
      expect(e.organiser.startsWith('Example')).toBe(true);
    }
  });
});
