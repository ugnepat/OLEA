import { useId } from 'react';
import { useSearchParams } from 'react-router';
import { Archive, Newspaper, Timer } from 'lucide-react';
import { NEWS_TOPICS, type Digest, type DigestEntry, type HookStatus, type NewsTopic } from '../backend/types';
import { DataBadge, EmptyState, LoadFailed, ResultCount, Segmented, SelectFilter, SkeletonList, SourceLine, TabHeader } from '../components/ui';
import { NEWS_SOURCE } from '../data/news';
import { digestCoverage, weekKey } from '../lib/dates';
import { Button, useDocumentTitle } from '../shared';
import { useDashboard, useDashboardQuery } from '../state/DashboardContext';
import { usePersistentState } from '../state/persist';
import { SavedList } from './hooks/SavedList';
import { StoryCard } from './hooks/StoryCard';
import { useHooks } from './hooks/useHooks';

type View = 'current' | 'archive' | 'saved';
const VIEWS: View[] = ['current', 'archive', 'saved'];

function DigestView({ digest, topic, onShowAll, actions }: { digest: Digest; topic: NewsTopic | 'all'; onShowAll: () => void; actions: ReturnType<typeof useHooks> }) {
  const { t, backend, company, fmt } = useDashboard();
  const th = t.hooks;
  const summaryId = useId();
  const entriesQ = useDashboardQuery(`digest:${digest.id}`, () => backend.listDigestEntries(company, digest.id));
  const { from, to } = digestCoverage(digest.week_start);

  if (entriesQ.status === 'loading') return <SkeletonList count={3} />;
  if (entriesQ.status === 'error') return <LoadFailed onRetry={entriesQ.reload} />;

  const entries = entriesQ.data ?? [];
  const shown = entries.filter((e) => topic === 'all' || e.news_item.topic === topic);
  const groups = NEWS_TOPICS.map((id) => ({ id, entries: shown.filter((e) => e.news_item.topic === id).sort((a, b) => a.rank - b.rank) })).filter(
    (g) => g.entries.length,
  );
  const top = entries.find((e) => e.rank === 1);

  return (
    <div className="db-digest">
      <section className="db-card db-minute" aria-labelledby={summaryId}>
        <div className="db-minute__head">
          <span className="db-minute__icon" aria-hidden="true">
            <Timer />
          </span>
          <div>
            <h2 id={summaryId} className="db-section__title">
              {th.weekInOneMinute}
            </h2>
            <p className="db-section__sub">
              {th.digestOf(fmt.week(digest.week_start))} · {th.coverage(fmt.week(from.toISOString().slice(0, 10)), fmt.week(to.toISOString().slice(0, 10)))}
            </p>
          </div>
        </div>
        {digest.summary && <p className="db-minute__text">{digest.summary}</p>}
        {top && (
          <p className="db-minute__top">
            <span className="db-label">{th.mostRelevant}</span>
            <span>{top.news_item.title}</span>
          </p>
        )}
      </section>

      <ResultCount>{th.storyCount(shown.length)}</ResultCount>

      {groups.length === 0 ? (
        <EmptyState compact icon={<Newspaper />} title={th.noTopicMatches(topic === 'all' ? '' : th.topics[topic])}>
          <Button variant="secondary" size="sm" onClick={onShowAll}>
            {th.showAllTopics}
          </Button>
        </EmptyState>
      ) : (
        groups.map((group) => <TopicGroup key={group.id} topic={group.id} entries={group.entries} actions={actions} />)
      )}
    </div>
  );
}

function TopicGroup({ topic, entries, actions }: { topic: NewsTopic; entries: DigestEntry[]; actions: ReturnType<typeof useHooks> }) {
  const { t } = useDashboard();
  const id = useId();
  return (
    <section className="db-topic-group" aria-labelledby={id}>
      <h2 id={id} className="db-topic-group__title">
        <span className="db-topic-dot" data-topic={topic} aria-hidden="true" />
        {t.hooks.topics[topic]}
        <span className="db-count-pill">{entries.length}</span>
      </h2>
      <div className="db-stories">
        {entries.map((entry) => (
          <StoryCard key={entry.news_item_id} entry={entry} actions={actions} />
        ))}
      </div>
    </section>
  );
}

export function HookFeed() {
  const { t, backend, company, fmt, now } = useDashboard();
  const th = t.hooks;
  useDocumentTitle(t.pageTitles['hook-feed']);
  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.includes(params.get('view') as View) ? (params.get('view') as View) : 'current';
  const [topic, setTopic] = usePersistentState<NewsTopic | 'all'>('db:hooks:topic', 'all');
  const [status, setStatus] = usePersistentState<HookStatus | 'all'>('db:hooks:status', 'all');
  const actions = useHooks();

  const digestsQ = useDashboardQuery('digests', () => backend.listDigests(company));
  const digests = digestsQ.data ?? [];
  const currentWeek = weekKey(now);
  const current = digests.find((d) => d.week_start === currentWeek);
  const past = digests.filter((d) => d.week_start < currentWeek);
  const archiveWeek = params.get('week');
  const archived = past.find((d) => d.week_start === archiveWeek) ?? past[0];

  const go = (next: View, extra: Record<string, string> = {}) => setParams({ ...(next === 'current' ? {} : { view: next }), ...extra }, { replace: true });

  const viewOptions = VIEWS.map((v) => ({ value: v, label: v === 'saved' && actions.hooks.length ? `${th.views.saved} (${actions.hooks.length})` : th.views[v] }));
  const topicOptions = [{ value: 'all', label: th.allTopics }, ...NEWS_TOPICS.map((id) => ({ value: id, label: th.topics[id] }))];

  return (
    <div className="db-tab-panel">
      <TabHeader
        title={th.title}
        description={th.description}
        meta={
          <>
            <DataBadge kind="sample" />
            <span className="db-meta-line">
              {t.common.source}: {NEWS_SOURCE.name}
              {current && ` · ${t.common.updated(fmt.longDay(current.generated_at))}`}
            </span>
          </>
        }
      >
        <div className="db-filter">
          <span className="db-filter__label" aria-hidden="true">
            {th.viewsLabel}
          </span>
          <Segmented label={th.viewsLabel} options={viewOptions} value={view} onChange={(next) => next && go(next)} />
        </div>
        {view !== 'saved' && <SelectFilter label={th.topicLabel} value={topic} onChange={(e) => setTopic(e.target.value as NewsTopic | 'all')} options={topicOptions} />}
        {view === 'archive' && archived && (
          <SelectFilter
            label={th.archiveWeekLabel}
            value={archived.week_start}
            onChange={(e) => go('archive', { week: e.target.value })}
            options={past.map((d) => ({ value: d.week_start, label: fmt.week(d.week_start) }))}
          />
        )}
        {view === 'saved' && (
          <SelectFilter
            label={th.statusLabel}
            value={status}
            onChange={(e) => setStatus(e.target.value as HookStatus | 'all')}
            options={[{ value: 'all', label: th.allStatuses }, ...(['idea', 'used', 'done'] as const).map((s) => ({ value: s, label: th.statuses[s] }))]}
          />
        )}
      </TabHeader>

      <SourceLine>{th.sourceNote}</SourceLine>

      {view === 'saved' ? (
        actions.query.status === 'loading' ? (
          <SkeletonList count={2} />
        ) : actions.query.status === 'error' ? (
          <LoadFailed onRetry={actions.query.reload} />
        ) : (
          <SavedList actions={actions} status={status} onGoToDigest={() => go('current')} />
        )
      ) : digestsQ.status === 'loading' ? (
        <SkeletonList count={3} />
      ) : digestsQ.status === 'error' ? (
        <LoadFailed onRetry={digestsQ.reload} />
      ) : view === 'current' ? (
        current ? (
          <DigestView key={current.id} digest={current} topic={topic} actions={actions} onShowAll={() => setTopic('all')} />
        ) : (
          <EmptyState icon={<Newspaper />} title={th.noDigestTitle} body={th.noDigestBody} />
        )
      ) : archived ? (
        <DigestView key={archived.id} digest={archived} topic={topic} actions={actions} onShowAll={() => setTopic('all')} />
      ) : (
        <EmptyState icon={<Archive />} title={th.archiveEmptyTitle} body={th.archiveEmptyBody} />
      )}
    </div>
  );
}
