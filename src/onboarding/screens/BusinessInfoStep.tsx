import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { errorCode } from '../backend/types';
import { TextInput } from '../components/Field';
import { ImageUpload, type ImageValue } from '../components/ImageUpload';
import { StepShell } from '../components/Step';
import { normalizeInstagram, normalizeWebsite } from '../lib/normalize';
import { useDraft } from '../state/drafts';
import { useOnboarding } from '../state/OnboardingContext';

export function BusinessInfoStep() {
  const { t, backend, user, company, saveCompany, paths } = useOnboarding();
  const navigate = useNavigate();
  const reached = company?.onboarding_step ?? 1;

  const [draft, setDraft, clearDraft] = useDraft('business-info', () => ({
    website: company?.website_url ?? '',
    instagram: company?.instagram_handle ? `@${company.instagram_handle}` : '',
  }));
  const [logo, setLogo] = useState<ImageValue>({ url: company?.logo_url ?? null, file: null });
  const [logoError, setLogoError] = useState<string | null>(null);
  const [touched, setTouched] = useState({ website: false, instagram: false });
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState<'next' | 'skip' | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const websiteRef = useRef<HTMLInputElement>(null);
  const instagramRef = useRef<HTMLInputElement>(null);

  const website = normalizeWebsite(draft.website);
  const instagram = normalizeInstagram(draft.instagram);
  const websiteError = (touched.website || submitted) && website.error ? t.business.errors.websiteInvalid : null;
  const instagramError =
    (touched.instagram || submitted) && instagram.error
      ? instagram.error === 'notProfile'
        ? t.business.errors.instagramNotProfile
        : t.business.errors.instagramInvalid
      : null;

  // Show the normalised form as soon as the founder leaves the field, so what they see is what we save.
  function handleWebsiteBlur() {
    setTouched((prev) => ({ ...prev, website: true }));
    if (website.value && website.value !== draft.website) setDraft((prev) => ({ ...prev, website: website.value ?? '' }));
  }

  function handleInstagramBlur() {
    setTouched((prev) => ({ ...prev, instagram: true }));
    if (instagram.value && `@${instagram.value}` !== draft.instagram) {
      setDraft((prev) => ({ ...prev, instagram: `@${instagram.value}` }));
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (website.error) return websiteRef.current?.focus();
    if (instagram.error) return instagramRef.current?.focus();
    if (!user) return;

    setBusy('next');
    setSaveError(null);
    try {
      const logoUrl = logo.file ? await backend.uploadImage(user.id, logo.file, 'logo') : logo.url;
      await saveCompany({
        website_url: website.value,
        instagram_handle: instagram.value,
        logo_url: logoUrl,
        onboarding_step: Math.max(reached, 3),
      });
      clearDraft();
      navigate(paths.step(3));
    } catch (error) {
      setSaveError(errorCode(error) === 'upload_failed' ? t.errors.uploadFailed : t.errors.saveFailed);
      setBusy(null);
    }
  }

  /** Skip leaves anything saved earlier untouched and discards unsaved edits on this step. */
  async function handleSkip() {
    setBusy('skip');
    setSaveError(null);
    try {
      if (reached < 3) await saveCompany({ onboarding_step: 3 });
      clearDraft();
      navigate(paths.step(3));
    } catch {
      setSaveError(t.errors.saveFailed);
      setBusy(null);
    }
  }

  return (
    <StepShell
      step={2}
      title={t.business.title}
      subtitle={t.business.subtitle}
      onSubmit={handleSubmit}
      onBack={() => navigate(paths.step(1))}
      onSkip={handleSkip}
      skipLabel={t.business.skip}
      saving={busy === 'next'}
      skipping={busy === 'skip'}
      saveError={saveError}
    >
      <TextInput
        id="ob-website"
        inputRef={websiteRef}
        label={t.business.websiteLabel}
        optional
        hint={t.business.websiteHint}
        placeholder={t.business.websitePlaceholder}
        type="text"
        inputMode="url"
        autoComplete="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={draft.website}
        error={websiteError}
        onChange={(event) => setDraft((prev) => ({ ...prev, website: event.target.value }))}
        onBlur={handleWebsiteBlur}
      />

      <TextInput
        id="ob-instagram"
        inputRef={instagramRef}
        label={t.business.instagramLabel}
        optional
        hint={t.business.instagramHint}
        placeholder={t.business.instagramPlaceholder}
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={draft.instagram}
        error={instagramError}
        onChange={(event) => setDraft((prev) => ({ ...prev, instagram: event.target.value }))}
        onBlur={handleInstagramBlur}
      />

      <ImageUpload
        id="ob-logo"
        label={t.business.logoLabel}
        optional
        hint={t.business.logoHint}
        value={logo}
        onChange={setLogo}
        error={logoError}
        onError={setLogoError}
      />
    </StepShell>
  );
}
