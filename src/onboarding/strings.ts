import type { IndustryId } from './config';

/**
 * Every user-facing string in the module lives here.
 *
 * To add Lithuanian: copy `en` below to `const lt: Strings = { … }`, translate the
 * values (TypeScript will flag any missing key), add 'lt' to `Locale`, and register
 * it in `dictionaries`. Then render <OnboardingModule locale="lt" />.
 *
 * Functions are used where wording depends on a value, so each language can handle
 * its own plurals and word order (Lithuanian has three plural forms).
 */
const en = {
  appName: 'OLEA',

  common: {
    next: 'Next',
    back: 'Back',
    saving: 'Saving…',
    loading: 'Loading…',
    logOut: 'Log out',
    optional: 'Optional',
    tryAgain: 'Try again',
    counter: (count: number, max: number) => `${count}/${max}`,
    charactersLeft: (remaining: number) =>
      remaining >= 0
        ? `${remaining} ${remaining === 1 ? 'character' : 'characters'} left`
        : `${-remaining} ${remaining === -1 ? 'character' : 'characters'} over the limit`,
  },

  demo: {
    badge: 'Demo mode',
    tooltip: 'No backend is connected. Accounts and data are stored only in this browser.',
  },

  auth: {
    modeLabel: 'Sign up or log in',
    signUpTab: 'Sign up',
    logInTab: 'Log in',
    signUpTitle: 'Create your account',
    signUpSubtitle: 'Set up your company profile in about 5 minutes.',
    logInTitle: 'Welcome back',
    logInSubtitle: 'Log in to pick up where you left off.',
    emailLabel: 'Email',
    emailPlaceholder: 'you@company.com',
    passwordLabel: 'Password',
    showPassword: 'Show password',
    forgotPassword: 'Forgot password?',
    signUpSubmit: 'Create account',
    logInSubmit: 'Log in',
    rulesLabel: 'Password requirements',
    rules: {
      length: (min: number) => `${min}+ characters`,
      letter: 'A letter',
      number: 'A number',
    },
    ruleMet: 'done',
    ruleUnmet: 'missing',
    logInInstead: 'Log in instead',
    checkInboxTitle: 'Check your inbox',
    checkInboxBody: (email: string) =>
      `We sent a confirmation link to ${email}. Open it to continue setting up your company.`,
    useDifferentEmail: 'Use a different email',
    asideTitle: 'Marketing help made for young companies',
    asideBody: 'Tell us about your business once. We’ll use it to tailor everything that comes next.',
    asideSteps: ['Pick your industry', 'Add your website, Instagram and logo', 'Describe your company'],
    asideFootnote: 'Takes about 5 minutes.',
  },

  forgot: {
    title: 'Reset your password',
    subtitle: 'Enter the email you signed up with and we’ll send you a link to choose a new password.',
    submit: 'Send reset link',
    backToLogIn: 'Back to log in',
    sentTitle: 'Check your inbox',
    sentBody: (email: string) =>
      `If there’s an account for ${email}, you’ll get an email with a link to reset your password.`,
    demoNote: 'Demo mode can’t send emails, so here’s the link it would contain:',
    demoLink: 'Open reset link',
  },

  reset: {
    title: 'Choose a new password',
    subtitle: 'You’ll stay logged in on this device.',
    passwordLabel: 'New password',
    submit: 'Update password',
    invalidTitle: 'This link has expired',
    invalidBody: 'Reset links work once and expire after a while. Request a new one to continue.',
    requestNew: 'Request a new link',
  },

  errors: {
    emailRequired: 'Enter your email address.',
    emailInvalid: 'Enter a valid email address, like name@company.com.',
    passwordRequired: 'Enter your password.',
    passwordWeak: (min: number) => `Use at least ${min} characters, with at least one letter and one number.`,
    invalidCredentials: 'That email and password don’t match. Check them and try again.',
    emailTaken: 'There’s already an account with this email.',
    emailNotConfirmed: 'Confirm your email first. Check your inbox for the link we sent.',
    rateLimited: 'Too many attempts. Wait a minute, then try again.',
    network: 'We can’t reach the server. Check your connection and try again.',
    unknown: 'Something went wrong on our side. Please try again.',
    saveFailed: 'We couldn’t save this step. Check your connection and try again.',
    uploadFailed: 'We couldn’t upload your image. Try again, or remove it and continue.',
  },

  steps: {
    indicator: (step: number, total: number) => `Step ${step} of ${total}`,
    names: ['Industry', 'Business info', 'Profile'],
  },

  industry: {
    title: 'What industry are you in?',
    subtitle: 'Pick all that fit. We’ll tailor your marketing ideas to them.',
    legend: 'Industries (choose one or more)',
    options: {
      food_beverage: 'Food & beverage',
      tech_software: 'Tech & software',
      fashion_apparel: 'Fashion & apparel',
      health_wellness: 'Health & wellness',
      beauty: 'Beauty',
      education: 'Education',
      retail: 'Retail',
      services: 'Services',
      other: 'Other',
    } satisfies Record<IndustryId, string> as Record<IndustryId, string>,
    otherLabel: 'Your industry',
    otherPlaceholder: 'e.g. Renewable energy',
    errors: {
      none: 'Choose at least one industry.',
      otherRequired: 'Tell us which industry you’re in.',
      otherTooLong: (max: number) => `Keep this to ${max} characters or fewer.`,
    },
  },

  business: {
    title: 'Add what you already have',
    subtitle: 'Everything here is optional. It helps us learn your brand, and you can add it later.',
    websiteLabel: 'Website',
    websitePlaceholder: 'yourcompany.com',
    websiteHint: 'We’ll add https:// for you.',
    instagramLabel: 'Instagram',
    instagramPlaceholder: '@yourbrand',
    instagramHint: 'Your @username or a link to your profile.',
    logoLabel: 'Logo',
    logoHint: 'PNG, JPG or SVG, up to 5 MB.',
    skip: 'Skip for now',
    errors: {
      websiteInvalid: 'Enter a valid web address, like yourcompany.com.',
      instagramInvalid: 'Enter an Instagram username, like @yourbrand, or a link to your profile.',
      instagramNotProfile: 'That link isn’t a profile. Paste your profile link or @username instead.',
    },
  },

  upload: {
    dropPrompt: 'Drag an image here, or',
    browse: 'choose a file',
    dropActive: 'Drop to add this image',
    replace: 'Replace',
    remove: 'Remove',
    currentFile: 'Current image',
    previewAlt: 'Preview of the selected image',
    errors: {
      type: (found: string | null) =>
        found
          ? `${found} files aren’t supported. Upload a PNG, JPG or SVG.`
          : 'This file type isn’t supported. Upload a PNG, JPG or SVG.',
      size: (megabytes: string) => `This file is ${megabytes} MB. Choose an image that’s 5 MB or smaller.`,
      corrupt: 'We couldn’t read this image. Try another file.',
    },
  },

  profile: {
    title: 'Create your company profile',
    subtitle: 'This is how we’ll describe your company. You can change it anytime.',
    nameLabel: 'Company name',
    namePlaceholder: 'e.g. Northwind Coffee',
    pictureLabel: 'Profile picture',
    pictureHint: 'PNG, JPG or SVG, up to 5 MB.',
    pictureHintLogo: 'We’re using your logo. Replace it if you’d rather use another image.',
    useLogo: 'Use my logo',
    descriptionLabel: 'Description',
    descriptionHint: 'What do you do, and who is it for?',
    descriptionPlaceholder: 'We roast small-batch coffee and deliver it fresh to offices every week.',
    problemLabel: 'What is the biggest problem your customers have that you solve?',
    problemPlaceholder: 'Busy teams waste time ordering coffee that arrives stale.',
    previewHeading: 'Live preview',
    submit: 'Create profile',
    errors: {
      nameRequired: 'Enter your company name.',
      descriptionRequired: 'Add a short description of your company.',
      problemRequired: 'Describe the problem you solve for your customers.',
      tooLong: (max: number) => `Keep this to ${max} characters or fewer.`,
    },
  },

  preview: {
    label: 'Company profile preview',
    namePlaceholder: 'Your company',
    descriptionPlaceholder: 'Your description will appear here as you type.',
    problemHeading: 'Problem we solve',
    problemPlaceholder: 'The problem you solve will appear here.',
  },

  done: {
    title: 'Your company profile is ready',
    body: 'Nice work. Everything is saved, and we’ll use it to tailor your marketing.',
    continue: 'Continue',
  },

  dashboard: {
    eyebrow: 'Dashboard',
    title: 'Coming next',
    body: (company: string | null) =>
      `${company ? `${company}’s` : 'Your'} marketing tools will live here. Your company profile is saved and ready.`,
    profileHeading: 'Your company profile',
    editProfile: 'Edit profile',
  },

  loadError: {
    title: 'We couldn’t load your profile',
    body: 'Check your connection and try again.',
  },

  pageTitles: {
    signUp: 'Sign up',
    logIn: 'Log in',
    forgot: 'Reset password',
    reset: 'Choose a new password',
    step: (step: number, total: number, name: string) => `${name} (step ${step} of ${total})`,
    done: 'Profile created',
    dashboard: 'Dashboard',
  },
};

export type Strings = typeof en;
export type Locale = 'en';

export const dictionaries: Record<Locale, Strings> = { en };
