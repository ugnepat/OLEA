import { describe, expect, it } from 'vitest';
import { EVENT_FORMATS, IDEA_KINDS, NEWS_TOPICS, type EventItem } from '../backend/types';
import { sampleEvents } from '../data/events';
import { sampleNewsForDigest } from '../data/news';
import { dashboardDictionaries } from '../strings';
import { LIMITS } from '../../onboarding/config';
import { makeCompany } from '../test-utils';
import { firstSentence, generateHookIdeas, prepChecklist, speakingSeconds } from './ideas';

const t = dashboardDictionaries.en;
const story = sampleNewsForDigest('2026-12-07').items[0];
const event = sampleEvents(new Date('2026-12-10T10:00:00Z'))[0];

const companies = {
  full: makeCompany(),
  empty: makeCompany({ name: null, description: null, biggest_problem: null }),
  long: makeCompany({
    name: 'N'.repeat(LIMITS.companyName),
    description: `We make ${'very '.repeat(100)}good things`.slice(0, LIMITS.description),
    biggest_problem: `Nobody knows ${'about '.repeat(60)}us`.slice(0, LIMITS.biggestProblem),
  }),
  we: makeCompany({ description: 'We bake sourdough bread for neighbourhood cafés. Also cakes.' }),
};

describe('generateHookIdeas', () => {
  it('always returns three ideas: a social post, a short video and a customer message', () => {
    for (const company of Object.values(companies)) {
      for (const topic of NEWS_TOPICS) {
        const ideas = generateHookIdeas({ ...story, topic }, company, t);
        expect(ideas.map((i) => i.kind)).toEqual([...IDEA_KINDS]);
        for (const idea of ideas) {
          expect(idea.text.trim().length).toBeGreaterThan(20);
          expect(idea.text).not.toMatch(/undefined|null|\[object/);
        }
      }
    }
  });

  it('uses the company name', () => {
    const ideas = generateHookIdeas(story, companies.full, t);
    expect(ideas.some((i) => i.text.includes('Example Roastery Vilnius'))).toBe(true);
  });
});

describe('prepChecklist', () => {
  it('has things to bring, a pitch and a question for every format', () => {
    for (const format of EVENT_FORMATS) {
      const list = prepChecklist({ ...event, format } as EventItem, companies.full, t);
      expect(list.bring.length).toBeGreaterThan(0);
      expect(list.question.trim()).not.toBe('');
      expect(list.pitch).toContain('Example Roastery Vilnius');
    }
  });

  it('the pitch takes about 30 seconds to say for a completed profile', () => {
    // Onboarding requires name, description and problem, so `empty` can't reach the dashboard.
    for (const company of [companies.full, companies.long, companies.we]) {
      for (const format of EVENT_FORMATS) {
        const list = prepChecklist({ ...event, format } as EventItem, company, t);
        expect(list.seconds).toBe(speakingSeconds(list.words));
        expect(list.seconds).toBeGreaterThanOrEqual(15);
        expect(list.seconds).toBeLessThanOrEqual(45);
      }
    }
  });

  it('still writes a usable pitch from an empty profile', () => {
    const list = prepChecklist(event, companies.empty, t);
    expect(list.pitch).toContain('our company');
    expect(list.pitch).not.toMatch(/undefined|null/);
  });

  it('speakingSeconds assumes about 2.5 words a second, rounded to 5', () => {
    expect(speakingSeconds(75)).toBe(30);
    expect(speakingSeconds(62)).toBe(25);
    expect(speakingSeconds(0)).toBe(5);
  });
});

describe('firstSentence', () => {
  it('takes the first sentence without its full stop', () => {
    expect(firstSentence('We bake bread. Also cakes.')).toBe('We bake bread');
    expect(firstSentence('Version 2.0 is out')).toBe('Version 2.0 is out');
  });

  it('returns null for empty text', () => {
    expect(firstSentence('   ')).toBeNull();
    expect(firstSentence(null)).toBeNull();
  });

  it('cuts long text on a word boundary with an ellipsis', () => {
    const cut = firstSentence('word '.repeat(100), 40) as string;
    expect([...cut].length).toBeLessThanOrEqual(40);
    expect(cut.endsWith('word…')).toBe(true);
  });
});
