/**
 * The weekly job's logic, separate from the command line and from Supabase so it
 * can be unit-tested and dry-run against an in-memory store.
 *
 * Order matters: mentors, news and events first (shared tables), then one digest
 * and one set of competitor insights per company that has finished onboarding.
 */
import type { Company, Competitor, CompetitorInsight, Digest, DigestItem, EventItem, Mentor, NewsItem, WeekKey } from '../src/dashboard/backend/types.ts';
import { sampleEvents } from '../src/dashboard/data/events.ts';
import { EXAMPLE_MENTORS } from '../src/dashboard/data/mentors.ts';
import { sampleNewsForDigest } from '../src/dashboard/data/news.ts';
import { SUGGESTION_POOL } from '../src/dashboard/data/competitors.ts';
import { accepted, sampleInsightsForWeek } from '../src/dashboard/lib/competitors.ts';
import { addDays, digestCoverage, parseDateKey, toDateKey, weekKey } from '../src/dashboard/lib/dates.ts';
import { rankForDigest } from '../src/dashboard/lib/relevance.ts';
import { stableId } from '../src/dashboard/lib/seed.ts';
import { COMPLETED_STEP } from '../src/onboarding/config.ts';
import { parseCuratedEvents, parseManualNews, type CuratedEventsFile, type ManualNewsFile } from './entries.ts';

/* ── Store ─────────────────────────────────────────────────────────────────── */

export type UpsertTable = 'mentors' | 'news_items' | 'events' | 'competitor_insights';

export interface UpsertRows {
  mentors: Mentor[];
  news_items: NewsItem[];
  events: EventItem[];
  competitor_insights: CompetitorInsight[];
}

/** Everything the job reads and writes. SupabaseStore writes for real; MemoryStore is for --dry-run and tests. */
export interface JobStore {
  /** Insert or update by id. */
  upsert<T extends UpsertTable>(table: T, rows: UpsertRows[T]): Promise<void>;
  /** News published in [from, toExclusive). */
  listNews(from: Date, toExclusive: Date): Promise<NewsItem[]>;
  /** Companies that finished onboarding; only `companyId` when given. */
  listCompanies(companyId?: string): Promise<Company[]>;
  listCompetitors(companyId: string): Promise<Competitor[]>;
  /** Upserts the digest on (company_id, week_start) and replaces its items. Returns the digest id. */
  saveDigest(digest: Omit<Digest, 'id'>, items: Array<Omit<DigestItem, 'digest_id'>>): Promise<string>;
}

export class MemoryStore implements JobStore {
  readonly tables: UpsertRows = { mentors: [], news_items: [], events: [], competitor_insights: [] };
  readonly digests: Digest[] = [];
  readonly digestItems: DigestItem[] = [];
  readonly companies: Company[];
  readonly competitors: Competitor[];

  constructor(seed: { companies?: Company[]; competitors?: Competitor[] } = {}) {
    this.companies = seed.companies ?? [];
    this.competitors = seed.competitors ?? [];
  }

  async upsert<T extends UpsertTable>(table: T, rows: UpsertRows[T]) {
    const list = this.tables[table] as Array<{ id: string }>;
    for (const row of rows as Array<{ id: string }>) {
      const at = list.findIndex((r) => r.id === row.id);
      if (at >= 0) list[at] = row;
      else list.push(row);
    }
  }

  async listNews(from: Date, toExclusive: Date) {
    return this.tables.news_items.filter((n) => {
      const t = Date.parse(n.published_at);
      return t >= from.getTime() && t < toExclusive.getTime();
    });
  }

  async listCompanies(companyId?: string) {
    return this.companies.filter((c) => c.onboarding_step === COMPLETED_STEP && (!companyId || c.id === companyId));
  }

  async listCompetitors(companyId: string) {
    return this.competitors.filter((c) => c.company_id === companyId);
  }

  async saveDigest(digest: Omit<Digest, 'id'>, items: Array<Omit<DigestItem, 'digest_id'>>) {
    let existing = this.digests.find((d) => d.company_id === digest.company_id && d.week_start === digest.week_start);
    if (existing) Object.assign(existing, digest);
    else this.digests.push((existing = { id: stableId(`digest:${digest.company_id}:${digest.week_start}`), ...digest }));
    const id = existing.id;
    for (let i = this.digestItems.length - 1; i >= 0; i--) if (this.digestItems[i].digest_id === id) this.digestItems.splice(i, 1);
    this.digestItems.push(...items.map((item) => ({ ...item, digest_id: id })));
    return id;
  }
}

/* ── Options ───────────────────────────────────────────────────────────────── */

export type NewsSource = { kind: 'sample' } | { kind: 'manual'; file: ManualNewsFile };
export type EventsSource = { kind: 'sample' } | { kind: 'curated'; file: CuratedEventsFile };

export interface RunOptions {
  /** The Monday the digest is created (it covers the previous Monday–Sunday). */
  week: WeekKey;
  /** "Now", for event dates and timestamps. */
  now: Date;
  companyId?: string;
  news: NewsSource;
  events: EventsSource;
  log?: (line: string) => void;
}

export interface CompanyResult {
  companyId: string;
  name: string | null;
  /** Null when there was no news in the covered week. */
  digestStories: number | null;
  insights: number;
}

export interface RunReport {
  week: WeekKey;
  mentors: number;
  news: number;
  events: number;
  companies: CompanyResult[];
  warnings: string[];
}

export async function runWeekly(store: JobStore, options: RunOptions): Promise<RunReport> {
  const log = options.log ?? (() => {});
  const { week, now } = options;
  const report: RunReport = { week, mentors: 0, news: 0, events: 0, companies: [], warnings: [] };

  // 1. Mentors (example data until real mentors are signed up).
  await store.upsert('mentors', EXAMPLE_MENTORS);
  report.mentors = EXAMPLE_MENTORS.length;
  log(`mentors: ${report.mentors} upserted`);

  // 2. News for the week the digest covers.
  const news = options.news.kind === 'sample' ? sampleNewsForDigest(week) : parseManualNews(options.news.file);
  await store.upsert('news_items', news.items);
  report.news = news.items.length;
  log(`news: ${report.news} upserted (${options.news.kind})`);

  // 3. Events.
  const events = options.events.kind === 'sample' ? sampleEvents(now) : parseCuratedEvents(options.events.file, now);
  await store.upsert('events', events);
  report.events = events.length;
  log(`events: ${report.events} upserted (${options.events.kind})`);

  // 4 + 5. Per company: digest, then competitor insights.
  const { from, to } = digestCoverage(week);
  const covered = await store.listNews(from, addDays(to, 1));
  if (!covered.length) report.warnings.push(`No news published between ${toDateKey(from)} and ${toDateKey(to)}: no digests were made.`);

  const companies = await store.listCompanies(options.companyId);
  if (options.companyId && !companies.length) report.warnings.push(`Company ${options.companyId} was not found or hasn't finished onboarding.`);

  for (const company of companies) {
    const result: CompanyResult = { companyId: company.id, name: company.name, digestStories: null, insights: 0 };

    if (covered.length) {
      const ranked = rankForDigest(covered, company);
      await store.saveDigest(
        { company_id: company.id, week_start: week, generated_at: now.toISOString(), summary: news.summary },
        ranked.map((s, i) => ({ news_item_id: s.item.id, rank: i + 1, relevance_score: s.score, reason: s.reason })),
      );
      result.digestStories = ranked.length;
    }

    const competitors = accepted(await store.listCompetitors(company.id));
    const insights = sampleInsightsForWeek(company, competitors, week);
    if (insights.length) await store.upsert('competitor_insights', insights);
    result.insights = insights.length;

    report.companies.push(result);
    log(`company ${company.id} (${company.name ?? 'unnamed'}): ${result.digestStories ?? 0} stories, ${result.insights} insights`);
  }

  return report;
}

/* ── Command line ──────────────────────────────────────────────────────────── */

export interface CliArgs {
  dryRun: boolean;
  companyId?: string;
  week: WeekKey;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseArgs(argv: string[], now: Date): CliArgs {
  const args: CliArgs = { dryRun: false, week: weekKey(now) };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const next = argv[++i];
      if (next === undefined || next.startsWith('--')) throw new Error(`${arg} needs a value`);
      return next;
    };
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--company') {
      args.companyId = value();
      if (!UUID.test(args.companyId)) throw new Error(`--company must be a company id (uuid), got "${args.companyId}"`);
    } else if (arg === '--week') {
      const week = value();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || Number.isNaN(parseDateKey(week).getTime()) || toDateKey(parseDateKey(week)) !== week) {
        throw new Error(`--week must be a date like 2026-12-07, got "${week}"`);
      }
      if (weekKey(parseDateKey(week)) !== week) throw new Error(`--week must be a Monday. The Monday of that week is ${weekKey(parseDateKey(week))}.`);
      args.week = week;
    } else if (arg === '--help' || arg === '-h') throw new Error('help');
    else throw new Error(`Unknown option "${arg}"`);
  }
  return args;
}

/** "Now" for a run: the real time, or 06:00 UTC on the given Monday when re-running a past or future week. */
export function nowForWeek(week: WeekKey, realNow: Date): Date {
  return weekKey(realNow) === week ? realNow : new Date(parseDateKey(week).getTime() + 6 * 60 * 60 * 1000);
}

/* ── Example company for --dry-run without credentials ─────────────────────── */

export function exampleCompany(id = stableId('example-company:roastery')): { company: Company; competitors: Competitor[] } {
  const created = '2026-01-05T09:00:00.000Z';
  const company: Company = {
    id,
    user_id: stableId('example-user:roastery'),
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
    created_at: created,
    updated_at: created,
  };
  const competitors = SUGGESTION_POOL.food_beverage.slice(0, 3).map<Competitor>((s) => ({
    id: stableId(`example-competitor:${id}:${s.instagram}`),
    company_id: id,
    name: s.name,
    website: null,
    instagram: s.instagram,
    tiktok: null,
    linkedin: null,
    status: 'accepted',
    origin: 'suggested',
    created_at: created,
  }));
  return { company, competitors };
}
