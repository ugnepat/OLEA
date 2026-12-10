import type { Company, EventFormat, EventItem, EventStatus } from '../backend/types.ts';

export type DatePreset = 'week' | 'month' | 'quarter' | 'past';
export type PriceFilter = 'all' | 'free' | 'paid';
export type RelevanceFilter = 'all' | 'mine';

export interface EventFilters {
  date: DatePreset;
  formats: EventFormat[];
  price: PriceFilter;
  relevance: RelevanceFilter;
  /** Empty string = anywhere. Online events always match a city. */
  city: string;
}

export const DEFAULT_EVENT_FILTERS: EventFilters = { date: 'quarter', formats: [], price: 'all', relevance: 'all', city: 'Vilnius' };

const DAY_MS = 24 * 60 * 60 * 1000;
const PRESET_DAYS: Record<Exclude<DatePreset, 'past'>, number> = { week: 7, month: 30, quarter: 92 };

export const isUpcoming = (event: EventItem, now: Date) => new Date(event.ends_at).getTime() >= now.getTime();

export function isRelevant(event: EventItem, company: Pick<Company, 'industries'>): boolean {
  return event.industry_tags.some((tag) => company.industries.includes(tag));
}

export function filterEvents(events: EventItem[], filters: EventFilters, company: Pick<Company, 'industries'>, now: Date): EventItem[] {
  const result = events.filter((event) => {
    const starts = new Date(event.starts_at).getTime();
    if (filters.date === 'past') {
      if (isUpcoming(event, now)) return false;
    } else if (!isUpcoming(event, now) || starts > now.getTime() + PRESET_DAYS[filters.date] * DAY_MS) {
      return false;
    }
    if (filters.formats.length && !filters.formats.includes(event.format)) return false;
    if (filters.price === 'free' && event.price_cents > 0) return false;
    if (filters.price === 'paid' && event.price_cents === 0) return false;
    if (filters.relevance === 'mine' && !isRelevant(event, company)) return false;
    if (filters.city && event.city && event.city !== filters.city) return false;
    return true;
  });
  // Upcoming: soonest first. Past: most recent first.
  return result.sort((a, b) => (filters.date === 'past' ? -1 : 1) * a.starts_at.localeCompare(b.starts_at));
}

/** Events the company plans to attend (interested or going) that haven't ended. */
export function upcomingPlans(events: EventItem[], statuses: Record<string, EventStatus>, now: Date): EventItem[] {
  return events
    .filter((event) => (statuses[event.id] === 'interested' || statuses[event.id] === 'going') && isUpcoming(event, now))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

export function citiesOf(events: EventItem[]): string[] {
  return [...new Set(events.map((e) => e.city).filter((c): c is string => Boolean(c)))].sort((a, b) => a.localeCompare(b));
}
