import { useId, useState } from 'react';
import { Link } from 'react-router';
import { CalendarClock, CheckCircle2, Info, Send, UserRoundSearch } from 'lucide-react';
import type { Expertise, IndustryId, Mentor, MentorSession } from '../backend/types';
import { Avatar, ChipFilter, EmptyState, LoadFailed, MatchPill, ResultCount, SelectFilter, SkeletonList, TabHeader, DataBadge } from '../components/ui';
import { DEFAULT_MENTOR_FILTERS, filterMentors, matchMentor, type MentorFilters, type MentorMatch } from '../lib/mentors';
import { Button, buttonClass, useDocumentTitle } from '../shared';
import { useDashboard, useDashboardQuery } from '../state/DashboardContext';
import { usePersistentState } from '../state/persist';
import { RequestDialog } from './mentors/RequestDialog';

function useReasons() {
  const { t, industryLabel } = useDashboard();
  const tm = t.mentors;
  return (reason: MentorMatch['reasons'][number]) => {
    switch (reason.kind) {
      case 'industry':
        return tm.reasons.industry(industryLabel(reason.industry));
      case 'problem':
        return tm.reasons.problem(tm.expertise[reason.expertise]);
      case 'profile':
        return tm.reasons.profile(tm.expertise[reason.expertise]);
      default:
        return tm.reasons.general;
    }
  };
}

function MentorCard({ mentor, match, session, onRequest }: { mentor: Mentor; match: MentorMatch; session: MentorSession | undefined; onRequest: () => void }) {
  const { t, industryLabel } = useDashboard();
  const tm = t.mentors;
  const reasonText = useReasons();
  const nameId = useId();
  const days = t.competitors.weekdaysShort;
  const pending = session && (session.status === 'requested' || session.status === 'confirmed');

  return (
    <article className="db-mentor" aria-labelledby={nameId}>
      <div className="db-mentor__top">
        <Avatar name={mentor.name} src={mentor.photo_url} size="lg" label={mentor.example_data ? tm.exampleAvatar(mentor.name) : mentor.name} />
        <div className="db-mentor__who">
          {mentor.example_data && <span className="db-badge db-badge--example">{tm.exampleTag}</span>}
          <h3 id={nameId} className="db-mentor__name">
            {mentor.name}
          </h3>
          <p className="db-mentor__role">{tm.role(mentor.job_title, mentor.company_name)}</p>
          <p className="db-mentor__facts">
            {industryLabel(mentor.industry)} · {tm.experience(mentor.experience_years)}
          </p>
        </div>
      </div>

      <div className="db-mentor__match">
        <span aria-label={tm.matchLabel(match.score)}>
          <MatchPill score={match.score} label={tm.match(match.score)} />
        </span>
        <ul className="db-mentor__reasons">
          {match.reasons.map((reason, i) => (
            <li key={i}>
              <CheckCircle2 aria-hidden="true" />
              {reasonText(reason)}
            </li>
          ))}
        </ul>
      </div>

      <p className="db-mentor__bio">{mentor.bio}</p>

      <div className="db-mentor__block">
        <h4 className="db-label">{tm.helpsWith}</h4>
        <ul className="db-tags">
          {mentor.expertise.map((e) => (
            <li key={e}>{tm.expertise[e]}</li>
          ))}
        </ul>
      </div>
      <div className="db-mentor__block">
        <h4 className="db-label">{tm.usuallyFree}</h4>
        <p className="db-mentor__slots">
          <CalendarClock aria-hidden="true" />
          {mentor.availability.slots.map((s) => tm.slot(days[s.day], s.start, s.end)).join(' · ')}
        </p>
      </div>

      <div className="db-mentor__cta">
        {pending ? (
          <p className="db-sent">
            <Send aria-hidden="true" />
            {tm.requested} · {tm.sessionStatus[session.status]}
          </p>
        ) : (
          <Button block onClick={onRequest}>
            {tm.request}
          </Button>
        )}
      </div>
    </article>
  );
}

function Sessions({ sessions, mentors, onSimulate, simulating }: { sessions: MentorSession[]; mentors: Mentor[]; onSimulate?: (session: MentorSession) => void; simulating: string | null }) {
  const { t, fmt, paths } = useDashboard();
  const tm = t.mentors;
  const id = useId();
  return (
    <section className="db-card db-sessions" aria-labelledby={id}>
      <h2 id={id} className="db-section__title">
        {tm.sessionsTitle} <span className="db-count-pill">{sessions.length}</span>
      </h2>
      <ul className="db-sessions__list">
        {sessions.map((session) => {
          const mentor = mentors.find((m) => m.id === session.mentor_id);
          return (
            <li key={session.id} className="db-session" data-status={session.status}>
              <div className="db-session__text">
                <strong>{session.topic}</strong>
                <span>
                  {tm.sessionWith(mentor?.name ?? '—')}
                  {session.requested_slots[0] && ` · ${tm.firstChoice(`${fmt.day(session.requested_slots[0])}, ${fmt.time(session.requested_slots[0])}`)}`}
                </span>
              </div>
              <span className="db-session__status">{tm.sessionStatus[session.status]}</span>
              {session.status === 'completed' ? (
                <Link className={buttonClass('ghost', 'sm')} to={paths.profile}>
                  {tm.seeFeedback}
                </Link>
              ) : (
                onSimulate &&
                session.status === 'requested' && (
                  <Button variant="ghost" size="sm" title={tm.simulateHint} loading={simulating === session.id} onClick={() => onSimulate(session)}>
                    {tm.simulate}
                  </Button>
                )
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function MentorMatching() {
  const { t, backend, company, notify, cache } = useDashboard();
  const tm = t.mentors;
  useDocumentTitle(t.pageTitles.mentors);
  const [filters, setFilters] = usePersistentState<MentorFilters>('db:mentors:filters', DEFAULT_MENTOR_FILTERS);
  const update = (patch: Partial<MentorFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const [requesting, setRequesting] = useState<Mentor | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [simulating, setSimulating] = useState<string | null>(null);

  const mentorsQ = useDashboardQuery('mentors', () => backend.listMentors());
  const sessionsQ = useDashboardQuery('sessions', () => backend.listSessions(company));
  const mentors = mentorsQ.data ?? [];
  const sessions = sessionsQ.data ?? [];
  const ranked = filterMentors(mentors, filters)
    .map((mentor) => ({ mentor, match: matchMentor(mentor, company) }))
    .sort((a, b) => b.match.score - a.match.score);

  const industries = [...new Set(mentors.map((m) => m.industry))] as IndustryId[];
  const skills = [...new Set(mentors.flatMap((m) => m.expertise))] as Expertise[];
  const { industryLabel } = useDashboard();
  const filtered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_MENTOR_FILTERS);
  const hasExamples = mentors.some((m) => m.example_data);

  async function simulate(session: MentorSession) {
    if (!backend.simulateFeedback) return;
    setSimulating(session.id);
    try {
      await backend.simulateFeedback(company, session.id);
      sessionsQ.set((list = []) => list.map((s) => (s.id === session.id ? { ...s, status: 'completed' } : s)));
      // The profile page reads feedback fresh next time.
      void cache.fetch(`${company.id}:${company.updated_at}:feedback`, () => backend.listFeedback(company), true);
      notify(tm.feedbackAdded);
    } catch {
      notify(t.common.actionFailed, { tone: 'error' });
    } finally {
      setSimulating(null);
    }
  }

  return (
    <div className="db-tab-panel">
      <TabHeader title={tm.title} description={tm.description} meta={hasExamples ? <DataBadge kind="example" /> : undefined}>
        <SelectFilter
          label={tm.industryLabel}
          value={filters.industry}
          onChange={(e) => update({ industry: e.target.value as IndustryId | '' })}
          options={[{ value: '', label: tm.allIndustries }, ...industries.map((id) => ({ value: id, label: industryLabel(id) }))]}
        />
        <SelectFilter
          label={tm.availabilityLabel}
          value={filters.availability}
          onChange={(e) => update({ availability: e.target.value as MentorFilters['availability'] })}
          options={(['any', 'weekday_day', 'weekday_evening', 'weekend'] as const).map((v) => ({ value: v, label: tm.availability[v] }))}
        />
        <ChipFilter<Expertise> label={tm.expertiseLabel} options={skills.map((e) => ({ value: e, label: tm.expertise[e] }))} value={filters.expertise} onChange={(expertise) => update({ expertise })} />
      </TabHeader>

      {hasExamples && (
        <div className="ob-alert ob-alert--info db-example-note" role="note">
          <Info aria-hidden="true" />
          <div className="ob-alert__body">
            <strong>{tm.exampleTitle}</strong>
            <span>{tm.exampleBody}</span>
          </div>
        </div>
      )}

      {mentorsQ.status === 'loading' ? (
        <SkeletonList count={3} />
      ) : mentorsQ.status === 'error' ? (
        <LoadFailed onRetry={mentorsQ.reload} />
      ) : (
        <>
          {sessions.length > 0 && <Sessions sessions={sessions} mentors={mentors} onSimulate={backend.simulateFeedback ? simulate : undefined} simulating={simulating} />}

          <div className="db-results-bar">
            <ResultCount>{tm.count(ranked.length)}</ResultCount>
            {filtered && (
              <Button variant="ghost" size="sm" onClick={() => setFilters(DEFAULT_MENTOR_FILTERS)}>
                {t.common.clearFilters}
              </Button>
            )}
          </div>

          {ranked.length === 0 ? (
            <EmptyState compact icon={<UserRoundSearch />} title={tm.emptyTitle} body={tm.emptyBody}>
              <Button variant="secondary" size="sm" onClick={() => setFilters(DEFAULT_MENTOR_FILTERS)}>
                {t.common.clearFilters}
              </Button>
            </EmptyState>
          ) : (
            <div className="db-mentors">
              {ranked.map(({ mentor, match }) => (
                <MentorCard
                  key={mentor.id}
                  mentor={mentor}
                  match={match}
                  session={sessions.find((s) => s.mentor_id === mentor.id && (s.status === 'requested' || s.status === 'confirmed'))}
                  onRequest={() => {
                    setRequesting(mentor);
                    setDialogOpen(true);
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      <RequestDialog
        mentor={requesting}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSent={(session) => sessionsQ.set((list = []) => [session, ...list])}
      />
    </div>
  );
}
