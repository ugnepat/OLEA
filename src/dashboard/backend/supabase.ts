import type { SupabaseClient } from '@supabase/supabase-js';
import { BackendError } from '../../onboarding/backend/types';
import { sampleInsightsForWeek } from '../lib/competitors';
import { addDays, digestCoverage, parseDateKey, weekKey } from '../lib/dates';
import { rankForDigest } from '../lib/relevance';
import { stableId } from '../lib/seed';
import type {
  Competitor,
  CompetitorInsight,
  DashboardBackend,
  Digest,
  DigestEntry,
  EventItem,
  EventStatus,
  FeedbackWithContext,
  HookWithStory,
  Mentor,
  MentorSession,
  NewsItem,
} from './types';

export interface SupabaseDashboardOptions {
  /** The same client the onboarding backend uses (see createSupabaseClient). */
  client: SupabaseClient;
  /**
   * While social and news sources are still sample data: fill gaps the weekly job
   * hasn't filled yet (a competitor added mid-week, a company that signed up after
   * Monday's run) with the same sample logic the job uses. Nothing is written.
   * Turn off once a live provider fills competitor_insights.
   */
  sampleFallback?: boolean;
}

/**
 * Reads and writes the tables in supabase/dashboard.sql. Row level security limits
 * every query to the signed-in company; job-owned tables (insights, news, digests,
 * events, mentors) are read-only here.
 */
export function createSupabaseDashboardBackend({ client, sampleFallback = true }: SupabaseDashboardOptions): DashboardBackend {
  /** Digests built in the browser while the job hasn't run yet, keyed by digest id. */
  const virtualEntries = new Map<string, DigestEntry[]>();

  async function competitorsOf(companyId: string): Promise<Competitor[]> {
    const { data, error } = await client.from('competitors').select('*').eq('company_id', companyId).order('created_at');
    if (error) throw toBackendError(error);
    return data as Competitor[];
  }

  return {
    mode: 'supabase',

    listCompetitors: (company) => competitorsOf(company.id),

    async addCompetitor(company, input) {
      const { data, error } = await client
        .from('competitors')
        .upsert({ company_id: company.id, ...input, instagram: input.instagram.toLowerCase(), status: input.status ?? 'accepted' }, { onConflict: 'company_id,instagram' })
        .select()
        .single();
      if (error) throw toBackendError(error);
      return data as Competitor;
    },

    async setCompetitorStatus(company, competitorId, status) {
      const { data, error } = await client
        .from('competitors')
        .update({ status })
        .eq('id', competitorId)
        .eq('company_id', company.id)
        .select()
        .single();
      if (error) throw toBackendError(error);
      return data as Competitor;
    },

    async listInsights(company, week) {
      const [{ data, error }, competitors] = await Promise.all([
        client.from('competitor_insights').select('*').eq('company_id', company.id).eq('week', week),
        competitorsOf(company.id),
      ]);
      if (error) throw toBackendError(error);
      const stored = data as CompetitorInsight[];
      if (!sampleFallback) return stored;
      const have = new Set(stored.map((i) => i.competitor_id ?? 'self'));
      const missing = sampleInsightsForWeek(company, competitors, week).filter((i) => !have.has(i.competitor_id ?? 'self'));
      return [...stored, ...missing];
    },

    async listDigests(company) {
      const { data, error } = await client.from('digests').select('*').eq('company_id', company.id).order('week_start', { ascending: false });
      if (error) throw toBackendError(error);
      const digests = data as Digest[];
      const current = weekKey(new Date());
      if (!sampleFallback || digests.some((d) => d.week_start === current)) return digests;

      // The job hasn't made this week's digest for this company yet: build it from stored news.
      const { from, to } = digestCoverage(current);
      const news = await client
        .from('news_items')
        .select('*')
        .gte('published_at', from.toISOString())
        .lt('published_at', addDays(to, 1).toISOString());
      if (news.error) throw toBackendError(news.error);
      const items = news.data as NewsItem[];
      if (!items.length) return digests;
      const digest: Digest = {
        id: stableId(`digest:${company.id}:${current}`),
        company_id: company.id,
        week_start: current,
        generated_at: parseDateKey(current).toISOString(),
        summary: '',
      };
      virtualEntries.set(
        digest.id,
        rankForDigest(items, company).map((s, i) => ({
          digest_id: digest.id,
          news_item_id: s.item.id,
          rank: i + 1,
          relevance_score: s.score,
          reason: s.reason,
          news_item: s.item,
        })),
      );
      return [digest, ...digests];
    },

    async listDigestEntries(_company, digestId) {
      const virtual = virtualEntries.get(digestId);
      if (virtual) return virtual;
      const { data, error } = await client.from('digest_items').select('*, news_item:news_items(*)').eq('digest_id', digestId).order('rank');
      if (error) throw toBackendError(error);
      return data as DigestEntry[];
    },

    async listHooks(company) {
      const { data, error } = await client
        .from('hooks')
        .select('*, news_item:news_items(*)')
        .eq('company_id', company.id)
        .order('created_at', { ascending: false });
      if (error) throw toBackendError(error);
      return data as HookWithStory[];
    },

    async saveHook(company, newsItem, patch) {
      const { data, error } = await client
        .from('hooks')
        .upsert({ company_id: company.id, news_item_id: newsItem.id, ...patch }, { onConflict: 'company_id,news_item_id' })
        .select('*, news_item:news_items(*)')
        .single();
      if (error) throw toBackendError(error);
      return data as HookWithStory;
    },

    async deleteHook(company, hookId) {
      const { error } = await client.from('hooks').delete().eq('id', hookId).eq('company_id', company.id);
      if (error) throw toBackendError(error);
    },

    async listEvents() {
      const since = addDays(new Date(), -90).toISOString();
      const { data, error } = await client.from('events').select('*').gte('ends_at', since).order('starts_at');
      if (error) throw toBackendError(error);
      return data as EventItem[];
    },

    async listEventStatuses(company) {
      const { data, error } = await client.from('event_status').select('event_id, status').eq('company_id', company.id);
      if (error) throw toBackendError(error);
      return Object.fromEntries((data as Array<{ event_id: string; status: EventStatus }>).map((row) => [row.event_id, row.status]));
    },

    async setEventStatus(company, eventId, status) {
      const query = status
        ? client.from('event_status').upsert({ company_id: company.id, event_id: eventId, status }, { onConflict: 'company_id,event_id' })
        : client.from('event_status').delete().eq('company_id', company.id).eq('event_id', eventId);
      const { error } = await query;
      if (error) throw toBackendError(error);
    },

    async listMentors() {
      const { data, error } = await client.from('mentors').select('*').order('name');
      if (error) throw toBackendError(error);
      return data as Mentor[];
    },

    async listSessions(company) {
      const { data, error } = await client
        .from('mentor_sessions')
        .select('*')
        .eq('company_id', company.id)
        .order('created_at', { ascending: false });
      if (error) throw toBackendError(error);
      return data as MentorSession[];
    },

    async requestSession(company, request) {
      const { data, error } = await client
        .from('mentor_sessions')
        .insert({ company_id: company.id, ...request })
        .select()
        .single();
      if (error) throw toBackendError(error);
      return data as MentorSession;
    },

    async listFeedback(company) {
      const { data, error } = await client
        .from('mentor_feedback')
        .select('*, session:mentor_sessions!inner(*, mentor:mentors(*))')
        .eq('session.company_id', company.id)
        .order('created_at', { ascending: false });
      if (error) throw toBackendError(error);
      type Row = FeedbackWithContext & { session: MentorSession & { mentor: Mentor } };
      return (data as Row[]).map(({ session: { mentor, ...session }, ...feedback }) => ({ ...feedback, session, mentor }));
    },
  };
}

function toBackendError(error: unknown): BackendError {
  const e = (error ?? {}) as { code?: string; message?: string };
  const message = e.message ?? '';
  if (e.code === '23505') return new BackendError('unknown', 'duplicate');
  if (/competitor_limit/.test(message)) return new BackendError('unknown', 'limit');
  if (/failed to fetch|network/i.test(message)) return new BackendError('network', message);
  return new BackendError('unknown', message);
}
