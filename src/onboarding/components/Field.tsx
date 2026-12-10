import { useState, type InputHTMLAttributes, type ReactNode, type Ref, type TextareaHTMLAttributes } from 'react';
import { Check, CircleAlert, Eye, EyeOff } from 'lucide-react';
import { LIMITS } from '../config';
import { cx } from '../lib/hooks';
import { charCount, passwordChecks } from '../lib/validation';
import { useOnboarding } from '../state/OnboardingContext';

interface ControlProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

interface FieldProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  /** Right side of the label row, e.g. a "Forgot password?" link. */
  action?: ReactNode;
  /** Rendered between the control and the error. */
  below?: ReactNode;
  /** Extra element ids that describe the control. */
  describedBy?: string;
  /** Live character counter. Shown always, or only when close to the limit. */
  count?: { value: string; max: number; always?: boolean };
  children: (control: ControlProps) => ReactNode;
}

/** An always-present live region, so errors are announced when they appear. */
export function FieldError({ id, message, className }: { id: string; message?: string | null; className?: string }) {
  return (
    <div id={id} aria-live="polite" className={cx('ob-error-slot', className)}>
      {message ? (
        <p className="ob-error">
          <CircleAlert aria-hidden="true" />
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function Field({ id, label, hint, error, optional, action, below, describedBy, count, children }: FieldProps) {
  const { t } = useOnboarding();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = `${id}-error`;
  const countId = count ? `${id}-count` : undefined;

  let counter: ReactNode = null;
  if (count) {
    const length = charCount(count.value);
    const remaining = count.max - length;
    const nearAt = Math.max(10, Math.round(count.max * 0.2));
    const state = remaining < 0 ? 'over' : remaining <= Math.round(count.max * 0.1) ? 'near' : 'ok';
    const visible = count.always || remaining <= nearAt;
    counter = (
      <>
        <span className="ob-counter" data-state={state} data-visible={visible || undefined} aria-hidden="true">
          {t.common.counter(length, count.max)}
        </span>
        <span id={countId} className="ob-sr">
          {t.common.charactersLeft(remaining)}
        </span>
      </>
    );
  }

  const ariaDescribedBy = [hintId, describedBy, error ? errorId : undefined, countId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="ob-field" data-invalid={error ? '' : undefined}>
      <div className="ob-field__head">
        <label htmlFor={id} className="ob-label">
          {label}
          {optional && <span className="ob-tag">{t.common.optional}</span>}
        </label>
        {action && <span className="ob-field__action">{action}</span>}
        {counter}
      </div>
      {hint && (
        <p id={hintId} className="ob-hint">
          {hint}
        </p>
      )}
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': ariaDescribedBy })}
      {below}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

type FieldOwnProps = Omit<FieldProps, 'children'>;

type TextInputProps = FieldOwnProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'children'> & { inputRef?: Ref<HTMLInputElement> };

export function TextInput({ id, label, hint, error, optional, action, below, describedBy, count, inputRef, className, ...rest }: TextInputProps) {
  return (
    <Field {...{ id, label, hint, error, optional, action, below, describedBy, count }}>
      {(control) => <input ref={inputRef} className={cx('ob-input', className)} {...rest} {...control} />}
    </Field>
  );
}

type TextAreaProps = FieldOwnProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'children'> & { inputRef?: Ref<HTMLTextAreaElement> };

export function TextArea({ id, label, hint, error, optional, action, below, describedBy, count, inputRef, className, ...rest }: TextAreaProps) {
  return (
    <Field {...{ id, label, hint, error, optional, action, below, describedBy, count }}>
      {(control) => <textarea ref={inputRef} className={cx('ob-input', className)} rows={4} {...rest} {...control} />}
    </Field>
  );
}

export function PasswordInput({ id, label, hint, error, optional, action, below, describedBy, inputRef, className, ...rest }: TextInputProps) {
  const { t } = useOnboarding();
  const [visible, setVisible] = useState(false);
  return (
    <Field {...{ id, label, hint, error, optional, action, below, describedBy }}>
      {(control) => (
        <div className="ob-input-wrap">
          <input
            ref={inputRef}
            className={cx('ob-input', className)}
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            {...rest}
            {...control}
            type={visible ? 'text' : 'password'}
          />
          <button
            type="button"
            className="ob-input-action"
            aria-label={t.auth.showPassword}
            aria-pressed={visible}
            aria-controls={id}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </div>
      )}
    </Field>
  );
}

/** Live checklist under a new-password field. */
export function PasswordRules({ id, value, showUnmet }: { id: string; value: string; showUnmet: boolean }) {
  const { t } = useOnboarding();
  const checks = passwordChecks(value);
  const items = [
    { key: 'length', label: t.auth.rules.length(LIMITS.passwordMin), met: checks.length },
    { key: 'letter', label: t.auth.rules.letter, met: checks.letter },
    { key: 'number', label: t.auth.rules.number, met: checks.number },
  ];
  return (
    <ul id={id} className="ob-rules" aria-label={t.auth.rulesLabel}>
      {items.map((item) => (
        <li key={item.key} data-met={item.met || undefined} data-error={(!item.met && showUnmet) || undefined}>
          <span className="ob-rules__mark" aria-hidden="true">
            <Check />
          </span>
          {item.label}
          <span className="ob-sr">, {item.met ? t.auth.ruleMet : t.auth.ruleUnmet}</span>
        </li>
      ))}
    </ul>
  );
}
