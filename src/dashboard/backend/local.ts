import { idbGet, idbSet } from '../../onboarding/backend/idb';
import { BackendError } from '../../onboarding/backend/types';
import { sampleEvents } from '../data/events';
import { EXAMPLE_FEEDBACK, EXAMPLE_MENTORS } from '../data/mentors';
import { sampleNewsForDigest } from '../data/news';
import { MAX_COMPETITORS, accepted, sampleInsightsForWeek } from '../lib/competitors';
import { addWeeks, parseDateKey, weekKey } from '../lib/dates';
import { rankForDigest } from '../lib/relevance';
import { stableId } from '../lib/seed';
import type {
  Company,
  Competitor,
  DashboardBackend,
  Digest,
  DigestItem,
  EventStatus,
  FeedbackWithContext,
  Hook,
  MentorFeedback,
  MentorSession,
  NewsItem,
  WeekKey,
} from './types';

/**
 * Demo backend: stores everything in this browser and stands in for the weekly
 * jobs by building digests and sample analysis on first read. Same rules as the
 * database (max 5 competitors, one hook per story), so screens behave the same.
 */

const LATENCY_MS = 250;
const wait = (ms = LATENCY_MS) => new Promise((resolve) => setTimeout(resolve, ms));
/** How many past weekly digests the demo creates, so the archive has something in it. */
const ARCHIVE_WEEKS = 3;

export interface LocalDashboardOptions {
  /** Override "now" (tests, screenshots). */
  now?: () => Date;
}

export function createLocalDashboardBackend({ now = () => new Date() }: LocalDashboardOptions = {}): DashboardBackend {
  const key = (kind: string, id: string) => `db:${kind}:${id}`;
  const read = async <T>(k: string, fallback: T): Promise<T> => (await idbGet<T>(k)) ?? fallback;

  const competitorsOf = (company: Company) => read<Competitor[]>(key('competitors', company.id), []);
  const newsTable = () => read<Record<string, NewsItem>>('db:news', {});

  /** What the Monday job does: one digest per week for this company. */
  async function ensureDigests(company: Company): Promise<Digest[]> {
    const current = weekKey(now());
    const digests = await read<Digest[]>(key('digests', company.id), []);
    let changed = false;
    for (let back = 0; back <= ARCHIVE_WEEKS; back++) {
      const week = addWeeks(current, -back);
      if (digests.some((d) => d.week_start === week)) continue;
      const { items, summary } = sampleNewsForDigest(week);
      await idbSet('db:news', { ...(await newsTable()), ...Object.fromEntries(items.map((item) => [item.id, item])) });
      const digest: Digest = {
        id: stableId(`digest:${company.id}:${week}`),
        company_id: company.id,
        week_start: week,
        generated_at: new Date(parseDateKey(week).getTime() + 6 * 60 * 60 * 1000).toISOString(),
        summary,
      };
      const ranked = rankForDigest(items, company).map<DigestItem>((s, i) => ({
        digest_id: digest.id,
        news_item_id: s.item.id,
        rank: i + 1,
        relevance_score: s.score,
        reason: s.reason,
      }));
      await idbSet(key('digest-items', digest.id), ranked);
      digests.push(digest);
      changed = true;
    }
    digests.sort((a, b) => b.week_start.localeCompare(a.week_start));
    if (changed) await idbSet(key('digests', company.id), digests);
    return digests;
  }

  async function withStory(hook: Hook) {
    const news = await newsTable();
    return { ...hook, news_item: news[hook.news_item_id] };
  }

  return {
    mode: 'local',

    async listCompetitors(company) {
      await wait();
      return competitorsOf(company);
    },

    async addCompetitor(company, input) {
      await wait();
      const list = await competitorsOf(company);
      const handle = input.instagram.toLowerCase();
      const existing = list.find((c) => c.instagram.toLowerCase() === handle);
      const status = input.status ?? 'accepted';
      if (status === 'accepted') {
        if (existing?.status === 'accepted') throw new BackendError('unknown', 'duplicate');
        if (accepted(list).length >= MAX_COMPETITORS) throw new BackendError('unknown', 'limit');
      }
      const competitor: Competitor = {
        ...(existing ?? { id: crypto.randomUUID(), company_id: company.id, created_at: new Date().toISOString() }),
        ...input,
        instagram: handle,
        status,
      };
      await idbSet(key('competitors', company.id), existing ? list.map((c) => (c.id === existing.id ? competitor : c)) : [...list, competitor]);
      return competitor;
    },

    async setCompetitorStatus(company, competitorId, status) {
      await wait(150);
      const list = await competitorsOf(company);
      const target = list.find((c) => c.id === competitorId);
      if (!target) throw new BackendError('unknown', 'not found');
      if (status === 'accepted' && target.status !== 'accepted' && accepted(list).length >= MAX_COMPETITORS) {
        throw new BackendError('unknown', 'limit');
      }
      const updated = { ...target, status };
      await idbSet(key('competitors', company.id), list.map((c) => (c.id === competitorId ? updated : c)));
      return updated;
    },

    async listInsights(company, week: WeekKey) {
      await wait();
      // Sample analysis is deterministic, so the demo computes it instead of storing it.
      return sampleInsightsForWeek(company, await competitorsOf(company), week);
    },

    async listDigests(company) {
      await wait();
      return ensureDigests(company);
    },

    async listDigestEntries(company, digestId) {
      await wait(150);
      const [items, news] = await Promise.all([read<DigestItem[]>(key('digest-items', digestId), []), newsTable()]);
      void company;
      return items.filter((item) => news[item.news_item_id]).map((item) => ({ ...item, news_item: news[item.news_item_id] }));
    },

    async listHooks(company) {
      await wait();
      const hooks = await read<Hook[]>(key('hooks', company.id), []);
      const news = await newsTable();
      return hooks.filter((h) => news[h.news_item_id]).map((h) => ({ ...h, news_item: news[h.news_item_id] }));
    },

    async saveHook(company, newsItem, patch) {
      await wait(200);
      const hooks = await read<Hook[]>(key('hooks', company.id), []);
      const stamp = new Date().toISOString();
      const existing = hooks.find((h) => h.news_item_id === newsItem.id);
      const hook: Hook = existing
        ? { ...existing, ...patch, updated_at: stamp }
        : { id: crypto.randomUUID(), company_id: company.id, news_item_id: newsItem.id, ideas: [], status: 'idea', created_at: stamp, updated_at: stamp, ...patch };
      await idbSet(key('hooks', company.id), existing ? hooks.map((h) => (h.id === hook.id ? hook : h)) : [hook, ...hooks]);
      return withStory(hook);
    },

    async deleteHook(company, hookId) {
      await wait(150);
      const hooks = await read<Hook[]>(key('hooks', company.id), []);
      await idbSet(key('hooks', company.id), hooks.filter((h) => h.id !== hookId));
    },

    async listEvents() {
      await wait();
      return sampleEvents(now());
    },

    async listEventStatuses(company) {
      await wait(100);
      return read<Record<string, EventStatus>>(key('event-status', company.id), {});
    },

    async setEventStatus(company, eventId, status) {
      await wait(150);
      const statuses = await read<Record<string, EventStatus>>(key('event-status', company.id), {});
      if (status) statuses[eventId] = status;
      else delete statuses[eventId];
      await idbSet(key('event-status', company.id), statuses);
    },

    async listMentors() {
      await wait();
      return EXAMPLE_MENTORS;
    },

    async listSessions(company) {
      await wait(150);
      return read<MentorSession[]>(key('sessions', company.id), []);
    },

    async requestSession(company, request) {
      await wait(400);
      const session: MentorSession = {
        id: crypto.randomUUID(),
        company_id: company.id,
        ...request,
        status: 'requested',
        created_at: new Date().toISOString(),
      };
      const sessions = await read<MentorSession[]>(key('sessions', company.id), []);
      await idbSet(key('sessions', company.id), [session, ...sessions]);
      return session;
    },

    async listFeedback(company) {
      await wait();
      const [feedback, sessions] = await Promise.all([
        read<MentorFeedback[]>(key('feedback', company.id), []),
        read<MentorSession[]>(key('sessions', company.id), []),
      ]);
      return feedback.flatMap<FeedbackWithContext>((f) => {
        const session = sessions.find((s) => s.id === f.session_id);
        const mentor = session && EXAMPLE_MENTORS.find((m) => m.id === session.mentor_id);
        return session && mentor ? [{ ...f, session, mentor }] : [];
      });
    },

    async simulateFeedback(company, sessionId) {
      await wait(400);
      const sessions = await read<MentorSession[]>(key('sessions', company.id), []);
      const session = sessions.find((s) => s.id === sessionId);
      if (!session) throw new BackendError('unknown', 'not found');
      await idbSet(key('sessions', company.id), sessions.map((s) => (s.id === sessionId ? { ...s, status: 'completed' as const } : s)));
      const example = EXAMPLE_FEEDBACK[session.mentor_id] ?? { text: 'Great session. Keep going.', rating: 5 };
      const feedback = await read<MentorFeedback[]>(key('feedback', company.id), []);
      await idbSet(key('feedback', company.id), [
        { id: crypto.randomUUID(), session_id: sessionId, text: example.text, rating: example.rating, created_at: new Date().toISOString() },
        ...feedback,
      ]);
    },
  };
}
