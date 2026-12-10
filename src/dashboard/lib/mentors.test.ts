import { describe, expect, it } from 'vitest';
import { EXAMPLE_MENTORS } from '../data/mentors';
import { makeCompany } from '../test-utils';
import { DEFAULT_MENTOR_FILTERS, filterMentors, matchMentor, matchesAvailability, nextSlots } from './mentors';

const [ieva, tomas, ruta] = EXAMPLE_MENTORS;
const names = (list: typeof EXAMPLE_MENTORS) => list.map((m) => m.name);

describe('example mentors', () => {
  it('are the three fictional mentors from the spec, flagged as example data', () => {
    expect(names(EXAMPLE_MENTORS)).toEqual(['Ieva Petrauskaitė', 'Tomas Vaitkus', 'Rūta Jankauskienė']);
    for (const m of EXAMPLE_MENTORS) {
      expect(m.example_data).toBe(true);
      expect(m.company_name.startsWith('Example')).toBe(true);
    }
  });
});

describe('matchMentor', () => {
  it('ranks the same-industry mentor first', () => {
    const company = makeCompany({ industries: ['food_beverage'] });
    const scores = EXAMPLE_MENTORS.map((m) => matchMentor(m, company).score);
    expect(Math.max(...scores)).toBe(scores[0]);
    expect(matchMentor(ieva, company).reasons[0]).toEqual({ kind: 'industry', industry: 'food_beverage' });
  });

  it('rewards expertise that fits the biggest problem', () => {
    const base = makeCompany({ industries: ['education'], description: null, biggest_problem: null });
    const withProblem = { ...base, biggest_problem: 'Our paid ads budget is wasted and we cannot measure results.' };
    const before = matchMentor(tomas, base);
    const after = matchMentor(tomas, withProblem);
    expect(after.score).toBeGreaterThan(before.score);
    expect(after.reasons).toContainEqual({ kind: 'problem', expertise: 'paid_social' });
    expect(before.reasons).toEqual([{ kind: 'general' }]);
  });

  it('keeps scores between 0 and 97', () => {
    const everything = makeCompany({
      industries: ['food_beverage', 'tech_software', 'fashion_apparel'],
      biggest_problem: 'brand story influencer ads measure retail promotion',
      description: 'brand story influencer ads measure retail promotion',
    });
    for (const m of EXAMPLE_MENTORS) {
      const { score } = matchMentor(m, everything);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(97);
    }
  });
});

describe('filterMentors', () => {
  it('no filters keeps everyone', () => {
    expect(filterMentors(EXAMPLE_MENTORS, DEFAULT_MENTOR_FILTERS)).toHaveLength(3);
  });

  it('by industry', () => {
    expect(names(filterMentors(EXAMPLE_MENTORS, { ...DEFAULT_MENTOR_FILTERS, industry: 'fashion_apparel' }))).toEqual([ruta.name]);
  });

  it('by expertise (any of the chosen)', () => {
    const result = filterMentors(EXAMPLE_MENTORS, { ...DEFAULT_MENTOR_FILTERS, expertise: ['pricing', 'paid_social', 'influencer_partnerships'] });
    expect(names(result)).toEqual([tomas.name, ruta.name]);
  });

  it('by availability', () => {
    expect(matchesAvailability(ruta, 'weekend')).toBe(true);
    expect(matchesAvailability(ieva, 'weekend')).toBe(false);
    expect(names(filterMentors(EXAMPLE_MENTORS, { ...DEFAULT_MENTOR_FILTERS, availability: 'weekday_evening' }))).toEqual([ieva.name, ruta.name]);
    expect(names(filterMentors(EXAMPLE_MENTORS, { ...DEFAULT_MENTOR_FILTERS, availability: 'weekday_day' }))).toEqual([tomas.name]);
  });
});

describe('nextSlots', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const moments = [new Date(2026, 11, 10, 9, 0), new Date(2026, 11, 8, 16, 59), new Date(2026, 11, 8, 17, 1), new Date(2026, 11, 13, 23, 30)];

  for (const now of moments) {
    it(`gives at least 24 hours' notice (from ${now.toString().slice(0, 21)})`, () => {
      for (const mentor of EXAMPLE_MENTORS) {
        const slots = nextSlots(mentor, now);
        expect(slots).toHaveLength(6);
        for (const slot of slots) expect(slot.getTime() - now.getTime()).toBeGreaterThanOrEqual(DAY);
        const times = slots.map((s) => s.getTime());
        expect(times).toEqual([...times].sort((a, b) => a - b));
      }
    });
  }

  it('a slot exactly 24 hours away is allowed, one minute less is not', () => {
    const tue17 = new Date(2026, 11, 8, 17, 0);
    expect(nextSlots(ieva, new Date(tue17.getTime() - DAY))[0]).toEqual(tue17);
    expect(nextSlots(ieva, new Date(tue17.getTime() - DAY + 60_000))[0]).not.toEqual(tue17);
  });

  it('only offers the mentor’s own weekdays and start times', () => {
    for (const slot of nextSlots(ruta, new Date(2026, 11, 10, 9), 4)) {
      const day = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][slot.getDay()];
      const start = `${String(slot.getHours()).padStart(2, '0')}:${String(slot.getMinutes()).padStart(2, '0')}`;
      expect(ruta.availability.slots).toContainEqual(expect.objectContaining({ day, start }));
    }
  });
});
