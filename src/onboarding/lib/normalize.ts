export type Normalized<E extends string = 'invalid'> = { value: string | null; error?: E };

const HOST = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;

/**
 * "acme.com" → "https://acme.com". Keeps an explicit http://, rejects anything that
 * isn't a public-looking web address. Empty input is valid (the field is optional).
 */
export function normalizeWebsite(input: string): Normalized {
  const raw = input.trim();
  if (!raw) return { value: null };
  if (/\s/.test(raw)) return { value: null, error: 'invalid' };

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, '')}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { value: null, error: 'invalid' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { value: null, error: 'invalid' };
  if (url.username || url.password || !HOST.test(url.hostname)) return { value: null, error: 'invalid' };

  const href = url.href;
  // Drop the bare trailing slash so "https://acme.com/" reads as "https://acme.com".
  return { value: url.pathname === '/' && !url.search && !url.hash ? href.replace(/\/$/, '') : href };
}

/** Instagram paths that are never usernames. */
const RESERVED = new Set(['p', 'reel', 'reels', 'explore', 'stories', 'tv', 'accounts', 'direct', 'about', 'developer', 'legal']);
const USERNAME = /^[a-z0-9._]{1,30}$/;

/**
 * Accepts "@name", "name", "instagram.com/name" or a full profile URL and
 * returns the bare lowercase username ("name"), which is what we store.
 */
export function normalizeInstagram(input: string): Normalized<'invalid' | 'notProfile'> {
  const raw = input.trim();
  if (!raw) return { value: null };

  let handle: string;
  const url = raw.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/?(.*)$/i);
  if (url) {
    const segments = url[1].split(/[?#]/)[0].split('/').filter(Boolean);
    if (segments.length === 0) return { value: null, error: 'invalid' };
    if (RESERVED.has(segments[0].toLowerCase())) return { value: null, error: 'notProfile' };
    handle = segments[0];
  } else {
    if (/[\s/:]/.test(raw)) return { value: null, error: 'invalid' };
    handle = raw.replace(/^@/, '');
  }

  handle = handle.toLowerCase();
  const valid = USERNAME.test(handle) && !handle.startsWith('.') && !handle.endsWith('.') && !handle.includes('..');
  return valid ? { value: handle } : { value: null, error: 'invalid' };
}

export const instagramUrl = (handle: string) => `https://www.instagram.com/${handle}/`;

/** "https://www.acme.com/shop" → "acme.com/shop" for compact display. */
export function displayWebsite(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === '/' ? '' : u.pathname.replace(/\/$/, '');
    return `${u.host.replace(/^www\./, '')}${path}`;
  } catch {
    return url;
  }
}
