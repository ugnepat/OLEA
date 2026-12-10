import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { extensionFor, mimeFor } from '../lib/files';
import { BackendError, type AuthUser, type Company, type OnboardingBackend } from './types';

export interface SupabaseBackendOptions {
  /**
   * An existing client, so other modules (the dashboard) share one auth session.
   * Create it with createSupabaseClient(). Alternatively pass url + key.
   */
  client?: SupabaseClient;
  /** Project URL, e.g. https://xyz.supabase.co */
  url?: string;
  /** Publishable (or legacy anon) key. Never the service_role / secret key. */
  key?: string;
  /** Storage bucket for logos and profile pictures. */
  bucket?: string;
}

/** One browser client per app: two clients would fight over the same stored session. */
export function createSupabaseClient(url: string, key: string): SupabaseClient {
  return createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}

type MaybeUser = { id: string; email?: string } | null | undefined;
const toUser = (u: MaybeUser): AuthUser | null => (u ? { id: u.id, email: u.email ?? '' } : null);

export function createSupabaseBackend({ client: existing, url, key, bucket = 'company-assets' }: SupabaseBackendOptions): OnboardingBackend {
  if (!existing && !(url && key)) throw new Error('createSupabaseBackend needs a client, or a url and key.');
  const client = existing ?? createSupabaseClient(url!, key!);

  return {
    mode: 'supabase',

    async getUser() {
      const { data, error } = await client.auth.getSession();
      if (error) throw toBackendError(error);
      return toUser(data.session?.user);
    },

    onAuthChange(listener) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        // Supabase advises against calling other client methods inside this callback,
        // so hand the change to React on the next tick.
        setTimeout(() => listener(toUser(session?.user)), 0);
      });
      return () => data.subscription.unsubscribe();
    },

    async signUp(email, password, { emailRedirectTo }) {
      const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo } });
      if (error) throw toBackendError(error);
      // With email confirmation on, Supabase hides existing accounts by returning a
      // user with no identities instead of an error.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new BackendError('email_taken');
      }
      return { user: toUser(data.session?.user), needsConfirmation: !data.session };
    },

    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw toBackendError(error);
      const user = toUser(data.user);
      if (!user) throw new BackendError('unknown');
      return user;
    },

    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw toBackendError(error);
    },

    async requestPasswordReset(email, redirectTo) {
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw toBackendError(error);
      return {};
    },

    async recoverSession() {
      // getSession waits for supabase-js to read the recovery tokens from the URL.
      const { data } = await client.auth.getSession();
      return toUser(data.session?.user);
    },

    async updatePassword(password) {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw toBackendError(error);
    },

    async getCompany(userId) {
      const { data, error } = await client.from('companies').select('*').eq('user_id', userId).maybeSingle();
      if (error) throw toBackendError(error);
      return (data as Company | null) ?? null;
    },

    async saveCompany(userId, patch) {
      const { data, error } = await client
        .from('companies')
        .upsert({ user_id: userId, ...patch }, { onConflict: 'user_id' })
        .select()
        .single();
      if (error) throw toBackendError(error);
      return data as Company;
    },

    async uploadImage(userId, file, kind) {
      // The first folder must be the user id: storage policies only allow writes there.
      const path = `${userId}/${kind}-${Date.now()}.${extensionFor(file)}`;
      const { error } = await client.storage.from(bucket).upload(path, file, {
        contentType: mimeFor(file),
        cacheControl: '31536000',
        upsert: false,
      });
      if (error) throw new BackendError('upload_failed', error.message);
      return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    },
  };
}

function toBackendError(error: unknown): BackendError {
  if (error instanceof BackendError) return error;
  const e = (error ?? {}) as { code?: string; status?: number; message?: string; name?: string };
  switch (e.code) {
    case 'invalid_credentials':
      return new BackendError('invalid_credentials');
    case 'user_already_exists':
    case 'email_exists':
      return new BackendError('email_taken');
    case 'weak_password':
      return new BackendError('weak_password');
    case 'email_not_confirmed':
      return new BackendError('email_not_confirmed');
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return new BackendError('rate_limited');
  }
  const message = e.message ?? '';
  if (e.status === 429) return new BackendError('rate_limited', message);
  if (e.name === 'AuthRetryableFetchError' || e.status === 0 || /failed to fetch|network/i.test(message)) {
    return new BackendError('network', message);
  }
  if (/invalid login credentials/i.test(message)) return new BackendError('invalid_credentials');
  return new BackendError('unknown', message);
}
