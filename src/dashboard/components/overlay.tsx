import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, X } from 'lucide-react';
import { useDashboard, type Toast } from '../state/DashboardContext';

/**
 * A native <dialog>: focus is trapped and restored, Esc closes it, and it sits in
 * the top layer. Stays mounted while closed so the exit animation can play.
 * Centred on larger screens, a bottom sheet on phones.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useDashboard();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="db-dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onClick={(event) => {
        // A click on the dialog element itself is a click on the backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="db-dialog__panel">
        <div className="db-dialog__head">
          <div>
            <h2 id={titleId} className="db-dialog__title">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="db-dialog__desc">
                {description}
              </p>
            )}
          </div>
          <button type="button" className="db-icon-btn" aria-label={t.common.close} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="db-dialog__body">{children}</div>
        {footer && <div className="db-dialog__foot">{footer}</div>}
      </div>
    </dialog>
  );
}

const TOAST_MS = 5000;

function ToastItem({ toast }: { toast: Toast }) {
  const { t, dismissToast } = useDashboard();
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const remaining = useRef(TOAST_MS);

  useEffect(() => {
    if (paused || leaving) return;
    const started = Date.now();
    const timer = setTimeout(() => setLeaving(true), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [paused, leaving]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => dismissToast(toast.id), 200);
    return () => clearTimeout(timer);
  }, [leaving, dismissToast, toast.id]);

  return (
    <li
      className="db-toast"
      data-tone={toast.tone}
      data-leaving={leaving || undefined}
      role={toast.tone === 'error' ? 'alert' : 'status'}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {toast.tone === 'error' && <CircleAlert aria-hidden="true" className="db-toast__icon" />}
      <span className="db-toast__message">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="db-toast__action"
          onClick={() => {
            toast.action?.onClick();
            setLeaving(true);
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button type="button" className="db-toast__close" aria-label={t.common.dismissNotification} onClick={() => setLeaving(true)}>
        <X aria-hidden="true" />
      </button>
    </li>
  );
}

/** Pauses while hovered or focused, like Sonner, so nobody loses an Undo mid-read. */
export function Toaster() {
  const { t, toasts } = useDashboard();
  return (
    <ol className="db-toaster" aria-label={t.common.notifications}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </ol>
  );
}
