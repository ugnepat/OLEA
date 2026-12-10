import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCompany } from '../test-utils';
import { createLocalDashboardBackend } from './local';
import type { CompetitorInput } from './types';

// The demo backend stores data in IndexedDB; swap it for a Map so it runs in Node.
const store = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../../onboarding/backend/idb', () => ({
  idbGet: async (key: string) => structuredClone(store.get(key)),
  idbSet: async (key: string, value: unknown) => void store.set(key, structuredClone(value)),
}));

beforeEach(() => {
  store.clear();
  vi.useFakeTimers({ toFake: ['setTimeout'] });
});
afterEach(() => vi.useRealTimers());

/** Lets the backend's fake latency pass. */
async function run<T>(promise: Promise<T>): Promise<T> {
  const settled = promise.then(
    (value) => ({ value }),
    (error: unknown) => ({ error }),
  );
  await vi.runAllTimersAsync();
  const result = await settled;
  if ('error' in result) throw result.error;
  return result.value;
}

const input = (handle: string): CompetitorInput => ({ name: `Example ${handle}`, website: null, instagram: handle, tiktok: null, linkedin: null, origin: 'manual' });

describe('local backend: competitors', () => {
  const company = makeCompany();

  it('allows at most 5 accepted competitors', async () => {
    const backend = createLocalDashboardBackend();
    for (const h of ['a1', 'a2', 'a3', 'a4', 'a5']) await run(backend.addCompetitor(company, input(h)));
    await expect(run(backend.addCompetitor(company, input('a6')))).rejects.toThrow('limit');
    // Dismissing a suggestion is still allowed when full.
    await run(backend.addCompetitor(company, { ...input('dismissed'), status: 'removed' }));
    expect((await run(backend.listCompetitors(company))).filter((c) => c.status === 'accepted')).toHaveLength(5);
  });

  it('frees a slot when a competitor is removed, and re-accepting respects the limit', async () => {
    const backend = createLocalDashboardBackend();
    const added = [];
    for (const h of ['b1', 'b2', 'b3', 'b4', 'b5']) added.push(await run(backend.addCompetitor(company, input(h))));
    await run(backend.setCompetitorStatus(company, added[0].id, 'removed'));
    await run(backend.addCompetitor(company, input('b6')));
    await expect(run(backend.setCompetitorStatus(company, added[0].id, 'accepted'))).rejects.toThrow('limit');
  });

  it('rejects a duplicate handle, ignoring case', async () => {
    const backend = createLocalDashboardBackend();
    await run(backend.addCompetitor(company, input('dup')));
    await expect(run(backend.addCompetitor(company, input('DUP')))).rejects.toThrow('duplicate');
  });

  it('the comparison updates when competitors change', async () => {
    const backend = createLocalDashboardBackend({ now: () => new Date('2026-12-10T12:00:00Z') });
    const one = await run(backend.addCompetitor(company, input('c1')));
    await run(backend.addCompetitor(company, input('c2')));
    let insights = await run(backend.listInsights(company, '2026-12-07'));
    expect(insights.map((i) => i.competitor_id)).toEqual([null, one.id, expect.any(String)]);
    await run(backend.setCompetitorStatus(company, one.id, 'removed'));
    insights = await run(backend.listInsights(company, '2026-12-07'));
    expect(insights.map((i) => i.competitor_id)).not.toContain(one.id);
    expect(insights).toHaveLength(2);
  });
});
