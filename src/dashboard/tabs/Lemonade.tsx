import { useId, useState } from 'react';
import { CalendarDays, Citrus, ClipboardList, MapPin, Ticket, Users } from 'lucide-react';
import { EVENT_FORMATS, type EventFormat, type EventItem, type EventSource, type EventStatus } from '../backend/types';
import { ChipFilter, CopyButton, DataBadge, EmptyState, ExternalLink, LoadFailed, ResultCount, Segmented, SelectFilter, SkeletonList, SourceLine, TabHeader } from '../components/ui';
import { DEFAULT_EVENT_FILTERS, citiesOf, filterEvents, isRelevant, isUpcoming, upcomingPlans, type EventFilters } from '../lib/events';
import { prepChecklist } from '../lib/ideas';
import { Button, cx, useDocumentTitle } from '../shared';
import { useDashboard, useDashboardQuery } from '../state/DashboardContext';
import { usePersistentState } from '../state/persist';

const STATUSES: EventStatus[] = ['interested', 'going', 'done'];

function usePrice() {
  const { t } = useDashboard();
  return (event: EventItem) =>
    event.price_cents === 0
      ? t.events.free
      : new Intl.NumberFormat(t.dateLocale, { style: 'currency', currency: event.currency, maximumFractionDigits: event.price_cents % 100 ? 2 : 0 }).format(event.price_cents / 100);
}

function DateBlock({ iso }: { iso: string }) {
  const { t } = useDashboard();
  const date = new Date(iso);
  return (
    <span className="db-date" aria-hidden="true">
      <span className="db-date__month">{new Intl.DateTimeFormat(t.dateLocale, { month: 'short' }).format(date)}</span>
      <span className="db-date__day">{date.getDate()}</span>
    </span>
  );
}

function Checklist({ event }: { event: EventItem }) {
  const { t, company, userId } = useDashboard();
  const te = t.events;
  const prep = prepChecklist(event, company, t);
  // Ticks are kept on this device only; they're a personal to-do list.
  const [ticked, setTicked] = usePersistentState<number[]>(`db-prep:${userId}:${event.id}`, [], 'local');
  const bringId = useId();

  return (
    <div className="db-prep">
      <section aria-labelledby={bringId}>
        <h4 id={bringId} className="db-label">
          {te.bring}
        </h4>
        <ul className="db-checklist">
          {prep.bring.map((item, i) => (
            <li key={item}>
              <label className="db-check">
                <input type="checkbox" checked={ticked.includes(i)} onChange={(e) => setTicked((list) => (e.target.checked ? [...list, i] : list.filter((n) => n !== i)))} />
                <span className="db-check__box" aria-hidden="true" />
                <span>{item}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>
      <section className="db-prep__block">
        <div className="db-prep__head">
          <h4 className="db-label">{te.pitchDraft}</h4>
          <CopyButton text={prep.pitch} label={`${t.common.copy}: ${te.pitchDraft}`} />
        </div>
        <p className="db-prep__pitch">{prep.pitch}</p>
        <p className="db-fineprint">{te.pitchLength(prep.words, prep.seconds)}</p>
      </section>
      <section className="db-prep__block">
        <div className="db-prep__head">
          <h4 className="db-label">{te.question}</h4>
          <CopyButton text={prep.question} label={`${t.common.copy}: ${te.question}`} />
        </div>
        <p className="db-prep__question">“{prep.question}”</p>
      </section>
    </div>
  );
}

function EventCard({ event, status, onStatus }: { event: EventItem; status: EventStatus | undefined; onStatus: (status: EventStatus | null) => void }) {
  const { t, fmt, company, industryLabel, now } = useDashboard();
  const te = t.events;
  const price = usePrice();
  const titleId = useId();
  const prepId = useId();
  const [open, setOpen] = useState(false);
  const relevant = isRelevant(event, company);
  const upcoming = isUpcoming(event, now);
  const matched = event.industry_tags.filter((tag) => company.industries.includes(tag));

  return (
    <article className="db-event" aria-labelledby={titleId} data-status={status}>
      <div className="db-event__top">
        <DateBlock iso={event.starts_at} />
        <div className="db-event__main">
          <div className="db-event__tags">
            <span className="db-tag" data-format={event.format}>
              {te.formats[event.format]}
            </span>
            <span className={cx('db-price', event.price_cents === 0 && 'db-price--free')}>{price(event)}</span>
            {relevant && <span className="db-tag db-tag--accent">{te.forIndustries(matched.map(industryLabel).join(', '))}</span>}
          </div>
          <h3 id={titleId} className="db-event__title">
            {event.title}
          </h3>
          <ul className="db-event__facts">
            <li>
              <CalendarDays aria-hidden="true" />
              {fmt.longDay(event.starts_at)}, {fmt.time(event.starts_at)}–{fmt.time(event.ends_at)}
            </li>
            <li>
              <MapPin aria-hidden="true" />
              {event.city ? [event.venue, event.city].filter(Boolean).join(', ') : te.online}
            </li>
            <li>
              <Users aria-hidden="true" />
              {te.organiser(event.organiser)}
            </li>
          </ul>
        </div>
      </div>
      <p className="db-event__desc">{event.description}</p>
      <div className="db-event__actions">
        <Segmented
          label={te.statusGroup(event.title)}
          size="sm"
          clearable
          options={STATUSES.filter((s) => upcoming || s === 'done').map((s) => ({ value: s, label: te.statuses[s] }))}
          value={status ?? null}
          onChange={onStatus}
        />
        <div className="db-event__links">
          {upcoming && (
            <Button variant="secondary" size="sm" icon={<ClipboardList aria-hidden="true" />} aria-expanded={open} aria-controls={open ? prepId : undefined} onClick={() => setOpen((v) => !v)}>
              {open ? te.hidePrep : te.prepare}
            </Button>
          )}
          <ExternalLink href={event.url} label={te.eventPageLabel(event.title)}>
            {te.eventPage}
          </ExternalLink>
        </div>
      </div>
      {open && (
        <div id={prepId} className="db-reveal">
          <Checklist event={event} />
        </div>
      )}
    </article>
  );
}

export function Lemonade() {
  const { t, backend, company, fmt, now, notify } = useDashboard();
  const te = t.events;
  useDocumentTitle(t.pageTitles.lemonade);
  const [filters, setFilters] = usePersistentState<EventFilters>('db:events:filters', DEFAULT_EVENT_FILTERS);
  const update = (patch: Partial<EventFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const upcomingId = useId();

  const eventsQ = useDashboardQuery('events', () => backend.listEvents());
  const statusQ = useDashboardQuery('event-status', () => backend.listEventStatuses(company));
  const events = eventsQ.data ?? [];
  const statuses = statusQ.data ?? {};
  const shown = filterEvents(events, filters, company, now);
  const plans = upcomingPlans(events, statuses, now);
  const cities = citiesOf(events);
  const sources = [...new Set(events.map((e) => e.source))] as EventSource[];
  const lastUpdated = events.reduce<string | null>((latest, e) => (!latest || e.last_updated > latest ? e.last_updated : latest), null);
  const filtered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_EVENT_FILTERS);

  async function setStatus(event: EventItem, status: EventStatus | null) {
    const apply = (value: EventStatus | null | undefined) =>
      statusQ.set((map = {}) => {
        const next = { ...map };
        if (value) next[event.id] = value;
        else delete next[event.id];
        return next;
      });
    const previous = statuses[event.id];
    apply(status); // optimistic
    try {
      await backend.setEventStatus(company, event.id, status);
      notify(status ? te.statusToast[status] : te.statusToast.cleared);
    } catch {
      apply(previous);
      notify(t.common.actionFailed, { tone: 'error' });
    }
  }

  return (
    <div className="db-tab-panel">
      <TabHeader
        title={te.title}
        description={te.description}
        meta={
          <>
            {sources.includes('sample') && <DataBadge kind="sample" />}
            <span className="db-meta-line">
              {t.common.source}: {sources.map((s) => te.sources[s]).join(', ') || '—'}
              {lastUpdated && ` · ${t.common.updated(`${fmt.longDay(lastUpdated)}, ${fmt.time(lastUpdated)}`)}`}
            </span>
          </>
        }
      >
        <SelectFilter
          label={te.dateLabel}
          value={filters.date}
          onChange={(e) => update({ date: e.target.value as EventFilters['date'] })}
          options={(['week', 'month', 'quarter', 'past'] as const).map((v) => ({ value: v, label: te.datePresets[v] }))}
        />
        <SelectFilter label={te.cityLabel} value={filters.city} onChange={(e) => update({ city: e.target.value })} options={[{ value: '', label: te.allCities }, ...cities.map((c) => ({ value: c, label: c }))]} />
        <SelectFilter label={te.priceLabel} value={filters.price} onChange={(e) => update({ price: e.target.value as EventFilters['price'] })} options={(['all', 'free', 'paid'] as const).map((v) => ({ value: v, label: te.prices[v] }))} />
        <SelectFilter
          label={te.relevanceLabel}
          value={filters.relevance}
          onChange={(e) => update({ relevance: e.target.value as EventFilters['relevance'] })}
          options={(['all', 'mine'] as const).map((v) => ({ value: v, label: te.relevance[v] }))}
        />
        <ChipFilter<EventFormat>
          label={te.formatLabel}
          options={EVENT_FORMATS.map((f) => ({ value: f, label: te.formats[f] }))}
          value={filters.formats}
          onChange={(formats) => update({ formats })}
          allLabel={te.allFormats}
        />
      </TabHeader>

      {sources.includes('sample') && <SourceLine>{te.sourceNote}</SourceLine>}

      {eventsQ.status === 'loading' ? (
        <SkeletonList count={3} />
      ) : eventsQ.status === 'error' ? (
        <LoadFailed onRetry={eventsQ.reload} />
      ) : events.length === 0 ? (
        <EmptyState icon={<Citrus />} title={te.noneTitle} body={te.noneBody} />
      ) : (
        <>
          {plans.length > 0 && (
            <section className="db-card db-plans" aria-labelledby={upcomingId}>
              <h2 id={upcomingId} className="db-section__title">
                {te.upcomingTitle} <span className="db-count-pill">{plans.length}</span>
              </h2>
              <ul className="db-plans__list">
                {plans.map((event) => (
                  <li key={event.id}>
                    <span className="db-plans__date">{fmt.day(event.starts_at)}</span>
                    <span className="db-plans__title">{event.title}</span>
                    <span className="db-plans__status" data-status={statuses[event.id]}>
                      {te.statuses[statuses[event.id]]}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="db-results-bar">
            <ResultCount>{te.count(shown.length)}</ResultCount>
            {filtered && (
              <Button variant="ghost" size="sm" onClick={() => setFilters(DEFAULT_EVENT_FILTERS)}>
                {t.common.clearFilters}
              </Button>
            )}
          </div>
          {filters.date === 'past' && shown.length > 0 && <p className="db-note">{te.pastHint}</p>}

          {shown.length === 0 ? (
            <EmptyState compact icon={<Ticket />} title={te.emptyTitle} body={te.emptyBody}>
              <Button variant="secondary" size="sm" onClick={() => setFilters(DEFAULT_EVENT_FILTERS)}>
                {t.common.clearFilters}
              </Button>
            </EmptyState>
          ) : (
            <div className="db-events">
              {shown.map((event) => (
                <EventCard key={event.id} event={event} status={statuses[event.id]} onStatus={(s) => setStatus(event, s)} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
