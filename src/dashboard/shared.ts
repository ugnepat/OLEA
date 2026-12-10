/**
 * Everything the dashboard borrows from the onboarding module, in one place:
 * the signed-in session and company, the design-system components and the
 * input rules. If the two modules ever move apart, this file is the seam.
 */
export { useOnboarding } from '../onboarding/state/OnboardingContext';
export type { Paths as OnboardingPaths } from '../onboarding/state/paths';
export type { Strings } from '../onboarding/strings';
export { Button, ButtonContent, Spinner, buttonClass } from '../onboarding/components/Button';
export { Field, FieldError, TextArea, TextInput } from '../onboarding/components/Field';
export { DemoBadge, FullPageLoader } from '../onboarding/components/Chrome';
export { ProfilePreview } from '../onboarding/components/ProfilePreview';
export { cx, useDocumentTitle } from '../onboarding/lib/hooks';
export { displayWebsite, instagramUrl, normalizeInstagram, normalizeWebsite } from '../onboarding/lib/normalize';
export { charCount, initials } from '../onboarding/lib/validation';
export { COMPLETED_STEP } from '../onboarding/config';
