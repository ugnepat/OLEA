/**
 * JobStore backed by Supabase, using the SERVICE ROLE key (bypasses row level
 * security). Server-only: never import this into the browser bundle.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Company, Competitor, Digest, DigestItem, NewsItem } from '../src/dashboard/backend/types.ts';
import { COMPLETED_STEP } from '../src/onboarding/config.ts';
import type { JobStore, UpsertRows, UpsertTable } from './run.ts';

const BATCH = 500;
const PAGE = 1000;

function fail(what: string, error: { message: string; details?: string | null; hint?: string | null }): never {
  throw new Error(`${what}: ${error.message}${error.details ? ` (${error.details})` : ''}${error.hint ? ` Hint: ${error.hint}` : ''}`);
}

export class SupabaseStore implements JobStore {
  private readonly client: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }

  async upsert<T extends UpsertTable>(table: T, rows: UpsertRows[T]) {
    const all: readonly object[] = rows;
    for (let i = 0; i < all.length; i += BATCH) {
      const { error } = await this.client.from(table).upsert(all.slice(i, i + BATCH), { onConflict: 'id' });
      if (error) fail(`Upserting ${table}`, error);
    }
  }

  async listNews(from: Date, toExclusive: Date) {
    const out: NewsItem[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { data, error } = await this.client
        .from('news_items')
        .select('id, title, summary, source_name, source_url, published_at, topic, industry_tags, keywords, import_source')
        .gte('published_at', from.toISOString())
        .lt('published_at', toExclusive.toISOString())
        .order('published_at')
        .range(offset, offset + PAGE - 1);
      if (error) fail('Reading news_items', error);
      out.push(...(data as NewsItem[]));
      if (data.length < PAGE) return out;
    }
  }

  async listCompanies(companyId?: string) {
    const out: Company[] = [];
    for (let offset = 0; ; offset += PAGE) {
      let query = this.client.from('companies').select('*').eq('onboarding_step', COMPLETED_STEP).order('created_at').range(offset, offset + PAGE - 1);
      if (companyId) query = query.eq('id', companyId);
      const { data, error } = await query;
      if (error) fail('Reading companies', error);
      out.push(...(data as Company[]));
      if (data.length < PAGE) return out;
    }
  }

  async listCompetitors(companyId: string) {
    const { data, error } = await this.client.from('competitors').select('*').eq('company_id', companyId).eq('status', 'accepted').order('created_at');
    if (error) fail('Reading competitors', error);
    return data as Competitor[];
  }

  async saveDigest(digest: Omit<Digest, 'id'>, items: Array<Omit<DigestItem, 'digest_id'>>) {
    // No id in the payload: an existing digest keeps its id (hooks and links stay valid).
    const { data, error } = await this.client.from('digests').upsert(digest, { onConflict: 'company_id,week_start' }).select('id').single();
    if (error) fail('Upserting digests', error);
    const id = (data as { id: string }).id;

    const removed = await this.client.from('digest_items').delete().eq('digest_id', id);
    if (removed.error) fail('Clearing digest_items', removed.error);
    if (items.length) {
      const inserted = await this.client.from('digest_items').insert(items.map((item) => ({ ...item, digest_id: id })));
      if (inserted.error) fail('Inserting digest_items', inserted.error);
    }
    return id;
  }
}
