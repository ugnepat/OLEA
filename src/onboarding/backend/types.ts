import type { IndustryId } from '../config';

export interface AuthUser {
  id: string;
  email: string;
}

/** Mirrors the `companies` table in supabase/schema.sql. */
export interface Company {
  id: string;
  user_id: string;
  industries: IndustryId[];
  other_industry: string | null;
  website_url: string | null;
  instagram_handle: string | null;
  logo_url: string | null;
  name: string | null;
  profile_picture_url: string | null;
  description: string | null;
  biggest_problem: string | null;
  onboarding_step: number;
  created_at: string;
  updated_at: string;
}

export type CompanyPatch = Partial<Omit<Company, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;

export type ImageKind = 'logo' | 'profile-picture';

export type BackendErrorCode =
  | 'invalid_credentials'
  | 'email_taken'
  | 'weak_password'
  | 'email_not_confirmed'
  | 'rate_limited'
  | 'network'
  | 'upload_failed'
  | 'unknown';

/** Provider errors are mapped to these codes so screens never show raw provider messages. */
export class BackendError extends Error {
  readonly code: BackendErrorCode;

  constructor(code: BackendErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'BackendError';
    this.code = code;
  }
}

export const errorCode = (error: unknown): BackendErrorCode =>
  error instanceof BackendError ? error.code : 'unknown';

export interface SignUpResult {
  /** Null when the provider requires email confirmation before the first login. */
  user: AuthUser | null;
  needsConfirmation: boolean;
}

/**
 * Everything the module needs from an auth + database + storage provider.
 * Swap the implementation (Supabase, Firebase, your own API) without touching any screen.
 */
export interface OnboardingBackend {
  readonly mode: 'supabase' | 'local';
  getUser(): Promise<AuthUser | null>;
  onAuthChange(listener: (user: AuthUser | null) => void): () => void;
  signUp(email: string, password: string, options: { emailRedirectTo: string }): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<AuthUser>;
  signOut(): Promise<void>;
  /** `demoLink` is only returned by the local demo backend, which cannot send email. */
  requestPasswordReset(email: string, redirectTo: string): Promise<{ demoLink?: string }>;
  /** On the reset page: resolves to the user if the URL carried a valid recovery link (or a session exists). */
  recoverSession(): Promise<AuthUser | null>;
  updatePassword(password: string): Promise<void>;
  getCompany(userId: string): Promise<Company | null>;
  /** Creates the row on first save, then updates it. */
  saveCompany(userId: string, patch: CompanyPatch): Promise<Company>;
  /** Uploads to object storage and returns the public URL to store in the database. */
  uploadImage(userId: string, file: File, kind: ImageKind): Promise<string>;
}
