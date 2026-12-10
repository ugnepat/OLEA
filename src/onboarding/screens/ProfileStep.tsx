import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { errorCode } from '../backend/types';
import { Button } from '../components/Button';
import { TextArea, TextInput } from '../components/Field';
import { ImageUpload, type ImageValue } from '../components/ImageUpload';
import { ProfilePreview } from '../components/ProfilePreview';
import { StepShell } from '../components/Step';
import { COMPLETED_STEP, LIMITS } from '../config';
import { useObjectUrl } from '../lib/hooks';
import { validateRequiredText } from '../lib/validation';
import { useDraft } from '../state/drafts';
import { useOnboarding } from '../state/OnboardingContext';

type Key = 'name' | 'description' | 'problem';

export function ProfileStep() {
  const { t, backend, user, company, saveCompany, paths } = useOnboarding();
  const navigate = useNavigate();
  const logoUrl = company?.logo_url ?? null;

  const [draft, setDraft, clearDraft] = useDraft('profile', () => ({
    name: company?.name ?? '',
    description: company?.description ?? '',
    problem: company?.biggest_problem ?? '',
  }));
  // Defaults to the logo from step 2 when no profile picture has been chosen.
  const [picture, setPicture] = useState<ImageValue>(() => ({ url: company?.profile_picture_url ?? logoUrl, file: null }));
  const [pictureError, setPictureError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<Key, boolean>>({ name: false, description: false, problem: false });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const refs = {
    name: useRef<HTMLInputElement>(null),
    description: useRef<HTMLTextAreaElement>(null),
    problem: useRef<HTMLTextAreaElement>(null),
  };
  const pictureFileUrl = useObjectUrl(picture.file);
  const previewPicture = picture.file ? pictureFileUrl : picture.url;
  const usingLogo = !picture.file && !!logoUrl && picture.url === logoUrl;

  const limits: Record<Key, number> = { name: LIMITS.companyName, description: LIMITS.description, problem: LIMITS.biggestProblem };
  const requiredMessages: Record<Key, string> = {
    name: t.profile.errors.nameRequired,
    description: t.profile.errors.descriptionRequired,
    problem: t.profile.errors.problemRequired,
  };
  const problems = {
    name: validateRequiredText(draft.name, limits.name),
    description: validateRequiredText(draft.description, limits.description),
    problem: validateRequiredText(draft.problem, limits.problem),
  };

  // "Required" waits until the field is left or Next is pressed; "too long" shows while typing.
  const errorFor = (key: Key) => {
    const problem = problems[key];
    if (!problem) return null;
    if (problem === 'tooLong') return t.profile.errors.tooLong(limits[key]);
    return touched[key] || submitted ? requiredMessages[key] : null;
  };

  const field = (key: Key) => ({
    value: draft[key],
    error: errorFor(key),
    'aria-required': true,
    onChange: (event: { target: { value: string } }) => setDraft((prev) => ({ ...prev, [key]: event.target.value })),
    onBlur: () => setTouched((prev) => ({ ...prev, [key]: true })),
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    const firstInvalid = (['name', 'description', 'problem'] as const).find((key) => problems[key]);
    if (firstInvalid) return refs[firstInvalid].current?.focus();
    if (!user) return;

    setSaving(true);
    setSaveError(null);
    try {
      const wasComplete = (company?.onboarding_step ?? 1) >= COMPLETED_STEP;
      const pictureUrl = picture.file ? await backend.uploadImage(user.id, picture.file, 'profile-picture') : picture.url;
      await saveCompany({
        name: draft.name.trim(),
        description: draft.description.trim(),
        biggest_problem: draft.problem.trim(),
        profile_picture_url: pictureUrl,
        onboarding_step: COMPLETED_STEP,
      });
      clearDraft();
      navigate(wasComplete ? paths.dashboard : paths.done);
    } catch (error) {
      setSaveError(errorCode(error) === 'upload_failed' ? t.errors.uploadFailed : t.errors.saveFailed);
      setSaving(false);
    }
  }

  const preview = (
    <>
      <h2 className="ob-section-label">{t.profile.previewHeading}</h2>
      <ProfilePreview
        name={draft.name}
        description={draft.description}
        problem={draft.problem}
        pictureUrl={previewPicture}
        industries={company?.industries ?? []}
        otherIndustry={company?.other_industry}
        website={company?.website_url}
        instagram={company?.instagram_handle}
      />
    </>
  );

  return (
    <StepShell
      step={3}
      title={t.profile.title}
      subtitle={t.profile.subtitle}
      onSubmit={handleSubmit}
      onBack={() => navigate(paths.step(2))}
      nextLabel={t.profile.submit}
      saving={saving}
      saveError={saveError}
      aside={preview}
    >
      <TextInput
        id="ob-company-name"
        inputRef={refs.name}
        label={t.profile.nameLabel}
        placeholder={t.profile.namePlaceholder}
        autoComplete="organization"
        count={{ value: draft.name, max: LIMITS.companyName }}
        {...field('name')}
      />

      <ImageUpload
        id="ob-profile-picture"
        variant="avatar"
        label={t.profile.pictureLabel}
        optional
        hint={usingLogo ? t.profile.pictureHintLogo : t.profile.pictureHint}
        value={picture}
        onChange={setPicture}
        error={pictureError}
        onError={setPictureError}
        extra={
          logoUrl && !usingLogo ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPictureError(null);
                setPicture({ url: logoUrl, file: null });
              }}
            >
              {t.profile.useLogo}
            </Button>
          ) : null
        }
      />

      <TextArea
        id="ob-description"
        inputRef={refs.description}
        label={t.profile.descriptionLabel}
        hint={t.profile.descriptionHint}
        placeholder={t.profile.descriptionPlaceholder}
        count={{ value: draft.description, max: LIMITS.description, always: true }}
        {...field('description')}
      />

      <TextArea
        id="ob-problem"
        inputRef={refs.problem}
        label={t.profile.problemLabel}
        placeholder={t.profile.problemPlaceholder}
        count={{ value: draft.problem, max: LIMITS.biggestProblem, always: true }}
        {...field('problem')}
      />
    </StepShell>
  );
}
