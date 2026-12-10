/*
 * EXAMPLE DATA: fictional mentors, not real people. Their employers are made up
 * too. The UI labels every one of them "Example". Years of experience for Tomas
 * and Rūta, the bios and the time slots are invented to fill the cards.
 *
 * Shared with Node (jobs/weekly.ts seeds them): imports keep their .ts extension.
 */
import type { Mentor } from '../backend/types.ts';
import { stableId } from '../lib/seed.ts';

export const EXAMPLE_MENTORS: Mentor[] = [
  {
    id: stableId('mentor:ieva-petrauskaite'),
    name: 'Ieva Petrauskaitė',
    job_title: 'Marketing Manager',
    company_name: 'Example Grocer LT',
    industry: 'food_beverage',
    experience_years: 10,
    expertise: ['brand_positioning', 'retail_promotions'],
    bio: 'Has launched private-label ranges and in-store promotions for a national grocery chain. Likes helping food brands get noticed on a crowded shelf.',
    photo_url: null,
    availability: {
      slots: [
        { day: 'tue', start: '17:00', end: '18:00' },
        { day: 'thu', start: '17:00', end: '18:00' },
      ],
    },
    example_data: true,
  },
  {
    id: stableId('mentor:tomas-vaitkus'),
    name: 'Tomas Vaitkus',
    job_title: 'Digital Marketing Lead',
    company_name: 'Example Telco LT',
    industry: 'tech_software',
    experience_years: 8,
    expertise: ['paid_social', 'campaign_measurement'],
    bio: 'Runs paid social and performance reporting for a large telecoms brand. Good at turning a small ad budget into a test plan you can actually read.',
    photo_url: null,
    availability: {
      slots: [
        { day: 'mon', start: '12:00', end: '13:00' },
        { day: 'wed', start: '12:00', end: '13:00' },
        { day: 'fri', start: '09:00', end: '10:00' },
      ],
    },
    example_data: true,
  },
  {
    id: stableId('mentor:ruta-jankauskiene'),
    name: 'Rūta Jankauskienė',
    job_title: 'Brand Strategist',
    company_name: 'Example Fashion Group LT',
    industry: 'fashion_apparel',
    experience_years: 12,
    expertise: ['brand_storytelling', 'influencer_partnerships'],
    bio: 'Shapes brand stories and creator partnerships for a group of fashion labels. Enjoys helping young brands find a voice that sounds like them.',
    photo_url: null,
    availability: {
      slots: [
        { day: 'wed', start: '18:00', end: '19:00' },
        { day: 'sat', start: '10:00', end: '11:00' },
      ],
    },
    example_data: true,
  },
];

/** EXAMPLE feedback the demo backend writes when you finish a session in demo mode. */
export const EXAMPLE_FEEDBACK: Record<string, { text: string; rating: number }> = {
  [EXAMPLE_MENTORS[0].id]: {
    text: 'Your offer is clear and your local story is a real strength. Lead your profile with your best-seller, and give people a reason to visit with one simple in-store moment, like a tasting day, before you spend anything on ads.',
    rating: 5,
  },
  [EXAMPLE_MENTORS[1].id]: {
    text: 'The plan is sensible. Start with a small budget split across two audiences for one week, and compare them on cost per enquiry rather than likes. Add a promo code to every ad so you can see which one actually sold.',
    rating: 5,
  },
  [EXAMPLE_MENTORS[2].id]: {
    text: 'Your voice comes through in your captions but not yet in your pictures. Choose two creators whose followers look like your customers and offer a product swap first; pay for posts once you know who performs.',
    rating: 4,
  },
};
