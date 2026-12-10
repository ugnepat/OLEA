import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { CircleAlert, MailCheck } from 'lucide-react';
import { errorCode, type BackendErrorCode } from '../backend/types';
import { Button } from '../components/Button';
import { FullPageLoader } from '../components/Chrome';
import { PasswordInput, PasswordRules, TextInput } from '../components/Field';
import { SegmentedToggle } from '../components/SegmentedToggle';
import { LIMITS } from '../config';
import { useAbsoluteUrl, useDocumentTitle } from '../lib/hooks';
import { validateEmail, validateNewPassword } from '../lib/validation';
import { resumePath } from '../state/paths';
import { useOnboarding } from '../state/OnboardingContext';
import { AuthLayout, authErrorMessage, emailErrorMessage } from './AuthLayout';

type Mode = 'signup' | 'login';

/** Remembered per browser: someone who has an account here sees "Log in" first next time. */
const HAS_ACCOUNT_KEY = 'ob-has-account';
const hasAccountHint = () => {
  try {
    return localStorage.getItem(HAS_ACCOUNT_KEY) === '1';
  } catch {
    return false;
  }
};
const rememberAccount = () => {
  try {
    localStorage.setItem(HAS_ACCOUNT_KEY, '1');
  } catch {
    /* ignore */
  }
};

export function AuthScreen() {
  const { t, backend, paths, authResolved, ready, user, company } = useOnboarding();
  const [params, setParams] = useSearchParams();
  const requested = params.get('mode');
  const mode: Mode = requested === 'login' || requested === 'signup' ? requested : hasAccountHint() ? 'login' : 'signup';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<BackendErrorCode | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRedirect = useAbsoluteUrl(paths.login);

  useDocumentTitle(mode === 'signup' ? t.pageTitles.signUp : t.pageTitles.logIn);

  if (!authResolved) return <FullPageLoader />;
  if (user) {
    // Signed in: go to the step they reached (or the dashboard) once their company row loads.
    if (ready) return <Navigate to={resumePath(paths, company)} replace />;
    if (!submitting) return <FullPageLoader />;
  }

  const emailProblem = validateEmail(email);
  const passwordProblem = mode === 'signup' ? validateNewPassword(password) : password ? null : 'required';
  const emailError = touched.email || submitted ? emailErrorMessage(t, emailProblem) : null;
  const passwordError =
    formError === 'weak_password'
      ? t.errors.passwordWeak(LIMITS.passwordMin)
      : touched.password || submitted
        ? passwordProblem === 'required'
          ? t.errors.passwordRequired
          : passwordProblem === 'weak'
            ? t.errors.passwordWeak(LIMITS.passwordMin)
            : null
        : null;
  const bannerError = formError && formError !== 'weak_password' ? formError : null;

  function switchMode(next: Mode) {
    if (next === mode) return;
    setParams((prev) => {
      const copy = new URLSearchParams(prev);
      copy.set('mode', next);
      return copy;
    }, { replace: true });
    setFormError(null);
    setSubmitted(false);
    setTouched((prev) => ({ ...prev, password: false }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setFormError(null);
    if (emailProblem) return emailRef.current?.focus();
    if (passwordProblem) return passwordRef.current?.focus();

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const result = await backend.signUp(email.trim(), password, { emailRedirectTo: confirmRedirect });
        rememberAccount();
        if (result.needsConfirmation) {
          setAwaitingConfirmation(email.trim());
          setSubmitting(false);
        }
        // Otherwise the provider's auth change signs us in and the redirect above takes over.
      } else {
        await backend.signIn(email.trim(), password);
        rememberAccount();
      }
    } catch (error) {
      const code = errorCode(error);
      setFormError(code);
      setSubmitting(false);
      if (code === 'invalid_credentials' || code === 'weak_password') passwordRef.current?.focus();
    }
  }

  if (awaitingConfirmation) {
    return (
      <AuthLayout>
        <div className="ob-auth__state" role="status">
          <span className="ob-auth__state-icon" aria-hidden="true">
            <MailCheck />
          </span>
          <h1 className="ob-title">{t.auth.checkInboxTitle}</h1>
          <p className="ob-subtitle">{t.auth.checkInboxBody(awaitingConfirmation)}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setAwaitingConfirmation(null);
              setPassword('');
              setSubmitted(false);
            }}
          >
            {t.auth.useDifferentEmail}
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <SegmentedToggle
        label={t.auth.modeLabel}
        value={mode}
        onChange={switchMode}
        options={[
          { value: 'signup', label: t.auth.signUpTab },
          { value: 'login', label: t.auth.logInTab },
        ]}
      />

      <div className="ob-auth__heading" key={mode}>
        <h1 className="ob-title">{mode === 'signup' ? t.auth.signUpTitle : t.auth.logInTitle}</h1>
        <p className="ob-subtitle">{mode === 'signup' ? t.auth.signUpSubtitle : t.auth.logInSubtitle}</p>
      </div>

      <form className="ob-auth__form" onSubmit={handleSubmit} noValidate>
        <TextInput
          id="ob-email"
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
          onChange={(event) => {
            setEmail(event.target.value);
            setFormError(null);
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
        />

        <PasswordInput
          id="ob-password"
          inputRef={passwordRef}
          label={t.auth.passwordLabel}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          value={password}
          error={passwordError}
          aria-required="true"
          describedBy={mode === 'signup' ? 'ob-password-rules' : undefined}
          action={
            mode === 'login' ? (
              <Link className="ob-link" to={paths.forgot}>
                {t.auth.forgotPassword}
              </Link>
            ) : undefined
          }
          below={mode === 'signup' ? <PasswordRules id="ob-password-rules" value={password} showUnmet={submitted || touched.password} /> : undefined}
          onChange={(event) => {
            setPassword(event.target.value);
            setFormError(null);
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
        />

        {bannerError && (
          <div className="ob-alert" role="alert">
            <CircleAlert aria-hidden="true" />
            <div className="ob-alert__body">
              <span>{authErrorMessage(t, bannerError)}</span>
              {bannerError === 'email_taken' && (
                <button
                  type="button"
                  className="ob-alert__action"
                  onClick={() => {
                    switchMode('login');
                    requestAnimationFrame(() => passwordRef.current?.focus());
                  }}
                >
                  {t.auth.logInInstead}
                </button>
              )}
            </div>
          </div>
        )}

        <Button type="submit" size="lg" block loading={submitting}>
          {mode === 'signup' ? t.auth.signUpSubmit : t.auth.logInSubmit}
        </Button>
      </form>
    </AuthLayout>
  );
}
