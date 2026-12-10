import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, CircleAlert, KeyRound, MailCheck } from 'lucide-react';
import { errorCode, type BackendErrorCode } from '../backend/types';
import { Button, ButtonContent, buttonClass } from '../components/Button';
import { FullPageLoader } from '../components/Chrome';
import { PasswordInput, PasswordRules, TextInput } from '../components/Field';
import { LIMITS } from '../config';
import { useAbsoluteUrl, useDocumentTitle } from '../lib/hooks';
import { validateEmail, validateNewPassword } from '../lib/validation';
import { useOnboarding } from '../state/OnboardingContext';
import { AuthLayout, authErrorMessage, emailErrorMessage } from './AuthLayout';

export function ForgotPasswordScreen() {
  const { t, backend, paths } = useOnboarding();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<BackendErrorCode | null>(null);
  const [sent, setSent] = useState<{ email: string; demoLink?: string } | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const resetUrl = useAbsoluteUrl(paths.reset);

  useDocumentTitle(t.pageTitles.forgot);

  const problem = validateEmail(email);
  const emailError = touched || submitted ? emailErrorMessage(t, problem) : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setFormError(null);
    if (problem) return emailRef.current?.focus();
    setSending(true);
    try {
      const result = await backend.requestPasswordReset(email.trim(), resetUrl);
      setSent({ email: email.trim(), demoLink: result.demoLink });
    } catch (error) {
      setFormError(errorCode(error));
    } finally {
      setSending(false);
    }
  }

  const backLink = (
    <Link className="ob-back-link" to={`${paths.login}?mode=login`}>
      <ArrowLeft aria-hidden="true" />
      {t.forgot.backToLogIn}
    </Link>
  );

  if (sent) {
    return (
      <AuthLayout>
        {backLink}
        <div className="ob-auth__state" role="status">
          <span className="ob-auth__state-icon" aria-hidden="true">
            <MailCheck />
          </span>
          <h1 className="ob-title">{t.forgot.sentTitle}</h1>
          {/* Same message whether or not the account exists, so emails can't be probed. */}
          <p className="ob-subtitle">{t.forgot.sentBody(sent.email)}</p>
          {sent.demoLink && (
            <div className="ob-alert ob-alert--info">
              <div className="ob-alert__body">
                <span>{t.forgot.demoNote}</span>
                <a className="ob-link" href={sent.demoLink}>
                  {t.forgot.demoLink}
                </a>
              </div>
            </div>
          )}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {backLink}
      <div className="ob-auth__heading ob-auth__heading--flush">
        <h1 className="ob-title">{t.forgot.title}</h1>
        <p className="ob-subtitle">{t.forgot.subtitle}</p>
      </div>
      <form className="ob-auth__form" onSubmit={handleSubmit} noValidate>
        <TextInput
          id="ob-forgot-email"
          inputRef={emailRef}
          label={t.auth.emailLabel}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.auth.emailPlaceholder}
          value={email}
          error={emailError}
          aria-required="true"
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setTouched(true)}
        />
        {formError && (
          <div className="ob-alert" role="alert">
            <CircleAlert aria-hidden="true" />
            <span>{authErrorMessage(t, formError)}</span>
          </div>
        )}
        <Button type="submit" size="lg" block loading={sending}>
          {t.forgot.submit}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function ResetPasswordScreen() {
  const { t, backend, paths } = useOnboarding();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'checking' | 'ready' | 'invalid'>('checking');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<BackendErrorCode | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useDocumentTitle(t.pageTitles.reset);

  useEffect(() => {
    let active = true;
    backend.recoverSession().then(
      (user) => active && setStatus(user ? 'ready' : 'invalid'),
      () => active && setStatus('invalid'),
    );
    return () => {
      active = false;
    };
  }, [backend]);

  const problem = validateNewPassword(password);
  const passwordError =
    touched || submitted
      ? problem === 'required'
        ? t.errors.passwordRequired
        : problem === 'weak'
          ? t.errors.passwordWeak(LIMITS.passwordMin)
          : null
      : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setFormError(null);
    if (problem) return passwordRef.current?.focus();
    setSaving(true);
    try {
      await backend.updatePassword(password);
      navigate(paths.root, { replace: true });
    } catch (error) {
      setFormError(errorCode(error));
      setSaving(false);
    }
  }

  if (status === 'checking') return <FullPageLoader />;

  if (status === 'invalid') {
    return (
      <AuthLayout>
        <div className="ob-auth__state" role="alert">
          <span className="ob-auth__state-icon" aria-hidden="true">
            <KeyRound />
          </span>
          <h1 className="ob-title">{t.reset.invalidTitle}</h1>
          <p className="ob-subtitle">{t.reset.invalidBody}</p>
          <Link className={buttonClass('primary')} to={paths.forgot}>
            <ButtonContent>{t.reset.requestNew}</ButtonContent>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="ob-auth__heading ob-auth__heading--flush">
        <h1 className="ob-title">{t.reset.title}</h1>
        <p className="ob-subtitle">{t.reset.subtitle}</p>
      </div>
      <form className="ob-auth__form" onSubmit={handleSubmit} noValidate>
        <PasswordInput
          id="ob-new-password"
          inputRef={passwordRef}
          label={t.reset.passwordLabel}
          autoComplete="new-password"
          value={password}
          error={passwordError}
          aria-required="true"
          describedBy="ob-new-password-rules"
          below={<PasswordRules id="ob-new-password-rules" value={password} showUnmet={touched || submitted} />}
          onChange={(event) => setPassword(event.target.value)}
          onBlur={() => setTouched(true)}
        />
        {formError && (
          <div className="ob-alert" role="alert">
            <CircleAlert aria-hidden="true" />
            <span>{authErrorMessage(t, formError)}</span>
          </div>
        )}
        <Button type="submit" size="lg" block loading={saving}>
          {t.reset.submit}
        </Button>
      </form>
    </AuthLayout>
  );
}
