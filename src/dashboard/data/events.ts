/*
 * SAMPLE DATA for Lemonade (events). Fictional events and organisers, written by
 * us for testing: none of them are real listings. Dates are placed relative to the
 * current week so the list always has upcoming events. Every link opens
 * Eventbrite's public Vilnius business listings, which inspired the tab.
 *
 * Shared with Node (jobs/weekly.ts): imports keep their .ts extension.
 */
import type { EventFormat, EventItem, IndustryId } from '../backend/types.ts';
import { addDays, weekStart } from '../lib/dates.ts';
import { stableId } from '../lib/seed.ts';

export const EVENTS_SAMPLE_URL = 'https://www.eventbrite.com/b/lithuania--vilnius/business/';

interface SampleEvent {
  slug: string;
  /** Days from Monday of the current week. */
  day: number;
  start: string;
  hours: number;
  city: string | null;
  venue: string | null;
  format: EventFormat;
  price: number;
  organiser: string;
  title: string;
  description: string;
  industries: IndustryId[];
}

const EVENTS: SampleEvent[] = [
  { slug: 'founders-breakfast', day: -5, start: '08:30', hours: 1.5, city: 'Vilnius', venue: 'Old Town co-working space', format: 'meetup', price: 0, organiser: 'Example Founders Club', title: 'Founders’ Breakfast: Marketing on a Shoestring', description: 'Coffee and an open conversation about what has worked for early-stage teams with almost no marketing budget.', industries: [] },
  { slug: 'instagram-basics-online', day: 1, start: '12:00', hours: 1, city: null, venue: null, format: 'online', price: 0, organiser: 'Example Digital Academy', title: 'Instagram Basics for Small Brands', description: 'A practical one-hour session on profiles, posting rhythm and simple reels you can film on a phone.', industries: ['retail', 'fashion_apparel', 'beauty', 'food_beverage'] },
  { slug: 'friday-pitch-night', day: 4, start: '18:30', hours: 2.5, city: 'Vilnius', venue: 'Startup hub, Naujamiestis', format: 'pitch', price: 0, organiser: 'Example Startup Community', title: 'Friday Pitch Night: 3 Minutes, 3 Judges', description: 'Pitch your company in three minutes and get direct feedback from three founders. Ten pitch slots, open to all industries.', industries: [] },
  { slug: 'food-makers-meetup', day: 8, start: '18:00', hours: 2, city: 'Vilnius', venue: 'Shared kitchen studio, Užupis', format: 'meetup', price: 500, organiser: 'Example Food Makers Network', title: 'Food & Drink Makers Meetup', description: 'Small producers swap tips on packaging, stockists and pricing. Bring a sample to share if you like.', industries: ['food_beverage'] },
  { slug: 'winter-makers-market', day: 12, start: '10:00', hours: 7, city: 'Vilnius', venue: 'Covered market hall', format: 'fair', price: 3500, organiser: 'Example Makers Market', title: 'Winter Makers Market', description: 'A one-day market for local makers. The price is for an exhibitor stall; visitors get in free.', industries: ['food_beverage', 'fashion_apparel', 'beauty', 'retail'] },
  { slug: 'growth-breakfast', day: 11, start: '08:00', hours: 1.5, city: 'Vilnius', venue: 'Business centre, Šnipiškės', format: 'networking', price: 1200, organiser: 'Example Marketing Circle', title: 'Growth Marketing Breakfast', description: 'Short talks on activation and retention, then structured networking for software and service companies.', industries: ['tech_software', 'services'] },
  { slug: 'press-lunch-kaunas', day: 13, start: '12:00', hours: 1.5, city: 'Kaunas', venue: 'Co-working loft, city centre', format: 'meetup', price: 800, organiser: 'Example Kaunas Founders', title: 'Lunch & Learn: Getting Press for Your Startup', description: 'A local journalist explains what makes a story worth covering, followed by Q&A.', industries: [] },
  { slug: 'kaunas-startup-night', day: 15, start: '18:00', hours: 3, city: 'Kaunas', venue: 'Old factory event space', format: 'networking', price: 0, organiser: 'Example Kaunas Founders', title: 'Kaunas Startup Night', description: 'An informal evening for founders, freelancers and early employees from every industry.', industries: [] },
  { slug: 'pricing-webinar', day: 16, start: '16:00', hours: 1, city: null, venue: null, format: 'online', price: 0, organiser: 'Example Business School', title: 'Webinar: Pricing Your Product Without Guesswork', description: 'Simple ways to test prices, read the results and talk about price with confidence.', industries: [] },
  { slug: 'wellness-mixer', day: 22, start: '18:30', hours: 2, city: 'Vilnius', venue: 'Yoga studio, Žvėrynas', format: 'networking', price: 1000, organiser: 'Example Wellness Collective', title: 'Wellness Business Mixer', description: 'Meet studio owners, coaches and product brands. Short intros, then open networking.', industries: ['health_wellness', 'beauty'] },
  { slug: 'demo-day', day: 24, start: '15:00', hours: 3, city: 'Vilnius', venue: 'Tech campus auditorium', format: 'pitch', price: 0, organiser: 'Example Accelerator LT', title: 'Demo Day for Early-Stage Teams', description: 'Twelve teams present to angel investors and mentors. Apply for a pitch slot or come to watch.', industries: ['tech_software', 'education', 'services'] },
  { slug: 'retail-meetup', day: 29, start: '18:00', hours: 2, city: 'Vilnius', venue: 'Concept store, Old Town', format: 'meetup', price: 0, organiser: 'Example Retail Club', title: 'Retail & E-commerce Meetup', description: 'Shop owners and online sellers compare notes on stock, shipping and seasonal sales.', industries: ['retail', 'fashion_apparel'] },
  { slug: 'creator-speed-networking', day: 36, start: '18:00', hours: 2, city: 'Vilnius', venue: 'Photo studio, Naujamiestis', format: 'networking', price: 1500, organiser: 'Example Creator Network', title: 'Creator × Brand Speed Networking', description: 'Five-minute conversations between local brands and content creators looking for collaborations.', industries: ['fashion_apparel', 'beauty', 'food_beverage', 'health_wellness'] },
  { slug: 'short-video-workshop', day: 43, start: '17:00', hours: 1.5, city: null, venue: null, format: 'online', price: 900, organiser: 'Example Digital Academy', title: 'Online Workshop: Short Video in 30 Minutes a Week', description: 'A repeatable routine for planning, filming and editing short videos with a phone.', industries: [] },
  { slug: 'small-business-fair', day: 50, start: '10:00', hours: 8, city: 'Vilnius', venue: 'Exhibition centre', format: 'fair', price: 12000, organiser: 'Example Business Fairs', title: 'Baltic Small Business Fair', description: 'Two halls of exhibitors and a stage for short pitches. The price is for an exhibitor stand.', industries: [] },
  { slug: 'edtech-roundtable', day: 58, start: '17:30', hours: 2, city: 'Vilnius', venue: 'University innovation centre', format: 'meetup', price: 0, organiser: 'Example EdTech Circle', title: 'EdTech Founders Roundtable', description: 'A small-group discussion on selling to schools, parents and adult learners.', industries: ['education', 'tech_software'] },
  { slug: 'spring-pitch-competition', day: 70, start: '14:00', hours: 4, city: 'Vilnius', venue: 'City conference hall', format: 'pitch', price: 0, organiser: 'Example Innovation Fund', title: 'Spring Pitch Competition', description: 'Free to apply. Finalists pitch on stage for a cash prize and a mentoring package.', industries: [] },
  { slug: 'klaipeda-meetup', day: 85, start: '18:00', hours: 2, city: 'Klaipėda', venue: 'Harbour-side co-working space', format: 'networking', price: 0, organiser: 'Example Coastal Founders', title: 'Klaipėda Seaside Business Meetup', description: 'An evening for founders and small business owners on the coast.', industries: [] },
];

/** Converts a Vilnius wall-clock time on a given UTC date to an instant, handling summer time. */
function vilniusTime(day: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number);
  const guess = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m));
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Vilnius', timeZoneName: 'shortOffset' })
    .formatToParts(guess)
    .find((part) => part.type === 'timeZoneName')?.value; // e.g. "GMT+2"
  const hours = Number(offset?.replace('GMT', '') || 2);
  return new Date(guess.getTime() - hours * 60 * 60 * 1000);
}

export function sampleEvents(now: Date): EventItem[] {
  const monday = weekStart(now);
  const updated = vilniusTime(monday, '09:00').toISOString();
  return EVENTS.map((event) => {
    const starts = vilniusTime(addDays(monday, event.day), event.start);
    return {
      id: stableId(`event:${event.slug}`),
      title: event.title,
      description: event.description,
      starts_at: starts.toISOString(),
      ends_at: new Date(starts.getTime() + event.hours * 60 * 60 * 1000).toISOString(),
      city: event.city,
      venue: event.venue,
      format: event.format,
      price_cents: event.price,
      currency: 'EUR',
      organiser: event.organiser,
      url: EVENTS_SAMPLE_URL,
      industry_tags: event.industries,
      source: 'sample',
      last_updated: updated,
    };
  });
}
