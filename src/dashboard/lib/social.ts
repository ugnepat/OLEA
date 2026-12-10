/** Input rules for competitor social profiles (Instagram reuses the onboarding rule). */

const TIKTOK_HANDLE = /^[a-z0-9._]{2,24}$/;

/** "@brand", "brand" or "tiktok.com/@brand" → "brand". */
export function normalizeTiktok(input: string): { value: string | null; error?: 'invalid' } {
  const raw = input.trim();
  if (!raw) return { value: null };
  const fromUrl = raw.match(/^(?:https?:\/\/)?(?:www\.|m\.)?tiktok\.com\/@([^/?#\s]+)/i);
  const handle = (fromUrl ? fromUrl[1] : raw.replace(/^@/, '')).toLowerCase();
  if (!TIKTOK_HANDLE.test(handle) || handle.endsWith('.')) return { value: null, error: 'invalid' };
  return { value: handle };
}

/** A LinkedIn company or profile link, or a bare company slug → canonical https URL. */
export function normalizeLinkedin(input: string): { value: string | null; error?: 'invalid' } {
  const raw = input.trim();
  if (!raw) return { value: null };
  const url = raw.match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(company|in|school|showcase)\/([^/?#\s]+)/i);
  if (url) return { value: `https://www.linkedin.com/${url[1].toLowerCase()}/${url[2]}` };
  if (/^[a-z0-9][a-z0-9-]{1,99}$/i.test(raw)) return { value: `https://www.linkedin.com/company/${raw}` };
  return { value: null, error: 'invalid' };
}
