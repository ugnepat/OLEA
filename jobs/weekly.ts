/**
 * Weekly job: fills mentors, news, events, digests and competitor insights.
 *
 *   node jobs/weekly.ts [--dry-run] [--company <id>] [--week YYYY-MM-DD]
 *
 * Environment (server-only; never prefix these with VITE_):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   required unless --dry-run
 *   NEWS_SOURCE=sample|manual                 default sample
 *   NEWS_MANUAL_FILE=path.json                required when NEWS_SOURCE=manual
 *   EVENTS_SOURCE=sample|curated              default sample
 *   EVENTS_CURATED_FILE=path.json             required when EVENTS_SOURCE=curated
 *
 * --dry-run never connects to Supabase: it runs every step against an in-memory
 * store holding one example company, and prints what it would write.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryStore, exampleCompany, nowForWeek, parseArgs, runWeekly, type EventsSource, type JobStore, type NewsSource } from './run.ts';
import { SupabaseStore } from './supabase-store.ts';

const USAGE = `Usage: node jobs/weekly.ts [--dry-run] [--company <id>] [--week YYYY-MM-DD]

  --dry-run        Run every step in memory with an example company. Writes nothing; needs no keys.
  --company <id>   Only build the digest and insights for this company.
  --week <date>    The Monday to build for (default: this week's Monday, UTC).`;

function readJson(variable: string, path: string | undefined): unknown {
  if (!path) throw new Error(`${variable} is not set.`);
  try {
    return JSON.parse(readFileSync(resolve(path), 'utf8'));
  } catch (error) {
    throw new Error(`Could not read ${variable}=${path}: ${(error as Error).message}`);
  }
}

function newsSource(env: NodeJS.ProcessEnv): NewsSource {
  const kind = env.NEWS_SOURCE || 'sample';
  if (kind === 'sample') return { kind };
  if (kind === 'manual') return { kind, file: readJson('NEWS_MANUAL_FILE', env.NEWS_MANUAL_FILE) as never };
  throw new Error(`NEWS_SOURCE must be "sample" or "manual", got "${kind}". Automated collection from Marketing Brew needs written permission first (see DATA-SOURCES.md).`);
}

function eventsSource(env: NodeJS.ProcessEnv): EventsSource {
  const kind = env.EVENTS_SOURCE || 'sample';
  if (kind === 'sample') return { kind };
  if (kind === 'curated') return { kind, file: readJson('EVENTS_CURATED_FILE', env.EVENTS_CURATED_FILE) as never };
  throw new Error(`EVENTS_SOURCE must be "sample" or "curated", got "${kind}".`);
}

async function main() {
  const realNow = new Date();
  let args;
  try {
    args = parseArgs(process.argv.slice(2), realNow);
  } catch (error) {
    const message = (error as Error).message;
    console[message === 'help' ? 'log' : 'error'](message === 'help' ? USAGE : `${message}\n\n${USAGE}`);
    process.exitCode = message === 'help' ? 0 : 2;
    return;
  }

  const env = process.env;
  for (const name of Object.keys(env)) {
    if (name.startsWith('VITE_') && /SERVICE_ROLE|SECRET/i.test(name)) {
      throw new Error(`${name} looks like a server secret with a VITE_ prefix, which Vite would bundle into the browser. Rename it to SUPABASE_SERVICE_ROLE_KEY.`);
    }
  }

  let store: JobStore;
  let memory: MemoryStore | undefined;
  if (args.dryRun) {
    const example = exampleCompany(args.companyId);
    store = memory = new MemoryStore({ companies: [example.company], competitors: example.competitors });
    console.log('Dry run: nothing is written. Using an in-memory store with one example company.');
  } else {
    const url = env.SUPABASE_URL?.trim();
    const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (or pass --dry-run).');
    store = new SupabaseStore(url, key);
  }

  const report = await runWeekly(store, {
    week: args.week,
    now: nowForWeek(args.week, realNow),
    companyId: args.companyId,
    news: newsSource(env),
    events: eventsSource(env),
    log: (line) => console.log(`  ${line}`),
  });

  const stories = report.companies.reduce((sum, c) => sum + (c.digestStories ?? 0), 0);
  const insights = report.companies.reduce((sum, c) => sum + c.insights, 0);
  console.log(
    `\nWeek ${report.week}: ${report.mentors} mentors, ${report.news} news items, ${report.events} events, ` +
      `${report.companies.length} companies, ${report.companies.filter((c) => c.digestStories !== null).length} digests (${stories} stories), ${insights} insights.`,
  );
  if (memory) {
    for (const digest of memory.digests) {
      console.log(`\nDigest for ${digest.company_id}:`);
      for (const item of memory.digestItems.filter((i) => i.digest_id === digest.id).sort((a, b) => a.rank - b.rank)) {
        const story = memory.tables.news_items.find((n) => n.id === item.news_item_id);
        console.log(`  ${String(item.rank).padStart(2)}. [${item.relevance_score}] ${story?.title}`);
      }
    }
  }
  for (const warning of report.warnings) console.warn(`Warning: ${warning}`);
}

main().catch((error: unknown) => {
  console.error(`Weekly job failed: ${(error as Error).message}`);
  process.exitCode = 1;
});
