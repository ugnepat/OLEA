import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Competitor, CompetitorInput } from '../../backend/types';
import { Dialog } from '../../components/overlay';
import { normalizeLinkedin, normalizeTiktok } from '../../lib/social';
import { Button, TextInput, charCount, normalizeInstagram, normalizeWebsite } from '../../shared';
import { useDashboard } from '../../state/DashboardContext';

const NAME_MAX = 60;

type FieldKey = 'name' | 'instagram' | 'website' | 'tiktok' | 'linkedin';
type Values = Record<FieldKey, string>;
const EMPTY: Values = { name: '', instagram: '', website: '', tiktok: '', linkedin: '' };

export function AddCompetitorDialog({
  open,
  onClose,
  competitors,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  competitors: Competitor[];
  onAdd: (input: CompetitorInput) => Promise<void>;
}) {
  const { t, company } = useDashboard();
  const tc = t.competitors;
  const [values, setValues] = useState<Values>(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const refs = useRef<Partial<Record<FieldKey, HTMLInputElement | null>>>({});

  function validate(v: Values): Partial<Record<FieldKey, string>> {
    const errors: Partial<Record<FieldKey, string>> = {};
    const name = v.name.trim();
    if (!name) errors.name = tc.errors.nameRequired;
    else if (charCount(name) > NAME_MAX) errors.name = tc.errors.tooLong(NAME_MAX);

    const ig = normalizeInstagram(v.instagram);
    if (!v.instagram.trim()) errors.instagram = tc.errors.instagramRequired;
    else if (ig.error === 'notProfile') errors.instagram = tc.errors.instagramNotProfile;
    else if (ig.error || !ig.value) errors.instagram = tc.errors.instagramInvalid;
    else if (company.instagram_handle && ig.value === company.instagram_handle.replace(/^@/, '').toLowerCase()) errors.instagram = tc.errors.ownAccount;
    else if (competitors.some((c) => c.status === 'accepted' && c.instagram === ig.value)) errors.instagram = tc.errors.duplicate;

    if (normalizeWebsite(v.website).error) errors.website = tc.errors.websiteInvalid;
    if (normalizeTiktok(v.tiktok).error) errors.tiktok = tc.errors.tiktokInvalid;
    if (normalizeLinkedin(v.linkedin).error) errors.linkedin = tc.errors.linkedinInvalid;
    return errors;
  }

  const errors = validate(values);
  const show = (key: FieldKey) => (submitted || touched[key] ? errors[key] : undefined);

  function reset() {
    setValues(EMPTY);
    setSubmitted(false);
    setTouched({});
    setFailed(false);
  }

  function close() {
    onClose();
    // Clear after the exit animation so the form doesn't visibly empty while closing.
    setTimeout(reset, 200);
  }

  /** Tidy the value on blur so people see what will be saved. */
  function blur(key: FieldKey) {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const normalise = { instagram: normalizeInstagram, website: normalizeWebsite, tiktok: normalizeTiktok, linkedin: normalizeLinkedin }[key as Exclude<FieldKey, 'name'>];
    if (!normalise) return;
    const result = normalise(values[key]);
    if (result.value && !result.error) setValues((prev) => ({ ...prev, [key]: key === 'instagram' || key === 'tiktok' ? `@${result.value}` : (result.value ?? '') }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setFailed(false);
    const first = (Object.keys(EMPTY) as FieldKey[]).find((key) => errors[key]);
    if (first) {
      refs.current[first]?.focus();
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        name: values.name.trim(),
        instagram: normalizeInstagram(values.instagram).value!,
        website: normalizeWebsite(values.website).value,
        tiktok: normalizeTiktok(values.tiktok).value,
        linkedin: normalizeLinkedin(values.linkedin).value,
        origin: 'manual',
      });
      close();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const field = (key: FieldKey) => ({
    id: `db-competitor-${key}`,
    value: values[key],
    error: show(key),
    inputRef: (el: HTMLInputElement | null) => {
      refs.current[key] = el;
    },
    onChange: (e: ChangeEvent<HTMLInputElement>) => setValues((prev) => ({ ...prev, [key]: e.target.value })),
    onBlur: () => blur(key),
    autoComplete: 'off',
    spellCheck: false,
  });

  return (
    <Dialog
      open={open}
      onClose={close}
      title={tc.addTitle}
      description={tc.addSubtitle}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="db-add-competitor" loading={saving}>
            {tc.submitAdd}
          </Button>
        </>
      }
    >
      <form id="db-add-competitor" className="db-form" noValidate onSubmit={submit}>
        <TextInput {...field('name')} label={tc.nameLabel} placeholder={tc.namePlaceholder} spellCheck={undefined} count={{ value: values.name, max: NAME_MAX }} />
        <TextInput {...field('instagram')} label={tc.instagramLabel} hint={tc.instagramHint} placeholder={tc.instagramPlaceholder} autoCapitalize="none" />
        <TextInput {...field('website')} label={tc.websiteLabel} optional placeholder={tc.websitePlaceholder} inputMode="url" autoCapitalize="none" />
        <div className="db-form__row">
          <TextInput {...field('tiktok')} label={tc.tiktokLabel} optional placeholder={tc.tiktokPlaceholder} autoCapitalize="none" />
          <TextInput {...field('linkedin')} label={tc.linkedinLabel} optional placeholder={tc.linkedinPlaceholder} autoCapitalize="none" />
        </div>
        {failed && (
          <p className="ob-alert" role="alert">
            {t.common.actionFailed}
          </p>
        )}
      </form>
    </Dialog>
  );
}
