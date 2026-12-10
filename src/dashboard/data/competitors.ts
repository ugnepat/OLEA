/*
 * SAMPLE DATA for Competitor Spy: fictional "Example …" brands to suggest, and the
 * word pools the sample analysis draws from. Handles are never linked, because a
 * made-up handle could belong to a real account.
 *
 * Shared with Node (jobs/weekly.ts): imports keep their .ts extension.
 */
import type { ContentType, IndustryId, ToneKey } from '../backend/types.ts';

export interface SuggestedCompetitor {
  name: string;
  instagram: string;
}

export const SUGGESTION_POOL: Record<IndustryId, SuggestedCompetitor[]> = {
  food_beverage: [
    { name: 'Example Roasters LT', instagram: 'example.roasters' },
    { name: 'Example Bakery Co.', instagram: 'example.bakery' },
    { name: 'Example Juice Bar', instagram: 'example.juicebar' },
    { name: 'Example Street Kitchen', instagram: 'example.streetkitchen' },
  ],
  tech_software: [
    { name: 'Example Apps LT', instagram: 'example.apps' },
    { name: 'Example SaaS Studio', instagram: 'example.saas' },
    { name: 'Example Cloud Tools', instagram: 'example.cloudtools' },
    { name: 'Example Dev Agency', instagram: 'example.devagency' },
  ],
  fashion_apparel: [
    { name: 'Example Threads', instagram: 'example.threads' },
    { name: 'Example Denim Co.', instagram: 'example.denim' },
    { name: 'Example Knitwear LT', instagram: 'example.knitwear' },
    { name: 'Example Sneaker Lab', instagram: 'example.sneakerlab' },
  ],
  health_wellness: [
    { name: 'Example Yoga Loft', instagram: 'example.yogaloft' },
    { name: 'Example Fit Club', instagram: 'example.fitclub' },
    { name: 'Example Physio LT', instagram: 'example.physio' },
    { name: 'Example Nutrition Coach', instagram: 'example.nutrition' },
  ],
  beauty: [
    { name: 'Example Skin Studio', instagram: 'example.skinstudio' },
    { name: 'Example Nail Bar', instagram: 'example.nailbar' },
    { name: 'Example Organics', instagram: 'example.organics' },
    { name: 'Example Brow Lab', instagram: 'example.browlab' },
  ],
  education: [
    { name: 'Example Language School', instagram: 'example.languages' },
    { name: 'Example Code Camp', instagram: 'example.codecamp' },
    { name: 'Example Tutors LT', instagram: 'example.tutors' },
    { name: 'Example Kids Academy', instagram: 'example.kidsacademy' },
  ],
  retail: [
    { name: 'Example Concept Store', instagram: 'example.conceptstore' },
    { name: 'Example Home Goods', instagram: 'example.homegoods' },
    { name: 'Example Gift Shop', instagram: 'example.giftshop' },
    { name: 'Example Bookshop', instagram: 'example.bookshop' },
  ],
  services: [
    { name: 'Example Design Studio', instagram: 'example.designstudio' },
    { name: 'Example Photo Studio', instagram: 'example.photostudio' },
    { name: 'Example Cleaning Co.', instagram: 'example.cleaning' },
    { name: 'Example Accounting LT', instagram: 'example.accounting' },
  ],
  other: [
    { name: 'Example Local Brand', instagram: 'example.localbrand' },
    { name: 'Example Startup LT', instagram: 'example.startup' },
    { name: 'Example Studio', instagram: 'example.studio' },
    { name: 'Example Collective', instagram: 'example.collective' },
  ],
};

export type Flavour = 'food' | 'tech' | 'style' | 'wellness' | 'general';

export const FLAVOUR_OF: Record<IndustryId, Flavour> = {
  food_beverage: 'food',
  tech_software: 'tech',
  fashion_apparel: 'style',
  beauty: 'style',
  health_wellness: 'wellness',
  education: 'general',
  retail: 'general',
  services: 'general',
  other: 'general',
};

interface FlavourPool {
  topics: string[];
  hashtags: string[];
  tones: ToneKey[];
  /** Our own one-line descriptions of typical posts, by format. */
  posts: Record<ContentType, string[]>;
}

export const FLAVOUR_POOLS: Record<Flavour, FlavourPool> = {
  food: {
    topics: ['Behind the counter', 'New menu items', 'Customer moments', 'Seasonal specials', 'Local sourcing', 'Team stories', 'Recipes and tips'],
    hashtags: ['#vilniuseats', '#shoplocal', '#coffeetime', '#freshbaked', '#foodlt', '#madeinlithuania'],
    tones: ['warm', 'playful', 'witty'],
    posts: {
      reel: ['15-second time-lapse of the morning prep', 'Staff taste-test the new seasonal menu', 'Latte art in slow motion'],
      carousel: ['Five drinks to try this winter', 'How we choose our suppliers', 'The new menu, item by item'],
      static: ['Close-up of a new pastry', 'Weekend opening hours'],
      story: ['Poll: which flavour should we make next?', 'Sold-out countdown for the daily special'],
    },
  },
  tech: {
    topics: ['Product updates', 'Customer stories', 'How-to tips', 'Team culture', 'Industry news', 'Webinars'],
    hashtags: ['#startuplife', '#saas', '#productivity', '#buildinpublic', '#techlt', '#nocode'],
    tones: ['expert', 'straightforward', 'calm'],
    posts: {
      reel: ['30-second product walkthrough', 'Founder answers a customer question on camera', 'Screen recording of a time-saving shortcut'],
      carousel: ['Five shortcuts most users miss', 'Before and after: a customer’s workflow', 'What we shipped this month'],
      static: ['New feature announcement', 'Quote from a happy customer'],
      story: ['Q&A box: ask the team anything', 'Reminder for this week’s live webinar'],
    },
  },
  style: {
    topics: ['New arrivals', 'Styling tips', 'Customer looks', 'Behind the scenes', 'Sustainability', 'Creator collaborations'],
    hashtags: ['#ootd', '#slowfashion', '#skincareroutine', '#madeinlithuania', '#shopsmall', '#grwm'],
    tones: ['bold', 'playful', 'inspiring'],
    posts: {
      reel: ['Get ready with me using three products', 'Packing orders on a busy day', 'One item styled three ways'],
      carousel: ['Winter styling guide', 'Ingredient breakdown of a best-seller', 'Lookbook for the new collection'],
      static: ['Flat lay of the new collection', 'Restock announcement'],
      story: ['“This or that” poll between two colours', 'Countdown to the next drop'],
    },
  },
  wellness: {
    topics: ['Workout tips', 'Client results', 'Healthy habits', 'Class schedule', 'Coach spotlights', 'Nutrition myths'],
    hashtags: ['#wellbeing', '#movemore', '#healthyhabits', '#vilniusfit', '#selfcare', '#mindfulness'],
    tones: ['inspiring', 'warm', 'calm'],
    posts: {
      reel: ['60-second morning stretch routine', 'Coach demonstrates proper form', 'A class from the participant’s point of view'],
      carousel: ['Five myths about recovery', 'This week’s class timetable explained', 'Simple swaps for better sleep'],
      static: ['Client milestone celebration', 'New class announcement'],
      story: ['Quiz: how much water do you drink?', 'Spots left in this week’s classes'],
    },
  },
  general: {
    topics: ['Customer stories', 'Tips and advice', 'Behind the scenes', 'Offers', 'Team spotlight', 'Community'],
    hashtags: ['#smallbusiness', '#shoplocal', '#vilnius', '#supportlocal', '#tips', '#community'],
    tones: ['warm', 'straightforward', 'expert'],
    posts: {
      reel: ['A day in the life of the team', 'A quick tip in 20 seconds', 'Before and after of a recent job'],
      carousel: ['Five questions customers ask us', 'A step-by-step guide', 'What a typical project looks like'],
      static: ['Customer review highlight', 'Holiday opening hours'],
      story: ['Poll: what should we cover next?', 'Last-chance reminder for an offer'],
    },
  },
};
