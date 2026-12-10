/**
 * Public API of the onboarding module. Import only from here when embedding:
 *   import { OnboardingModule, createSupabaseBackend } from './onboarding';
 */
export { OnboardingModule, type OnboardingModuleProps } from './OnboardingModule';
export { mountOnboarding, type MountOptions } from './mount';
export { createSupabaseBackend, createSupabaseClient, type SupabaseBackendOptions } from './backend/supabase';
export { createLocalBackend } from './backend/local';
export { BackendError, type AuthUser, type Company, type CompanyPatch, type OnboardingBackend } from './backend/types';
export { dictionaries, type Locale, type Strings } from './strings';
export { INDUSTRIES, LIMITS, IMAGE_RULES, type IndustryId } from './config';
