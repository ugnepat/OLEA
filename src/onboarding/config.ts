/**
 * Product rules shared by validation, the UI and the database.
 * Keep the limits in sync with the CHECK constraints in supabase/schema.sql.
 */
export const LIMITS = {
  companyName: 80,
  description: 500,
  biggestProblem: 300,
  otherIndustry: 60,
  passwordMin: 8,
} as const;

export const IMAGE_RULES = {
  maxBytes: 5 * 1024 * 1024,
  mimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml'] as readonly string[],
  extensions: ['png', 'jpg', 'jpeg', 'svg'] as readonly string[],
  accept: '.png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml',
};

export const INDUSTRIES = [
  'food_beverage',
  'tech_software',
  'fashion_apparel',
  'health_wellness',
  'beauty',
  'education',
  'retail',
  'services',
  'other',
] as const;

export type IndustryId = (typeof INDUSTRIES)[number];

/**
 * companies.onboarding_step holds the furthest step reached:
 * 1–3 = the step to resume at, 4 = onboarding finished.
 */
export const STEP_SLUGS = ['industry', 'business-info', 'profile'] as const;
export type StepNumber = 1 | 2 | 3;
export const TOTAL_STEPS = 3;
export const COMPLETED_STEP = 4;
