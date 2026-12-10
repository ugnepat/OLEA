import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Binoculars, Citrus, Handshake, LogOut, Newspaper, type LucideIcon } from 'lucide-react';
import { Button, DemoBadge, useOnboarding } from '../shared';
import { TAB_SLUGS, isTabSlug, useDashboard, type TabSlug } from '../state/DashboardContext';
import { Avatar } from './ui';
import { Toaster } from './overlay';

const TAB_ICONS: Record<TabSlug, LucideIcon> = {
  'competitor-spy': Binoculars,
  'hook-feed': Newspaper,
  lemonade: Citrus,
  mentors: Handshake,
};

export const lastTabKey = (userId: string) => `db-last-tab:${userId}`;

function TopBar() {
  const { t, ot, company, paths, industryLabel } = useDashboard();
  const { signOut } = useOnboarding();
  const [signingOut, setSigningOut] = useState(false);
  const labels = company.industries.map(industryLabel);
  const name = company.name?.trim() || ot.preview.namePlaceholder;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="db-topbar">
      <Link to={paths.profile} className="db-company" aria-label={`${name}. ${t.topbar.viewProfile}`}>
        <Avatar name={name} src={company.profile_picture_url ?? company.logo_url} />
        <span className="db-company__text">
          <span className="db-company__name">{name}</span>
          {labels.length > 0 && (
            <span className="db-company__industry" title={t.topbar.industriesFull(labels)}>
              {t.topbar.industries(labels[0], labels.length - 1)}
            </span>
          )}
        </span>
      </Link>
      <div className="db-topbar__end">
        <DemoBadge />
        <Button variant="ghost" size="sm" loading={signingOut} onClick={handleSignOut} icon={<LogOut aria-hidden="true" />}>
          <span className="db-topbar__logout">{ot.common.logOut}</span>
        </Button>
      </div>
    </div>
  );
}

/**
 * Route-based tabs (each tab has its own URL), so they're a <nav> of links with
 * aria-current rather than an ARIA tablist. The underline slides with transform only.
 */
function TabBar() {
  const { t, paths } = useDashboard();
  const { pathname } = useLocation();
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ x: number; width: number } | null>(null);
  const [animate, setAnimate] = useState(false);
  const [edges, setEdges] = useState({ start: false, end: false });
  const active = pathname.split('/').pop();

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const link = list.querySelector<HTMLElement>('[aria-current="page"]');
      setIndicator(link ? { x: link.offsetLeft, width: link.offsetWidth } : null);
      setEdges({ start: list.scrollLeft > 2, end: list.scrollLeft + list.clientWidth < list.scrollWidth - 2 });
    };
    measure();
    // Keep the active tab in view on small screens without scrolling the page.
    const link = list.querySelector<HTMLElement>('[aria-current="page"]');
    if (link && (link.offsetLeft < list.scrollLeft || link.offsetLeft + link.offsetWidth > list.scrollLeft + list.clientWidth)) {
      list.scrollTo({ left: link.offsetLeft - 16, behavior: animate ? 'smooth' : 'auto' });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // No slide on first paint; only when the user switches tabs.
  useLayoutEffect(() => {
    if (indicator && !animate) requestAnimationFrame(() => setAnimate(true));
  }, [indicator, animate]);

  return (
    <nav className="db-tabs" aria-label={t.nav.label} data-fade-start={edges.start || undefined} data-fade-end={edges.end || undefined}>
      <div className="db-tabs__list" ref={listRef}>
        {TAB_SLUGS.map((slug) => {
          const Icon = TAB_ICONS[slug];
          return (
            <NavLink key={slug} to={paths.tab(slug)} className="db-tab">
              <Icon aria-hidden="true" />
              {t.nav.tabs[slug]}
            </NavLink>
          );
        })}
        {indicator && isTabSlug(active) && (
          <span
            className="db-tabs__indicator"
            data-animate={animate || undefined}
            aria-hidden="true"
            style={{ transform: `translateX(${indicator.x}px) scaleX(${indicator.width / 100})` }}
          />
        )}
      </div>
    </nav>
  );
}

export function DashboardLayout() {
  const { userId } = useDashboard();
  const { pathname } = useLocation();
  const active = pathname.split('/').pop();

  // Remember the last tab, per user, so /dashboard reopens it.
  useEffect(() => {
    if (isTabSlug(active) && userId) localStorage.setItem(lastTabKey(userId), active);
  }, [active, userId]);

  return (
    <div className="ob-app db-app">
      <header className="db-header">
        <div className="db-header__inner">
          <TopBar />
        </div>
      </header>
      <div className="db-tabs-wrap">
        <div className="db-header__inner">
          <TabBar />
        </div>
      </div>
      <main className="db-main">
        <Outlet />
      </main>
      <Toaster />
    </div>
  );
}
