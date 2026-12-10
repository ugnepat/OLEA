import { useId } from 'react';
import { Clock, Lightbulb, Trash2 } from 'lucide-react';
import { CONTENT_TYPES, type Competitor, type CompetitorInsight, type ContentType } from '../../backend/types';
import { Avatar, ExternalLink } from '../../components/ui';
import { WEEKDAYS } from '../../lib/dates';
import { Button, instagramUrl } from '../../shared';
import { useDashboard } from '../../state/DashboardContext';

/** Instagram handle: linked when the company typed it in, plain text for our sample suggestions. */
export function Handle({ competitor }: { competitor: Competitor }) {
  const { t } = useDashboard();
  if (competitor.origin === 'manual') {
    return (
      <ExternalLink href={instagramUrl(competitor.instagram)} label={t.competitors.profileLink(competitor.instagram)} className="db-handle">
        @{competitor.instagram}
      </ExternalLink>
    );
  }
  return (
    <span className="db-handle" title={t.competitors.exampleHandle}>
      @{competitor.instagram}
    </span>
  );
}

export function InsightCard({
  competitor,
  insight,
  postType,
  nextUpdate,
  onRemove,
}: {
  competitor: Competitor;
  insight: CompetitorInsight | undefined;
  postType: ContentType | 'all';
  nextUpdate: string;
  onRemove: () => void;
}) {
  const { t, fmt } = useDashboard();
  const tc = t.competitors;
  const headingId = useId();
  const posts = insight?.top_posts.filter((p) => postType === 'all' || p.type === postType) ?? [];

  return (
    <article className="db-insight" aria-labelledby={headingId}>
      <header className="db-insight__head">
        <Avatar name={competitor.name} />
        <div className="db-insight__who">
          <h3 id={headingId} className="db-insight__name">
            {competitor.name}
          </h3>
          <Handle competitor={competitor} />
        </div>
        <Button variant="ghost" size="sm" className="db-icon-only" onClick={onRemove} aria-label={tc.removeLabel(competitor.name)}>
          <Trash2 aria-hidden="true" />
        </Button>
      </header>

      {!insight ? (
        <div className="db-pending">
          <Clock aria-hidden="true" />
          <div>
            <strong>{tc.pendingTitle}</strong>
            <p>{tc.pendingBody(nextUpdate)}</p>
          </div>
        </div>
      ) : (
        <>
          <ul className="db-insight__stats">
            <li>{tc.postsPerWeek(fmt.number(insight.posting_frequency, 1))}</li>
            <li>{tc.engagementShort(fmt.number(insight.engagement_rate, 1))}</li>
          </ul>

          <section className="db-insight__block">
            <h4 className="db-label">{tc.contentMix}</h4>
            <div className="db-mix" aria-hidden="true">
              {CONTENT_TYPES.filter((type) => insight.content_mix[type] > 0).map((type) => (
                <span key={type} data-type={type} style={{ flexGrow: insight.content_mix[type] }} />
              ))}
            </div>
            <ul className="db-legend">
              {CONTENT_TYPES.map((type) => (
                <li key={type} data-type={type}>
                  <span className="db-legend__swatch" aria-hidden="true" />
                  {tc.contentTypes[type]} <strong>{insight.content_mix[type]}%</strong>
                </li>
              ))}
            </ul>
          </section>

          <section className="db-insight__block">
            <h4 className="db-label">{tc.postingTimes}</h4>
            <ol className="db-days">
              {WEEKDAYS.map((day, i) => {
                const share = insight.posting_times.by_day[i] ?? 0;
                const peak = Math.max(...insight.posting_times.by_day);
                const best = insight.posting_times.best_days.includes(day);
                return (
                  <li key={day} data-best={best || undefined} aria-label={tc.dayShare(tc.weekdaysShort[day], Math.round(share * 100))}>
                    <span className="db-days__bar" aria-hidden="true">
                      <span style={{ transform: `scaleY(${peak ? Math.max(0.06, share / peak) : 0})` }} />
                    </span>
                    <span className="db-days__label" aria-hidden="true">
                      {tc.weekdaysShort[day].charAt(0)}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="db-note">
              {tc.usuallyAt(insight.posting_times.best_days.map((d) => tc.weekdaysPlural[d]).join(tc.and), insight.posting_times.best_hour)}
            </p>
          </section>

          <section className="db-insight__block">
            <h4 className="db-label">{tc.topPosts}</h4>
            {posts.length ? (
              <ol className="db-posts">
                {posts.map((post, i) => (
                  <li key={i}>
                    <span className="db-tag" data-type={post.type}>
                      {tc.contentType[post.type]}
                    </span>
                    <span className="db-posts__caption">{post.caption}</span>
                    <span className="db-posts__meta">
                      {fmt.day(post.posted_at)} · {tc.postStats(fmt.number(post.likes), fmt.number(post.comments), fmt.number(post.engagement_rate, 1))}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="db-note">{tc.noTopPosts(tc.contentTypes[postType as ContentType])}</p>
            )}
          </section>

          <section className="db-insight__block db-insight__split">
            <div>
              <h4 className="db-label">{tc.topics}</h4>
              <ul className="db-tags">
                {insight.topics.topics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="db-label">{tc.hashtags}</h4>
              <ul className="db-tags" data-variant="hash">
                {insight.topics.hashtags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="db-label">{tc.tone}</h4>
              <ul className="db-tags" data-variant="tone">
                {insight.tone.map((tone) => (
                  <li key={tone}>{tc.tones[tone]}</li>
                ))}
              </ul>
            </div>
          </section>

          {insight.suggestion && (
            <p className="db-try">
              <Lightbulb aria-hidden="true" />
              <span>
                <strong>{tc.tryThis}: </strong>
                {insight.suggestion}
              </span>
            </p>
          )}
        </>
      )}
    </article>
  );
}
