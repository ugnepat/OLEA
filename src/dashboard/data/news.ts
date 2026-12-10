/*
 * SAMPLE DATA for the Hook Feed, shaped like Marketing Brew stories.
 *
 * Every title and summary here was written by us for testing. None of it is
 * Marketing Brew's text, and none of these are real Marketing Brew articles, so
 * every link points at the Marketing Brew homepage. Each item is stored with
 * import_source "sample" and shown with a "Sample data" label.
 *
 * Four sets rotate by week, so archives look different from week to week.
 * Shared with Node (jobs/weekly.ts): imports keep their .ts extension.
 */
import type { IndustryId, NewsItem, NewsTopic, WeekKey } from '../backend/types.ts';
import { addDays, digestCoverage, weekIndex } from '../lib/dates.ts';
import { stableId } from '../lib/seed.ts';

export const NEWS_SOURCE = { name: 'Marketing Brew', homepage: 'https://www.marketingbrew.com/' } as const;

interface SampleStory {
  slug: string;
  /** 0 = Monday … 4 = Friday of the covered week. */
  day: number;
  topic: NewsTopic;
  title: string;
  summary: string;
  industries: IndustryId[];
  keywords: string[];
}

interface SampleWeek {
  /** "Week in one minute", written by us. */
  summary: string;
  stories: SampleStory[];
}

const SETS: SampleWeek[] = [
  {
    summary:
      'Short, human video keeps beating polished ads, and brands are moving budget to match. Retailers are opening their ad tools to smaller sellers, while tighter household budgets favour small, affordable treats. The takeaway: show real people and real products, and make buying a one-step job.',
    stories: [
      { slug: 'creator-video-budgets', day: 0, topic: 'social_influencers', title: 'Brands shift budget from polished ads to creator-made short videos', summary: 'Small creators with loyal audiences are winning a bigger share of social budgets because their videos feel more trustworthy than studio ads.', industries: [], keywords: ['video', 'creator', 'influencer', 'social', 'budget'] },
      { slug: 'local-roots-coffee', day: 1, topic: 'brand_strategy', title: 'Coffee chains lean on local roots to stand out from global rivals', summary: 'Regional food and drink brands are putting their neighbourhood story front and centre, from packaging to social posts.', industries: ['food_beverage', 'retail'], keywords: ['coffee', 'local', 'packaging', 'cafe', 'food', 'drink'] },
      { slug: 'retail-media-self-serve', day: 1, topic: 'ad_tech', title: 'Retail media networks open self-serve tools to smaller advertisers', summary: 'Retailers selling ad space on their own sites are lowering minimum spends, giving small brands a new way to reach shoppers at checkout.', industries: ['retail', 'food_beverage', 'beauty'], keywords: ['retail', 'ads', 'shopping', 'ecommerce', 'checkout'] },
      { slug: 'ai-writing-editing', day: 2, topic: 'data_tech', title: 'AI writing tools become standard in marketing teams, but editing still matters', summary: 'Most marketers now draft with AI, and the teams seeing results are the ones that edit heavily for voice and accuracy.', industries: ['tech_software', 'services', 'education'], keywords: ['ai', 'content', 'writing', 'software', 'automation'] },
      { slug: 'beauty-livestreams', day: 2, topic: 'social_influencers', title: 'Beauty brands test “get ready with me” livestreams to drive same-day sales', summary: 'Live shopping sessions hosted by creators are turning product demos into immediate orders for skincare and make-up brands.', industries: ['beauty', 'fashion_apparel'], keywords: ['beauty', 'skincare', 'livestream', 'makeup', 'shopping'] },
      { slug: 'small-luxuries', day: 3, topic: 'world_trends', title: 'Shoppers trade down on big purchases but still treat themselves to small luxuries', summary: 'Tighter budgets are pushing people towards affordable treats, which favours coffee, snacks, cosmetics and small gifts.', industries: [], keywords: ['consumer', 'spending', 'price', 'treat', 'gift'] },
      { slug: 'local-club-sponsorship', day: 3, topic: 'sports_marketing', title: 'Local clubs sell more sponsorship packages to neighbourhood businesses', summary: 'Amateur and semi-pro teams are offering cheaper, community-focused sponsorships that suit small local brands.', industries: ['health_wellness', 'food_beverage', 'services'], keywords: ['sponsorship', 'sport', 'community', 'local', 'club'] },
      { slug: 'flexible-subscriptions', day: 4, topic: 'brand_strategy', title: 'Subscription fatigue pushes brands to offer flexible plans', summary: 'Customers are cancelling rigid subscriptions, so brands are adding pause, skip and pay-as-you-go options to keep them.', industries: ['tech_software', 'food_beverage', 'health_wellness'], keywords: ['subscription', 'pricing', 'retention', 'plan', 'delivery'] },
      { slug: 'email-clicks-metric', day: 4, topic: 'data_tech', title: 'Email open rates fall as privacy features spread; clicks become the metric to watch', summary: 'With open tracking less reliable, marketers are judging newsletters by clicks and replies instead.', industries: [], keywords: ['email', 'newsletter', 'privacy', 'metrics', 'analytics'] },
    ],
  },
  {
    summary:
      'Trust was the theme of the week. Founders on camera, customers filming honest reviews and specific product claims all beat polished messaging. Discovery keeps moving to social apps, so what you write on screen and in captions now works like search.',
    stories: [
      { slug: 'founder-led-trust', day: 0, topic: 'brand_strategy', title: 'Founder-led brands win trust by showing the people behind the product', summary: 'Posts where founders explain decisions and admit mistakes are earning more saves and shares than product shots.', industries: [], keywords: ['founder', 'trust', 'story', 'brand', 'team'] },
      { slug: 'micro-influencers-cost', day: 0, topic: 'social_influencers', title: 'Micro-influencers outperform big names on cost per sale', summary: 'Creators with 5,000–50,000 followers are delivering cheaper sales for consumer brands, especially in fashion and beauty.', industries: ['fashion_apparel', 'beauty', 'health_wellness'], keywords: ['influencer', 'creator', 'sales', 'fashion', 'beauty'] },
      { slug: 'social-search', day: 1, topic: 'data_tech', title: 'Search moves to social apps as younger shoppers skip search engines', summary: 'More people now look up restaurants, products and how-tos directly in social apps, so captions and on-screen text matter for discovery.', industries: [], keywords: ['search', 'discovery', 'social', 'seo', 'restaurant'] },
      { slug: 'contextual-ads', day: 1, topic: 'ad_tech', title: 'Cookie changes push small advertisers towards contextual ads', summary: 'As tracking gets harder, ads matched to the content of a page are making a comeback and are often cheaper.', industries: ['tech_software', 'retail'], keywords: ['ads', 'privacy', 'cookies', 'targeting', 'advertising'] },
      { slug: 'resale-fashion', day: 2, topic: 'world_trends', title: 'Second-hand fashion keeps growing as shoppers look for value and lower impact', summary: 'Resale and repair services are going mainstream, and new brands are adding take-back schemes to keep up.', industries: ['fashion_apparel', 'retail'], keywords: ['fashion', 'resale', 'sustainability', 'clothing', 'circular'] },
      { slug: 'video-reviews-bookings', day: 2, topic: 'social_influencers', title: 'Video reviews drive more bookings for local services', summary: 'Short customer testimonials filmed on phones are lifting bookings for salons, gyms, tutors and clinics.', industries: ['services', 'health_wellness', 'beauty', 'education'], keywords: ['reviews', 'testimonial', 'booking', 'local', 'video'] },
      { slug: 'snack-claims', day: 3, topic: 'brand_strategy', title: 'Healthy snack brands rethink packaging claims after consumer pushback', summary: 'Shoppers are wary of vague “healthy” labels, so brands are switching to specific claims they can prove, like protein or sugar content.', industries: ['food_beverage', 'health_wellness'], keywords: ['snack', 'packaging', 'health', 'label', 'nutrition', 'food'] },
      { slug: 'free-mini-lessons', day: 3, topic: 'data_tech', title: 'Online courses use free mini-lessons to fill paid programmes', summary: 'Education companies are offering short free lessons on social media to build trust before asking for a sign-up.', industries: ['education', 'tech_software', 'services'], keywords: ['course', 'education', 'learning', 'lesson', 'signup'] },
      { slug: 'running-clubs', day: 4, topic: 'sports_marketing', title: 'Running clubs become a marketing channel for wellness brands', summary: 'Brands are hosting free weekly runs to meet customers in person and build a community around their products.', industries: ['health_wellness', 'fashion_apparel', 'food_beverage'], keywords: ['running', 'community', 'fitness', 'wellness', 'event'] },
    ],
  },
  {
    summary:
      'Seasonal planning dominated. Ad prices are climbing, so brands are starting earlier, running smaller campaigns and leaning on creators and pop-ups. Behind-the-scenes video keeps winning attention. If you do one thing, plan your holiday content now while reach is still cheap.',
    stories: [
      { slug: 'smaller-seasonal-campaigns', day: 0, topic: 'brand_strategy', title: 'Brands plan smaller, earlier seasonal campaigns to spread costs', summary: 'Instead of one big holiday push, brands are running short campaigns over several weeks to test messages and save budget.', industries: [], keywords: ['seasonal', 'campaign', 'holiday', 'budget', 'planning'] },
      { slug: 'holiday-ad-prices', day: 0, topic: 'ad_tech', title: 'Ad prices on social platforms rise ahead of the holiday season', summary: 'Costs per click usually climb in late autumn, so smaller advertisers are moving spend to earlier weeks and to organic posts.', industries: ['retail', 'fashion_apparel', 'beauty', 'food_beverage'], keywords: ['ads', 'price', 'holiday', 'social', 'cost'] },
      { slug: 'creator-gift-guides', day: 1, topic: 'social_influencers', title: 'Gift guides made with creators help small brands reach new buyers', summary: 'Joint gift guides with local creators give small brands an affordable way to appear in front of new audiences.', industries: ['retail', 'fashion_apparel', 'beauty', 'food_beverage'], keywords: ['gift', 'creator', 'holiday', 'guide', 'local'] },
      { slug: 'pop-up-shops', day: 1, topic: 'world_trends', title: 'Pop-up shops return as brands look for face-to-face sales', summary: 'Short-term stores and market stalls are popular again because they double as content and a way to meet customers.', industries: ['retail', 'food_beverage', 'fashion_apparel'], keywords: ['popup', 'market', 'store', 'retail', 'event'] },
      { slug: 'simple-dashboards', day: 2, topic: 'data_tech', title: 'Simple dashboards beat complex analytics for small marketing teams', summary: 'Teams that track a handful of numbers every week make faster decisions than those buried in reports.', industries: ['tech_software', 'services'], keywords: ['analytics', 'dashboard', 'metrics', 'data', 'reporting'] },
      { slug: 'wellness-bundles', day: 2, topic: 'brand_strategy', title: 'Wellness brands move from discounts to bundles to protect margins', summary: 'Bundling products or sessions is helping wellness brands raise order values without cutting prices.', industries: ['health_wellness', 'beauty', 'services'], keywords: ['bundle', 'pricing', 'discount', 'margin', 'wellness'] },
      { slug: 'behind-the-scenes', day: 3, topic: 'social_influencers', title: 'Behind-the-scenes content keeps outperforming finished product shots', summary: 'Videos of how things are made, packed or delivered are getting more watch time than polished final images.', industries: [], keywords: ['behind', 'video', 'process', 'content', 'authentic'] },
      { slug: 'winter-sports-brands', day: 3, topic: 'sports_marketing', title: 'Winter sports events attract lifestyle brands beyond sportswear', summary: 'Food, drink and beauty brands are joining winter sports events to reach active, social audiences.', industries: ['food_beverage', 'beauty', 'fashion_apparel'], keywords: ['winter', 'sport', 'event', 'sponsorship', 'lifestyle'] },
      { slug: 'messaging-sales', day: 4, topic: 'data_tech', title: 'Messaging apps become a sales channel for small businesses', summary: 'More customers now ask questions and place orders through chat, so quick replies and saved answers are paying off.', industries: ['retail', 'services', 'food_beverage', 'education'], keywords: ['messaging', 'chat', 'sales', 'customer', 'orders'] },
    ],
  },
  {
    summary:
      'This week was about doing more with less: AI tools that reformat one video for every platform, simple tests instead of perfect tracking, and loyalty perks that turn regulars into promoters. Business buyers want stories too, so show real customer examples rather than feature lists.',
    stories: [
      { slug: 'ai-video-reformat', day: 0, topic: 'data_tech', title: 'Small brands use AI to resize and reformat one video for every platform', summary: 'Tools that turn one clip into several formats are saving small teams hours every week.', industries: ['tech_software', 'services', 'retail'], keywords: ['ai', 'video', 'tools', 'automation', 'content'] },
      { slug: 'b2b-storytelling', day: 0, topic: 'brand_strategy', title: 'B2B buyers expect the same storytelling as consumer brands', summary: 'Business customers respond to clear stories and real examples rather than feature lists.', industries: ['tech_software', 'services', 'education'], keywords: ['b2b', 'storytelling', 'sales', 'software', 'customer'] },
      { slug: 'linkedin-creators', day: 1, topic: 'social_influencers', title: 'LinkedIn creators become a channel for business services', summary: 'Consultants, agencies and software firms are partnering with niche LinkedIn creators to reach decision-makers.', industries: ['tech_software', 'services', 'education'], keywords: ['linkedin', 'b2b', 'creator', 'consulting', 'services'] },
      { slug: 'simple-ad-tests', day: 1, topic: 'ad_tech', title: 'Measuring ads without perfect tracking: brands return to simple tests', summary: 'Marketers are using holdout tests and promo codes to see what works, rather than relying only on platform reports.', industries: [], keywords: ['measurement', 'ads', 'testing', 'promo', 'attribution'] },
      { slug: 'origin-stories', day: 2, topic: 'world_trends', title: 'Shoppers want to know where products come from', summary: 'Clear sourcing and origin stories are influencing purchases in food, fashion and beauty.', industries: ['food_beverage', 'fashion_apparel', 'beauty'], keywords: ['sourcing', 'origin', 'transparency', 'local', 'sustainability'] },
      { slug: 'loyalty-perks', day: 2, topic: 'brand_strategy', title: 'Restaurants turn regulars into ambassadors with simple loyalty perks', summary: 'Small perks and early access are encouraging loyal customers to bring friends and post about their visits.', industries: ['food_beverage', 'retail', 'services'], keywords: ['loyalty', 'restaurant', 'cafe', 'regulars', 'referral'] },
      { slug: 'booking-reminders', day: 3, topic: 'data_tech', title: 'Clinics and gyms see results from automated booking reminders', summary: 'Automatic reminders and easy rescheduling are cutting no-shows and freeing up staff time.', industries: ['health_wellness', 'services', 'beauty'], keywords: ['booking', 'reminders', 'clinic', 'gym', 'appointments'] },
      { slug: 'gaming-sponsors', day: 3, topic: 'sports_marketing', title: 'Esports and gaming events draw sponsors from outside gaming', summary: 'Brands from snacks to software are sponsoring gaming tournaments to reach younger audiences.', industries: ['tech_software', 'food_beverage'], keywords: ['gaming', 'esports', 'sponsorship', 'youth', 'event'] },
      { slug: 'comment-reply-videos', day: 4, topic: 'social_influencers', title: 'Comment replies become content: brands answer questions with videos', summary: 'Replying to customer comments with short videos is helping brands show expertise and earn repeat viewers.', industries: [], keywords: ['comments', 'video', 'questions', 'community', 'engagement'] },
    ],
  },
];

/** The sample stories a digest created on `digestWeek` would cover, plus its "Week in one minute". */
export function sampleNewsForDigest(digestWeek: WeekKey): { items: NewsItem[]; summary: string } {
  const set = SETS[((weekIndex(digestWeek) % SETS.length) + SETS.length) % SETS.length];
  const { from } = digestCoverage(digestWeek);
  const items = set.stories.map<NewsItem>((story) => {
    const published = addDays(from, story.day);
    published.setUTCHours(13, 0, 0, 0);
    return {
      id: stableId(`news:${story.slug}:${digestWeek}`),
      title: story.title,
      summary: story.summary,
      source_name: NEWS_SOURCE.name,
      source_url: NEWS_SOURCE.homepage,
      published_at: published.toISOString(),
      topic: story.topic,
      industry_tags: story.industries,
      keywords: story.keywords,
      import_source: 'sample',
    };
  });
  return { items, summary: set.summary };
}
