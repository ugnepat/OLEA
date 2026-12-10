/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  /** Legacy name for the publishable key; either works. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_BUCKET?: string;
  readonly VITE_BACKEND?: 'local' | 'supabase' | '';
  /** Dashboard: fill gaps (no digest or insights yet this week) with sample data. Default "true". */
  readonly VITE_SAMPLE_FALLBACK?: 'true' | 'false' | '';
  /** "memory" keeps routes out of the address bar, for hosted previews (see npm run build:preview). */
  readonly VITE_ROUTER?: 'memory' | 'browser' | '';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
