import { Fragment, useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Lightbulb } from 'lucide-react';
import { CONTENT_TYPES, type Competitor, type CompetitorInsight, type ContentType } from '../../backend/types';
import { buttonClass } from '../../shared';
import { useDashboard } from '../../state/DashboardContext';

type Column = { key: string; name: string; insight: CompetitorInsight | undefined; isYou: boolean };

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

/** One overall, free suggestion from how the company compares with the average competitor. */
export function comparisonTip(own: CompetitorInsight | undefined, others: CompetitorInsight[], t: ReturnType<typeof useDashboard>['t'], fmtNumber: (n: number, d?: number) => string): string | null {
  if (!others.length) return null;
  const tip = t.competitors.comparisonTip;
  if (!own) return tip.noOwn;
  const avgFrequency = mean(others.map((i) => i.posting_frequency));
  const avgReels = Math.round(mean(others.map((i) => i.content_mix.reel)));
  const avgEngagement = mean(others.map((i) => i.engagement_rate));
  if (own.posting_frequency < avgFrequency * 0.8) return tip.frequency(fmtNumber(avgFrequency, 1), fmtNumber(own.posting_frequency, 1));
  if (own.content_mix.reel + 10 < avgReels) return tip.reels(avgReels, own.content_mix.reel);
  if (own.engagement_rate < avgEngagement * 0.85) return tip.engagement(fmtNumber(avgEngagement, 1), fmtNumber(own.engagement_rate, 1));
  return tip.ahead;
}

export function Comparison({ competitors, insights, weekLabel }: { competitors: Competitor[]; insights: CompetitorInsight[]; weekLabel: string }) {
  const { t, fmt, company, paths } = useDashboard();
  const tc = t.competitors;
  const headingId = useId();
  const byCompetitor = new Map(insights.map((i) => [i.competitor_id ?? 'self', i]));
  const own = byCompetitor.get('self');
  const columns: Column[] = [
    { key: 'self', name: tc.you, insight: own, isYou: true },
    ...competitors.map((c) => ({ key: c.id, name: c.name, insight: byCompetitor.get(c.id), isYou: false })),
  ];
  const others = competitors.map((c) => byCompetitor.get(c.id)).filter((i): i is CompetitorInsight => Boolean(i));
  const tip = comparisonTip(own, others, t, fmt.number);

  /** A numeric row: value, a small bar relative to the row's highest, and a "Highest" marker. */
  function numberRow(label: string, get: (i: CompetitorInsight) => number, format: (n: number) => string) {
    const values = columns.map((c) => (c.insight ? get(c.insight) : null));
    const max = Math.max(...values.map((v) => v ?? 0));
    return (
      <tr>
        <th scope="row">{label}</th>
        {columns.map((column, index) => {
          const value = values[index];
          const top = value !== null && value === max && max > 0;
          return (
            <td key={column.key} data-you={column.isYou || undefined} data-top={top || undefined}>
              {value === null ? (
                <span className="db-muted">—</span>
              ) : (
                <span className="db-cell-number">
                  <span>
                    {format(value)}
                    {top && <span className="ob-sr"> ({tc.highest})</span>}
                  </span>
                  <span className="db-cell-bar" aria-hidden="true">
                    <span style={{ transform: `scaleX(${max ? value / max : 0})` }} />
                  </span>
                </span>
              )}
            </td>
          );
        })}
      </tr>
    );
  }

  function textRow(label: string, render: (i: CompetitorInsight) => ReactNode) {
    return (
      <tr>
        <th scope="row">{label}</th>
        {columns.map((column) => (
          <td key={column.key} data-you={column.isYou || undefined}>
            {column.insight ? render(column.insight) : <span className="db-muted">—</span>}
          </td>
        ))}
      </tr>
    );
  }

  const percent = (n: number) => `${n}%`;

  return (
    <section className="db-section" aria-labelledby={headingId}>
      <div className="db-section__head">
        <h2 id={headingId} className="db-section__title">
          {tc.comparisonTitle}
        </h2>
        <p className="db-section__sub">{tc.comparisonCaption(weekLabel)}</p>
      </div>
      {!company.instagram_handle && (
        <div className="ob-alert ob-alert--info db-inline-alert">
          <span>{tc.youNoInstagram}</span>
          <Link className={buttonClass('secondary', 'sm')} to={paths.step(2)}>
            {tc.addInstagram}
          </Link>
        </div>
      )}
      {/* Scrolls sideways on small screens; the metric column stays put. */}
      <div className="db-table-wrap" role="region" aria-labelledby={headingId} tabIndex={0}>
        <table className="db-compare">
          <caption className="ob-sr">{tc.comparisonCaption(weekLabel)}</caption>
          <thead>
            <tr>
              <td />
              {columns.map((column) => (
                <th key={column.key} scope="col" data-you={column.isYou || undefined}>
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {numberRow(tc.metrics.frequency, (i) => i.posting_frequency, (n) => fmt.number(n, 1))}
            {numberRow(tc.metrics.engagement, (i) => i.engagement_rate, (n) => `${fmt.number(n, 1)}%`)}
            {CONTENT_TYPES.map((type: ContentType) => (
              <Fragment key={type}>{numberRow(tc.contentTypes[type], (i) => i.content_mix[type], percent)}</Fragment>
            ))}
            {textRow(tc.metrics.bestTime, (i) => tc.bestTime(tc.weekdaysShort[i.posting_times.best_days[0] ?? 'mon'], i.posting_times.best_hour))}
            {textRow(tc.metrics.topTopic, (i) => i.topics.topics[0] ?? '—')}
            {textRow(tc.metrics.tone, (i) => i.tone.map((tone) => tc.tones[tone]).join(', '))}
          </tbody>
        </table>
      </div>
      {tip && (
        <p className="db-try db-try--wide">
          <Lightbulb aria-hidden="true" />
          <span>
            <strong>{tc.tryThis}: </strong>
            {tip}
          </span>
        </p>
      )}
    </section>
  );
}

