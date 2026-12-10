import { useId } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, MessageSquareQuote, Pencil, Star } from 'lucide-react';
import { Avatar, EmptyState, LoadFailed, SkeletonList } from '../components/ui';
import { ProfilePreview, buttonClass, useDocumentTitle } from '../shared';
import { useDashboard, useDashboardQuery } from '../state/DashboardContext';

function Stars({ rating }: { rating: number }) {
  const { t } = useDashboard();
  return (
    <span className="db-stars" role="img" aria-label={t.profile.rating(rating)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden="true" data-on={n <= rating || undefined} />
      ))}
    </span>
  );
}

export function ProfileScreen() {
  const { t, backend, company, fmt, paths } = useDashboard();
  const tp = t.profile;
  useDocumentTitle(t.pageTitles.profile);
  const feedbackId = useId();
  const feedbackQ = useDashboardQuery('feedback', () => backend.listFeedback(company));
  const feedback = feedbackQ.data ?? [];

  return (
    <div className="db-tab-panel db-profile">
      <Link to={paths.tab('competitor-spy')} className="db-back">
        <ArrowLeft aria-hidden="true" />
        {tp.back}
      </Link>
      <header className="db-tabhead">
        <div className="db-tabhead__text">
          <h1 className="ob-title">{tp.title}</h1>
          <p className="ob-subtitle">{tp.subtitle}</p>
        </div>
      </header>

      <div className="db-profile__grid">
        <div className="db-profile__card">
          <ProfilePreview
            name={company.name ?? ''}
            description={company.description ?? ''}
            problem={company.biggest_problem ?? ''}
            pictureUrl={company.profile_picture_url ?? company.logo_url}
            industries={company.industries}
            otherIndustry={company.other_industry}
            website={company.website_url}
            instagram={company.instagram_handle}
          />
          <div className="db-profile__actions">
            <Link className={buttonClass('secondary', 'sm')} to={paths.step(3)}>
              <span className="ob-btn__content">
                <Pencil aria-hidden="true" />
                {tp.edit}
              </span>
            </Link>
            <Link className={buttonClass('ghost', 'sm')} to={paths.step(2)}>
              {tp.editBusiness}
            </Link>
          </div>
        </div>

        <section className="db-section db-profile__feedback" aria-labelledby={feedbackId}>
          <div className="db-section__head">
            <h2 id={feedbackId} className="db-section__title">
              {tp.feedbackTitle}
            </h2>
          </div>
          {feedbackQ.status === 'loading' ? (
            <SkeletonList count={2} />
          ) : feedbackQ.status === 'error' ? (
            <LoadFailed onRetry={feedbackQ.reload} />
          ) : feedback.length === 0 ? (
            <EmptyState compact icon={<MessageSquareQuote />} title={tp.feedbackEmptyTitle} body={tp.feedbackEmptyBody}>
              <Link className={buttonClass('secondary', 'sm')} to={paths.tab('mentors')}>
                {tp.findMentor}
              </Link>
            </EmptyState>
          ) : (
            <ul className="db-feedback">
              {feedback.map((item) => (
                <li key={item.id} className="db-card db-feedback__item">
                  <div className="db-feedback__head">
                    <Avatar name={item.mentor.name} src={item.mentor.photo_url} size="sm" />
                    <div className="db-feedback__who">
                      <strong>{tp.from(item.mentor.name, item.mentor.job_title)}</strong>
                      <span>{tp.onTopic(item.session.topic, fmt.day(item.created_at))}</span>
                    </div>
                    <Stars rating={item.rating} />
                  </div>
                  <blockquote className="db-feedback__text">{item.text}</blockquote>
                  {item.mentor.example_data && <p className="db-fineprint">{t.mentors.exampleFeedback}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
