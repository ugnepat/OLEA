import { useEffect, useId, useRef, useState, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ArrowUpRight, Check, ChevronDown, CircleAlert, Copy, FlaskConical, RefreshCw } from 'lucide-react';
import { Button, cx, initials } from '../shared';
import { hashString } from '../lib/seed';
import { useDashboard } from '../state/DashboardContext';

/* ── Page header ──────────────────────────────────────────────────────────── */

export function TabHeader({ title, description, meta, children }: { title: string; description: string; meta?: ReactNode; children?: ReactNode }) {
  return (
    <header className="db-tabhead">
      <div className="db-tabhead__top">
        <div className="db-tabhead__text">
          <h1 className="ob-title">{title}</h1>
          <p className="ob-subtitle">{description}</p>
        </div>
        {meta && <div className="db-tabhead__meta">{meta}</div>}
      </div>
      {children && (
        <FiltersRow>{children}</FiltersRow>
      )}
    </header>
  );
}

function FiltersRow({ children }: { children: ReactNode }) {
  const { t } = useDashboard();
  return (
    <div className="db-filters" role="group" aria-label={t.common.filters}>
      {children}
    </div>
  );
}

/** "Sample data" / "Example data" / "Manual" marker. */
export function DataBadge({ kind }: { kind: 'sample' | 'example' | 'manual' }) {
  const { t } = useDashboard();
  const label = kind === 'sample' ? t.common.sampleData : kind === 'example' ? t.common.exampleData : t.common.manual;
  return (
    <span className="db-badge db-badge--data" data-kind={kind}>
      <FlaskConical aria-hidden="true" />
      {label}
    </span>
  );
}

export function SourceLine({ children }: { children: ReactNode }) {
  return <p className="db-source">{children}</p>;
}

/* ── Filters ──────────────────────────────────────────────────────────────── */

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
}

export function SelectFilter({ label, options, className, ...rest }: SelectProps) {
  const id = useId();
  return (
    <div className={cx('db-filter', className)}>
      <label htmlFor={id} className="db-filter__label">
        {label}
      </label>
      <span className="db-select">
        <select id={id} {...rest}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" />
      </span>
    </div>
  );
}

interface ChipOption<T extends string> {
  value: T;
  label: string;
}

/** Multi-select toggle chips. An empty selection means "all". */
export function ChipFilter<T extends string>({ label, options, value, onChange, allLabel }: { label: string; options: ReadonlyArray<ChipOption<T>>; value: T[]; onChange: (next: T[]) => void; allLabel?: string }) {
  const id = useId();
  return (
    <div className="db-filter db-filter--chips">
      <span id={id} className="db-filter__label">
        {label}
      </span>
      <div className="db-chips" role="group" aria-labelledby={id}>
        {allLabel && (
          <Chip selected={value.length === 0} onClick={() => onChange([])}>
            {allLabel}
          </Chip>
        )}
        {options.map((option) => {
          const selected = value.includes(option.value);
          return (
            <Chip key={option.value} selected={selected} onClick={() => onChange(selected ? value.filter((v) => v !== option.value) : [...value, option.value])}>
              {option.label}
            </Chip>
          );
        })}
      </div>
    </div>
  );
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="db-chip" aria-pressed={selected} onClick={onClick}>
      <span className="db-chip__check" aria-hidden="true">
        <Check />
      </span>
      {children}
    </button>
  );
}

/**
 * Equal-width segmented control. The selected look is a clipped copy of the labels
 * (same technique as the Sign up / Log in toggle), so pill and text colour move together.
 * With `clearable`, pressing the selected option clears it.
 */
export function Segmented<T extends string>({ label, options, value, onChange, clearable = false, size = 'md' }: { label: string; options: ReadonlyArray<ChipOption<T>>; value: T | null; onChange: (next: T | null) => void; clearable?: boolean; size?: 'sm' | 'md' }) {
  const n = options.length;
  const index = options.findIndex((option) => option.value === value);
  const clip = index < 0 ? undefined : `inset(0 ${((n - 1 - index) / n) * 100}% 0 ${(index / n) * 100}% round 7px)`;
  return (
    <div className="db-seg" role="group" aria-label={label} data-size={size} data-empty={index < 0 || undefined} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="db-seg__btn"
          aria-pressed={option.value === value}
          onClick={() => onChange(clearable && option.value === value ? null : option.value)}
        >
          {option.label}
        </button>
      ))}
      <div className="db-seg__indicator" aria-hidden="true">
        <div className="db-seg__active" style={{ clipPath: clip, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {options.map((option) => (
            <span key={option.value}>{option.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── States ───────────────────────────────────────────────────────────────── */

export function EmptyState({ icon, title, body, children, compact = false }: { icon: ReactNode; title: string; body?: string; children?: ReactNode; compact?: boolean }) {
  return (
    <div className="db-empty" data-compact={compact || undefined}>
      <span className="db-empty__icon" aria-hidden="true">
        {icon}
      </span>
      <h2 className="db-empty__title">{title}</h2>
      {body && <p className="db-empty__body">{body}</p>}
      {children && <div className="db-empty__actions">{children}</div>}
    </div>
  );
}

/** Appears only if loading takes longer than 300ms (pure CSS delay), so fast loads don't flash. */
export function SkeletonList({ count = 3, variant = 'card' }: { count?: number; variant?: 'card' | 'row' }) {
  const { ot } = useDashboard();
  return (
    <div className="db-skeletons" data-variant={variant} role="status">
      <span className="ob-sr">{ot.common.loading}</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="db-skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useDashboard();
  return (
    <div className="ob-alert db-load-failed" role="alert">
      <CircleAlert aria-hidden="true" />
      <div className="ob-alert__body">
        <span>{t.common.loadFailed}</span>
        <button type="button" className="ob-alert__action" onClick={onRetry}>
          <RefreshCw aria-hidden="true" className="db-inline-icon" /> {t.common.tryAgain}
        </button>
      </div>
    </div>
  );
}

/** Announces a changing count (e.g. after filtering) to screen readers. */
export function ResultCount({ children }: { children: ReactNode }) {
  return (
    <p className="db-count" aria-live="polite">
      {children}
    </p>
  );
}

/* ── Small pieces ─────────────────────────────────────────────────────────── */

export function ExternalLink({ href, children, label, className }: { href: string; children: ReactNode; label?: string; className?: string }) {
  const { t } = useDashboard();
  return (
    <a className={cx('ob-link db-external', className)} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
      {children}
      <ArrowUpRight aria-hidden="true" />
      {!label && <span className="ob-sr"> {t.common.newTab}</span>}
    </a>
  );
}

/** Copies text; the icon morphs to a check for a moment and the change is announced. */
export function CopyButton({ text, label, size = 'sm' }: { text: string; label?: string; size?: 'sm' | 'md' }) {
  const { t, notify } = useDashboard();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      notify(t.common.copyFailed, { tone: 'error' });
    }
  }

  return (
    <Button variant="ghost" size={size} className="db-copy" data-copied={copied || undefined} onClick={copy} aria-label={label}>
      <span className="db-copy__icons" aria-hidden="true">
        <Copy />
        <Check />
      </span>
      <span aria-live="polite">{copied ? t.common.copied : t.common.copy}</span>
    </Button>
  );
}

const AVATAR_TONES = 6;

export function Avatar({ name, src, size = 'md', label }: { name: string; src?: string | null; size?: 'sm' | 'md' | 'lg'; label?: string }) {
  return (
    <span
      className="db-avatar"
      data-size={size}
      data-tone={hashString(name) % AVATAR_TONES}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {src ? <img src={src} alt="" /> : initials(name) || '?'}
    </span>
  );
}

export function MatchPill({ score, label }: { score: number; label: string }) {
  return (
    <span className="db-match">
      <span className="db-match__bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${score / 100})` }} />
      </span>
      <span>{label}</span>
    </span>
  );
}
