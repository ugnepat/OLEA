import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/hooks';

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cx('ob-spinner', className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  /** Shows a spinner in place of the label (same width) and ignores further clicks. */
  loading?: boolean;
  icon?: ReactNode;
  iconEnd?: ReactNode;
}

export function buttonClass(variant: ButtonProps['variant'] = 'primary', size: ButtonProps['size'] = 'md', block = false) {
  return cx('ob-btn', `ob-btn--${variant}`, size !== 'md' && `ob-btn--${size}`, block && 'ob-btn--block');
}

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  loading = false,
  icon,
  iconEnd,
  className,
  children,
  onClick,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={cx(buttonClass(variant, size, block), className)}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      onClick={(event) => {
        // Not `disabled`: a disabled button drops keyboard focus mid-save.
        if (loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      <span className="ob-btn__content">
        {icon}
        {children}
        {iconEnd}
      </span>
      <span className="ob-btn__spinner" aria-hidden="true">
        <Spinner />
      </span>
    </button>
  );
}

/** Same look as Button, for content that should be a link. */
export function ButtonContent({ children, icon, iconEnd }: { children: ReactNode; icon?: ReactNode; iconEnd?: ReactNode }) {
  return (
    <span className="ob-btn__content">
      {icon}
      {children}
      {iconEnd}
    </span>
  );
}
