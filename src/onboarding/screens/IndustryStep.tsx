import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import {
  BriefcaseBusiness,
  Check,
  GraduationCap,
  HeartPulse,
  Laptop,
  Shapes,
  Shirt,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { FieldError, TextInput } from '../components/Field';
import { StepShell } from '../components/Step';
import { INDUSTRIES, LIMITS, type IndustryId } from '../config';
import { validateRequiredText } from '../lib/validation';
import { useDraft } from '../state/drafts';
import { useOnboarding } from '../state/OnboardingContext';

const ICONS: Record<IndustryId, LucideIcon> = {
  food_beverage: UtensilsCrossed,
  tech_software: Laptop,
  fashion_apparel: Shirt,
  health_wellness: HeartPulse,
  beauty: Sparkles,
  education: GraduationCap,
  retail: ShoppingBag,
  services: BriefcaseBusiness,
  other: Shapes,
};

export function IndustryStep() {
  const { t, company, saveCompany, paths } = useOnboarding();
  const navigate = useNavigate();
  const [draft, setDraft, clearDraft] = useDraft('industry', () => ({
    industries: company?.industries ?? [],
    other: company?.other_industry ?? '',
  }));
  const [submitted, setSubmitted] = useState(false);
  const [otherTouched, setOtherTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const groupRef = useRef<HTMLFieldSetElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);

  // Keep only known ids, in display order (also guards against an old/edited draft).
  const selected = INDUSTRIES.filter((id) => draft.industries.includes(id));
  const hasOther = selected.includes('other');
  const groupError = submitted && selected.length === 0 ? t.industry.errors.none : null;
  const otherProblem = hasOther ? validateRequiredText(draft.other, LIMITS.otherIndustry) : null;
  const showOtherError = otherProblem === 'tooLong' || submitted || otherTouched;
  const otherError =
    otherProblem && showOtherError
      ? otherProblem === 'required'
        ? t.industry.errors.otherRequired
        : t.industry.errors.otherTooLong(LIMITS.otherIndustry)
      : null;

  // When "Other" is newly ticked, bring its field into view (it can land under the sticky footer).
  const otherWrapRef = useRef<HTMLDivElement>(null);
  const hadOther = useRef(hasOther);
  useEffect(() => {
    if (hasOther && !hadOther.current) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      otherWrapRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
    hadOther.current = hasOther;
  }, [hasOther]);

  function toggle(id: IndustryId) {
    // A new choice starts fresh: don't flag the "Other" field before they've had a chance to type.
    setSubmitted(false);
    setDraft((prev) => {
      const next = prev.industries.includes(id) ? prev.industries.filter((x) => x !== id) : [...prev.industries, id];
      return { ...prev, industries: next };
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (selected.length === 0) return groupRef.current?.querySelector('input')?.focus();
    if (otherProblem) return otherRef.current?.focus();

    setSaving(true);
    setSaveError(null);
    try {
      await saveCompany({
        industries: selected,
        other_industry: hasOther ? draft.other.trim() : null,
        onboarding_step: Math.max(company?.onboarding_step ?? 1, 2),
      });
      clearDraft();
      navigate(paths.step(2));
    } catch {
      setSaveError(t.errors.saveFailed);
      setSaving(false);
    }
  }

  return (
    <StepShell step={1} title={t.industry.title} subtitle={t.industry.subtitle} onSubmit={handleSubmit} saving={saving} saveError={saveError}>
      <div>
        <fieldset ref={groupRef} aria-describedby={groupError ? 'ob-industries-error' : undefined}>
          <legend className="ob-sr">{t.industry.legend}</legend>
          <div className="ob-industries">
            {INDUSTRIES.map((id) => {
              const Icon = ICONS[id];
              const checked = selected.includes(id);
              return (
                <label key={id} className="ob-card" data-checked={checked || undefined}>
                  <input type="checkbox" className="ob-sr" name="industries" value={id} checked={checked} onChange={() => toggle(id)} />
                  <span className="ob-card__icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="ob-card__label">{t.industry.options[id]}</span>
                  <span className="ob-card__check" aria-hidden="true">
                    <Check />
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <FieldError id="ob-industries-error" message={groupError} className="ob-industries-error" />
      </div>

      {hasOther && (
        <div className="ob-reveal" ref={otherWrapRef}>
          <TextInput
            id="ob-other-industry"
            inputRef={otherRef}
            label={t.industry.otherLabel}
            placeholder={t.industry.otherPlaceholder}
            value={draft.other}
            error={otherError}
            aria-required="true"
            autoComplete="off"
            count={{ value: draft.other, max: LIMITS.otherIndustry }}
            onChange={(event) => setDraft((prev) => ({ ...prev, other: event.target.value }))}
            onBlur={() => setOtherTouched(true)}
          />
        </div>
      )}
    </StepShell>
  );
}
