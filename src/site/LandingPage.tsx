import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Binoculars, Citrus, Handshake, Newspaper, Sparkles, type LucideIcon } from 'lucide-react';
import type { OnboardingBackend } from '../onboarding';
import { site as t } from './strings';
// The landing page shares the app's OLEA theme, so it can be used on its own.
import '../onboarding/styles/tokens.css';
import '../onboarding/styles/onboarding.css';
import '../onboarding/styles/olea.css';
import './site.css';

const ICONS: Record<string, LucideIcon> = { spy: Binoculars, hooks: Newspaper, lemonade: Citrus, mentors: Handshake };

/** Smooth unless the visitor prefers reduced motion. */
function scrollToId(id: string) {
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}

function Brand() {
  return (
    <span className="ob-brand">
      <span className="ob-brand__mark" aria-hidden="true" />
      OLEA
    </span>
  );
}

function CtaLinks({ signedIn, size = 'lg' }: { signedIn: boolean; size?: 'lg' | 'md' }) {
  const sizeClass = size === 'lg' ? ' ob-btn--lg' : '';
  if (signedIn) {
    return (
      <Link to="/dashboard" className={`ob-btn ob-btn--primary${sizeClass}`}>
        <span className="ob-btn__content">
          {t.nav.open} <ArrowRight aria-hidden="true" />
        </span>
      </Link>
    );
  }
  return (
    <>
      <Link to="/login?mode=signup" className={`ob-btn ob-btn--primary${sizeClass}`}>
        <span className="ob-btn__content">
          {t.hero.start} <ArrowRight aria-hidden="true" />
        </span>
      </Link>
      <Link to="/login?mode=login" className={`ob-btn ob-btn--secondary${sizeClass}`}>
        <span className="ob-btn__content">{t.hero.logIn}</span>
      </Link>
    </>
  );
}

/** A still picture of the dashboard, built from markup so it stays sharp and light. */
function Preview() {
  const p = t.preview;
  return (
    <figure className="site-preview" aria-label={p.label}>
      <div className="site-preview__bar">
        <span className="ob-brand__mark" aria-hidden="true" />
        <ul className="site-preview__tabs" aria-hidden="true">
          {p.tabs.map((tab, i) => (
            <li key={tab} data-active={i === 0 || undefined}>
              {tab}
            </li>
          ))}
        </ul>
      </div>
      <div className="site-preview__grid">
        <div className="site-tile site-tile--insight">
          <p className="site-tile__kicker">
            <Sparkles aria-hidden="true" /> {p.insightKicker}
          </p>
          <p className="site-tile__text">{p.insight}</p>
          <p className="site-tile__label">{p.mixLabel}</p>
          <div className="site-mix" aria-hidden="true">
            {p.mix.map((m) => (
              <span key={m.label} style={{ flexGrow: m.value }} />
            ))}
          </div>
          <ul className="site-mix__legend">
            {p.mix.map((m) => (
              <li key={m.label}>
                {m.label} <b>{m.value}%</b>
              </li>
            ))}
          </ul>
        </div>
        <div className="site-tile">
          <p className="site-tile__chip">{p.storyTag}</p>
          <p className="site-tile__title">{p.story}</p>
        </div>
        <div className="site-tile site-tile--event">
          <span className="site-date" aria-hidden="true">
            <small>{p.eventDay}</small>
            {p.eventDate}
          </span>
          <span>
            <span className="site-tile__title">{p.event}</span>
            <span className="site-tile__meta">{p.eventMeta}</span>
          </span>
        </div>
      </div>
      <figcaption className="site-preview__caption">{p.label}</figcaption>
    </figure>
  );
}

export function LandingPage({ backend }: { backend: OnboardingBackend }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    document.title = t.title;
    let live = true;
    backend
      .getUser()
      .then((user) => live && setSignedIn(Boolean(user)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [backend]);

  return (
    <div className="ob-root site">
      <header className="site-nav-wrap">
        <nav className="site-nav" aria-label={t.nav.label}>
          <Link to="/" className="site-nav__brand" aria-label="OLEA home">
            <Brand />
          </Link>
          <div className="site-nav__links">
            <button type="button" onClick={() => scrollToId('features')}>
              {t.nav.features}
            </button>
            <button type="button" onClick={() => scrollToId('how')}>
              {t.nav.how}
            </button>
          </div>
          <div className="site-nav__end">
            {signedIn ? (
              <Link to="/dashboard" className="ob-btn ob-btn--primary ob-btn--sm">
                <span className="ob-btn__content">{t.nav.open}</span>
              </Link>
            ) : (
              <>
                <Link to="/login?mode=login" className="ob-btn ob-btn--ghost ob-btn--sm site-nav__login">
                  <span className="ob-btn__content">{t.nav.logIn}</span>
                </Link>
                <Link to="/login?mode=signup" className="ob-btn ob-btn--primary ob-btn--sm">
                  <span className="ob-btn__content">{t.nav.start}</span>
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <section className="site-hero">
          <div className="site-horizon" aria-hidden="true" />
          <div className="site-hero__text">
            <p className="site-eyebrow">
              <span className="site-eyebrow__dot" aria-hidden="true" />
              {t.hero.eyebrow}
            </p>
            <h1 className="site-hero__title">
              {t.hero.titleA}
              <span>{t.hero.titleB}</span>
            </h1>
            <p className="site-hero__body">{t.hero.body}</p>
            <div className="site-actions">
              <CtaLinks signedIn={signedIn} />
            </div>
            {!signedIn && <p className="site-hero__note">{t.hero.note}</p>}
          </div>
          <Preview />
        </section>

        <section id="features" className="site-section" aria-labelledby="features-title">
          <div className="site-section__head">
            <h2 id="features-title" className="site-h2">
              {t.features.title}
            </h2>
            <p className="site-lead">{t.features.body}</p>
          </div>
          <ul className="site-features">
            {t.features.items.map((item) => {
              const Icon = ICONS[item.key];
              return (
                <li key={item.key} className="site-feature">
                  <span className="site-feature__icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <h3 className="site-feature__name">{item.name}</h3>
                  <p className="site-feature__body">{item.body}</p>
                  <p className="site-feature__detail">{item.detail}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="how" className="site-section" aria-labelledby="how-title">
          <div className="site-section__head">
            <h2 id="how-title" className="site-h2">
              {t.how.title}
            </h2>
          </div>
          <ol className="site-steps">
            {t.how.steps.map((step, i) => (
              <li key={step.name} className="site-step">
                <span className="site-step__node" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="site-step__name">{step.name}</h3>
                <p className="site-step__body">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="site-cta" aria-labelledby="cta-title">
          <p className="site-cta__word" aria-hidden="true">
            OLEA
          </p>
          <h2 id="cta-title" className="site-h2">
            {t.cta.title}
          </h2>
          <p className="site-lead">{t.cta.body}</p>
          <div className="site-actions site-actions--center">
            <CtaLinks signedIn={signedIn} />
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <Brand />
        <p>{t.footer}</p>
      </footer>
    </div>
  );
}
