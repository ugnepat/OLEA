/** Fixtures shared by the dashboard unit tests. Not imported by the app. */
import type { Company, Competitor } from './backend/types';
import { COMPLETED_STEP } from '../onboarding/config';

export function makeCompany(patch: Partial<Company> = {}): Company {
  return {
    id: '00000000-0000-4000-a000-000000000001',
    user_id: '00000000-0000-4000-a000-000000000002',
    industries: ['food_beverage'],
    other_industry: null,
    website_url: 'https://example-roastery.test',
    instagram_handle: 'example_roastery_vno',
    logo_url: null,
    name: 'Example Roastery Vilnius',
    profile_picture_url: null,
    description: 'Small-batch coffee roastery and café in Vilnius Old Town, roasting Lithuanian-sourced blends and selling beans online.',
    biggest_problem: "We post on Instagram but get little engagement, and we don't know which content brings people to the café.",
    onboarding_step: COMPLETED_STEP,
    created_at: '2026-01-05T09:00:00.000Z',
    updated_at: '2026-01-05T09:00:00.000Z',
    ...patch,
  };
}

export function makeCompetitor(instagram: string, patch: Partial<Competitor> = {}): Competitor {
  return {
    id: `competitor-${instagram}`,
    company_id: makeCompany().id,
    name: `Example ${instagram}`,
    website: null,
    instagram,
    tiktok: null,
    linkedin: null,
    status: 'accepted',
    origin: 'manual',
    created_at: '2026-01-05T09:00:00.000Z',
    ...patch,
  };
}
