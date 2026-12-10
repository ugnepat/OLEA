import type { AvailabilitySlot, Company, Expertise, IndustryId, Mentor, Weekday } from '../backend/types.ts';
import { WEEKDAYS } from './dates.ts';

/** Words in a company's profile that point to each kind of help. */
const EXPERTISE_SIGNALS: Record<Expertise, string[]> = {
  brand_positioning: ['brand', 'position', 'stand out', 'different', 'premium', 'shelf', 'compete', 'competitor', 'niche'],
  retail_promotions: ['retail', 'shop', 'store', 'promotion', 'discount', 'supermarket', 'grocery', 'stockist', 'shelf'],
  paid_social: ['ads', 'advert', 'paid', 'facebook', 'instagram', 'tiktok', 'budget', 'campaign', 'reach'],
  campaign_measurement: ['measure', 'track', 'results', 'roi', 'analytics', 'data', 'conversion', 'sales'],
  brand_storytelling: ['story', 'stories', 'voice', 'mission', 'founder', 'content', 'message', 'awareness', 'unknown', 'nobody knows'],
  influencer_partnerships: ['influencer', 'creator', 'collab', 'partnership', 'ambassador', 'instagram', 'tiktok'],
  social_media_strategy: ['social', 'instagram', 'tiktok', 'post', 'followers', 'content'],
  pricing: ['price', 'pricing', 'expensive', 'cheap', 'margin', 'cost', 'afford'],
  pitching: ['pitch', 'investor', 'funding', 'sales', 'b2b', 'clients'],
};

export interface MentorMatch {
  score: number;
  reasons: Array<{ kind: 'industry'; industry: IndustryId } | { kind: 'problem' | 'profile'; expertise: Expertise } | { kind: 'general' }>;
}

const mentions = (text: string, words: string[]) => words.some((w) => text.includes(w));

/** 0–100: same industry counts most, then skills that fit the biggest problem, then the rest of the profile. */
export function matchMentor(mentor: Mentor, company: Pick<Company, 'industries' | 'description' | 'biggest_problem'>): MentorMatch {
  const problem = (company.biggest_problem ?? '').toLowerCase();
  const profile = (company.description ?? '').toLowerCase();
  const reasons: MentorMatch['reasons'] = [];
  let score = 38;

  if (company.industries.includes(mentor.industry)) {
    score += 34;
    reasons.push({ kind: 'industry', industry: mentor.industry });
  }
  const forProblem = mentor.expertise.find((e) => mentions(problem, EXPERTISE_SIGNALS[e]));
  if (forProblem) {
    score += 16;
    reasons.push({ kind: 'problem', expertise: forProblem });
  }
  const forProfile = mentor.expertise.find((e) => e !== forProblem && mentions(profile, EXPERTISE_SIGNALS[e]));
  if (forProfile) {
    score += 8;
    reasons.push({ kind: 'profile', expertise: forProfile });
  }
  // Every mentor brings general marketing experience; seniority nudges ties apart.
  score += Math.min(mentor.experience_years, 15) / 3;
  if (!reasons.length) reasons.push({ kind: 'general' });
  return { score: Math.min(97, Math.round(score)), reasons };
}

export type AvailabilityFilter = 'any' | 'weekday_day' | 'weekday_evening' | 'weekend';

export interface MentorFilters {
  industry: IndustryId | '';
  expertise: Expertise[];
  availability: AvailabilityFilter;
}

export const DEFAULT_MENTOR_FILTERS: MentorFilters = { industry: '', expertise: [], availability: 'any' };

const isWeekend = (day: Weekday) => day === 'sat' || day === 'sun';
const startsAtEvening = (slot: AvailabilitySlot) => Number(slot.start.slice(0, 2)) >= 17;

export function matchesAvailability(mentor: Mentor, filter: AvailabilityFilter): boolean {
  if (filter === 'any') return true;
  return mentor.availability.slots.some((slot) => {
    if (filter === 'weekend') return isWeekend(slot.day);
    if (isWeekend(slot.day)) return false;
    return filter === 'weekday_evening' ? startsAtEvening(slot) : !startsAtEvening(slot);
  });
}

export function filterMentors(mentors: Mentor[], filters: MentorFilters): Mentor[] {
  return mentors.filter(
    (m) =>
      (!filters.industry || m.industry === filters.industry) &&
      (!filters.expertise.length || filters.expertise.some((e) => m.expertise.includes(e))) &&
      matchesAvailability(m, filters.availability),
  );
}

/**
 * The next `count` bookable start times from a mentor's weekly slots. Slots are
 * Vilnius wall-clock times; this treats them as the viewer's local time, which is
 * the same thing for companies in Lithuania.
 */
export function nextSlots(mentor: Mentor, now: Date, count = 6): Date[] {
  const out: Date[] = [];
  const earliest = now.getTime() + 24 * 60 * 60 * 1000; // at least a day's notice
  for (let offset = 0; out.length < count && offset < 60; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const weekday = WEEKDAYS[(day.getDay() + 6) % 7];
    for (const slot of mentor.availability.slots.filter((s) => s.day === weekday)) {
      const [h, m] = slot.start.split(':').map(Number);
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
      if (start.getTime() >= earliest && out.length < count) out.push(start);
    }
  }
  return out;
}
