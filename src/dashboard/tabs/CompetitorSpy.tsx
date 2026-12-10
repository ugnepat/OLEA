import { useId, useState } from 'react';
import { Binoculars, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { Competitor, CompetitorInput, ContentType } from '../backend/types';
import { CONTENT_TYPES } from '../backend/types';
import { Avatar, DataBadge, EmptyState, LoadFailed, SelectFilter, SkeletonList, TabHeader } from '../components/ui';
import { MAX_COMPETITORS, MIN_COMPETITORS, accepted, suggestCompetitors } from '../lib/competitors';
import { addWeeks, parseDateKey, weekKey } from '../lib/dates';
import { Button, useDocumentTitle } from '../shared';
import { useDashboard, useDashboardQuery } from '../state/DashboardContext';
import { usePersistentState } from '../state/persist';
import { AddCompetitorDialog } from './competitors/AddCompetitorDialog';
import { Comparison } from './competitors/Comparison';
import { Handle, InsightCard } from './competitors/InsightCard';

const WEEKS_SHOWN = 4;

export function CompetitorSpy() {
  const { t, backend, company, fmt, now, notify, industryLabel } = useDashboard();
  const tc = t.competitors;
  useDocumentTitle(t.pageTitles['competitor-spy']);

  const currentWeek = weekKey(now);
  const weeks = Array.from({ length: WEEKS_SHOWN }, (_, i) => addWeeks(currentWeek, -i));
  const [storedWeek, setWeek] = usePersistentState('db:competitors:week', currentWeek);
  const week = weeks.includes(storedWeek) ? storedWeek : currentWeek;
  const [postType, setPostType] = usePersistentState<ContentType | 'all'>('db:competitors:type', 'all');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const yoursId = useId();
  const breakdownId = useId();

  const competitorsQ = useDashboardQuery('competitors', () => backend.listCompetitors(company));
  const all = competitorsQ.data ?? [];
  const tracked = accepted(all);
  const insightsQ = useDashboardQuery(competitorsQ.data ? `insights:${week}:${tracked.map((c) => c.id).join(',')}` : null, () =>
    backend.listInsights(company, week),
    { keepPrevious: true },
  );
  const insights = insightsQ.data ?? [];
  const suggestions = suggestCompetitors(company, all, 4);
  const full = tracked.length >= MAX_COMPETITORS;
  // Reports are created early on Monday morning.
  const reportTime = (w: string) => new Date(parseDateKey(w).getTime() + 6 * 60 * 60 * 1000);
  const nextUpdate = fmt.longDay(reportTime(addWeeks(currentWeek, 1)));

  function upsertLocal(competitor: Competitor) {
    competitorsQ.set((list = []) => (list.some((c) => c.id === competitor.id) ? list.map((c) => (c.id === competitor.id ? competitor : c)) : [...list, competitor]));
  }

  async function add(input: CompetitorInput) {
    const competitor = await backend.addCompetitor(company, input);
    upsertLocal(competitor);
    notify(backend.mode === 'local' ? tc.added(competitor.name) : tc.addedPending(competitor.name));
  }

  async function acceptSuggestion(name: string, instagram: string) {
    setBusy(instagram);
    try {
      await add({ name, instagram, website: null, tiktok: null, linkedin: null, origin: 'suggested' });
    } catch {
      notify(t.common.actionFailed, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  async function dismissSuggestion(name: string, instagram: string) {
    setBusy(instagram);
    try {
      upsertLocal(await backend.addCompetitor(company, { name, instagram, website: null, tiktok: null, linkedin: null, origin: 'suggested', status: 'removed' }));
    } catch {
      notify(t.common.actionFailed, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  async function remove(competitor: Competitor) {
    // Optimistic: the comparison updates at once; Undo puts it back.
    upsertLocal({ ...competitor, status: 'removed' });
    try {
      await backend.setCompetitorStatus(company, competitor.id, 'removed');
      notify(tc.removed(competitor.name), {
        action: {
          label: t.common.undo,
          onClick: async () => {
            upsertLocal(competitor);
            try {
              await backend.setCompetitorStatus(company, competitor.id, 'accepted');
            } catch {
              upsertLocal({ ...competitor, status: 'removed' });
              notify(t.common.actionFailed, { tone: 'error' });
            }
          },
        },
      });
    } catch {
      upsertLocal(competitor);
      notify(t.common.actionFailed, { tone: 'error' });
    }
  }

  const weekOptions = weeks.map((w, i) => ({ value: w, label: tc.weekOption(i, fmt.week(w)) }));
  const typeOptions = [{ value: 'all', label: tc.allTypes }, ...CONTENT_TYPES.map((type) => ({ value: type, label: tc.contentTypes[type] }))];
  const firstIndustry = company.industries[0];

  return (
    <div className="db-tab-panel">
      <TabHeader
        title={tc.title}
        description={tc.description}
        meta={
          <>
            <DataBadge kind="sample" />
            <span className="db-meta-line">
              {t.common.updated(fmt.longDay(reportTime(week)))} · {t.common.nextUpdate(nextUpdate)}
            </span>
          </>
        }
      >
        <SelectFilter className="db-filter--wide" label={tc.weekLabel} value={week} onChange={(e) => setWeek(e.target.value)} options={weekOptions} />
        <SelectFilter label={tc.postTypeLabel} value={postType} onChange={(e) => setPostType(e.target.value as ContentType | 'all')} options={typeOptions} />
      </TabHeader>

      {competitorsQ.status === 'loading' ? (
        <SkeletonList count={2} />
      ) : competitorsQ.status === 'error' ? (
        <LoadFailed onRetry={competitorsQ.reload} />
      ) : (
        <>
          <section className="db-card db-manager" aria-labelledby={yoursId}>
            <div className="db-manager__head">
              <h2 id={yoursId} className="db-section__title">
                {tc.yours} <span className="db-count-pill">{tc.count(tracked.length, MAX_COMPETITORS)}</span>
              </h2>
              <Button variant="secondary" size="sm" icon={<Plus aria-hidden="true" />} onClick={() => setAdding(true)} disabled={full}>
                {tc.add}
              </Button>
            </div>

            {tracked.length === 0 ? (
              <EmptyState compact icon={<Binoculars />} title={tc.emptyTitle} body={tc.emptyBody} />
            ) : (
              <ul className="db-tracked">
                {tracked.map((competitor) => (
                  <li key={competitor.id} className="db-tracked__item">
                    <Avatar name={competitor.name} size="sm" />
                    <span className="db-tracked__text">
                      <span className="db-tracked__name">{competitor.name}</span>
                      <Handle competitor={competitor} />
                    </span>
                    <Button variant="ghost" size="sm" className="db-icon-only" aria-label={tc.removeLabel(competitor.name)} onClick={() => remove(competitor)}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            {full ? (
              <p className="db-note">{tc.full(MAX_COMPETITORS)}</p>
            ) : tracked.length > 0 && tracked.length < MIN_COMPETITORS ? (
              <p className="db-note db-note--accent">{tc.needMore(MIN_COMPETITORS - tracked.length)}</p>
            ) : null}

            {!full && (
              <div className="db-suggest">
                <h3 className="db-label">
                  <Sparkles aria-hidden="true" className="db-inline-icon" /> {tc.suggestionsTitle}
                </h3>
                <p className="db-note">{tc.suggestionsHint(firstIndustry ? industryLabel(firstIndustry) : '')}</p>
                {suggestions.length ? (
                  <ul className="db-suggest__list">
                    {suggestions.map((s) => (
                      <li key={s.instagram} className="db-suggest__item">
                        <Avatar name={s.name} size="sm" />
                        <span className="db-tracked__text">
                          <span className="db-tracked__name">{s.name}</span>
                          <span className="db-handle" title={tc.exampleHandle}>
                            @{s.instagram}
                          </span>
                        </span>
                        <span className="db-suggest__actions">
                          <Button variant="ghost" size="sm" className="db-icon-only" aria-label={tc.dismissLabel(s.name)} title={tc.dismiss} onClick={() => dismissSuggestion(s.name, s.instagram)} disabled={busy !== null}>
                            <X aria-hidden="true" />
                          </Button>
                          <Button variant="secondary" size="sm" icon={<Plus aria-hidden="true" />} aria-label={tc.acceptLabel(s.name)} loading={busy === s.instagram} onClick={() => acceptSuggestion(s.name, s.instagram)}>
                            {tc.accept}
                          </Button>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="db-note">{tc.noSuggestions}</p>
                )}
              </div>
            )}
          </section>

          {tracked.length > 0 &&
            (insightsQ.status === 'error' ? (
              <LoadFailed onRetry={insightsQ.reload} />
            ) : insightsQ.status === 'loading' && !insightsQ.data ? (
              <SkeletonList count={2} />
            ) : (
              <>
                <Comparison competitors={tracked} insights={insights} weekLabel={tc.weekOption(weeks.indexOf(week), fmt.week(week))} />
                <section className="db-section" aria-labelledby={breakdownId}>
                  <div className="db-section__head">
                    <h2 id={breakdownId} className="db-section__title">
                      {tc.breakdownTitle}
                    </h2>
                  </div>
                  <div className="db-insights">
                    {tracked.map((competitor) => (
                      <InsightCard
                        key={competitor.id}
                        competitor={competitor}
                        insight={insights.find((i) => i.competitor_id === competitor.id)}
                        postType={postType}
                        nextUpdate={nextUpdate}
                        onRemove={() => remove(competitor)}
                      />
                    ))}
                  </div>
                </section>
              </>
            ))}
        </>
      )}

      <AddCompetitorDialog open={adding} onClose={() => setAdding(false)} competitors={all} onAdd={add} />
    </div>
  );
}
