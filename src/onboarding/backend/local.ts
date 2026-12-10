import { readAsDataUrl } from '../lib/files';
import { idbGet, idbSet } from './idb';
import { BackendError, type AuthUser, type Company, type OnboardingBackend } from './types';

/**
 * Demo backend: everything lives in this browser (IndexedDB + localStorage).
 * Lets you click through the whole flow before Supabase is set up.
 * Passwords are salted + hashed, but this is NOT a secure auth system — never ship it.
 */

interface StoredUser {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  created_at: string;
}

const SESSION_KEY = 'ob-demo:session';
const LATENCY_MS = 350; // makes loading states visible, like a real network

const wait = (ms = LATENCY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

async function hash(salt: string, password: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createLocalBackend(): OnboardingBackend {
  const listeners = new Set<(user: AuthUser | null) => void>();
  const emit = (user: AuthUser | null) => listeners.forEach((listener) => listener(user));

  const users = async () => (await idbGet<StoredUser[]>('users')) ?? [];
  const findByEmail = async (email: string) => {
    const normalized = email.trim().toLowerCase();
    return (await users()).find((u) => u.email === normalized);
  };
  const toUser = (u: StoredUser): AuthUser => ({ id: u.id, email: u.email });

  const currentUser = async (): Promise<AuthUser | null> => {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const user = (await users()).find((u) => u.id === id);
    return user ? toUser(user) : null;
  };

  const startSession = (user: StoredUser): AuthUser => {
    localStorage.setItem(SESSION_KEY, user.id);
    const authUser = toUser(user);
    emit(authUser);
    return authUser;
  };

  return {
    mode: 'local',

    getUser: currentUser,

    onAuthChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    async signUp(email, password) {
      await wait();
      if (await findByEmail(email)) throw new BackendError('email_taken');
      const salt = crypto.randomUUID();
      const user: StoredUser = {
        id: crypto.randomUUID(),
        email: email.trim().toLowerCase(),
        salt,
        passwordHash: await hash(salt, password),
        created_at: new Date().toISOString(),
      };
      await idbSet('users', [...(await users()), user]);
      return { user: startSession(user), needsConfirmation: false };
    },

    async signIn(email, password) {
      await wait();
      const user = await findByEmail(email);
      // Same error for unknown email and wrong password: don't reveal which accounts exist.
      if (!user || (await hash(user.salt, password)) !== user.passwordHash) {
        throw new BackendError('invalid_credentials');
      }
      return startSession(user);
    },

    async signOut() {
      localStorage.removeItem(SESSION_KEY);
      emit(null);
    },

    async requestPasswordReset(email, redirectTo) {
      await wait();
      const user = await findByEmail(email);
      if (!user) return {};
      const token = crypto.randomUUID();
      const resets = (await idbGet<Record<string, string>>('resets')) ?? {};
      await idbSet('resets', { ...resets, [token]: user.id });
      return { demoLink: `${redirectTo}#demo_reset=${token}` };
    },

    async recoverSession() {
      const match = window.location.hash.match(/demo_reset=([\w-]+)/);
      if (!match) return currentUser();
      history.replaceState(history.state, '', window.location.pathname + window.location.search);
      const resets = (await idbGet<Record<string, string>>('resets')) ?? {};
      const userId = resets[match[1]];
      if (!userId) return null;
      delete resets[match[1]];
      await idbSet('resets', resets);
      const user = (await users()).find((u) => u.id === userId);
      return user ? startSession(user) : null;
    },

    async updatePassword(password) {
      await wait();
      const id = localStorage.getItem(SESSION_KEY);
      const list = await users();
      const index = list.findIndex((u) => u.id === id);
      if (index < 0) throw new BackendError('unknown', 'Not signed in');
      const salt = crypto.randomUUID();
      list[index] = { ...list[index], salt, passwordHash: await hash(salt, password) };
      await idbSet('users', list);
    },

    async getCompany(userId) {
      await wait(150);
      return (await idbGet<Company>(`company:${userId}`)) ?? null;
    },

    async saveCompany(userId, patch) {
      await wait();
      const now = new Date().toISOString();
      const existing = await idbGet<Company>(`company:${userId}`);
      const base: Company = existing ?? {
        id: crypto.randomUUID(),
        user_id: userId,
        industries: [],
        other_industry: null,
        website_url: null,
        instagram_handle: null,
        logo_url: null,
        name: null,
        profile_picture_url: null,
        description: null,
        biggest_problem: null,
        onboarding_step: 1,
        created_at: now,
        updated_at: now,
      };
      const next: Company = {
        ...base,
        ...patch,
        // Same rule as the database trigger: progress never moves backwards.
        onboarding_step: Math.max(base.onboarding_step, patch.onboarding_step ?? base.onboarding_step),
        updated_at: now,
      };
      await idbSet(`company:${userId}`, next);
      return next;
    },

    async uploadImage(_userId, file) {
      await wait();
      return readAsDataUrl(file);
    },
  };
}
