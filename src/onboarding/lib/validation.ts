import { LIMITS } from '../config';

/** Counts characters the way Postgres char_length does (an emoji is one, not two). */
export const charCount = (value: string) => [...value].length;

export function validateEmail(value: string): 'required' | 'invalid' | null {
  const v = value.trim();
  if (!v) return 'required';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : 'invalid';
}

export function passwordChecks(value: string) {
  return {
    length: charCount(value) >= LIMITS.passwordMin,
    letter: /\p{L}/u.test(value),
    number: /\p{N}/u.test(value),
  };
}

export function validateNewPassword(value: string): 'required' | 'weak' | null {
  if (!value) return 'required';
  const checks = passwordChecks(value);
  return checks.length && checks.letter && checks.number ? null : 'weak';
}

export function validateRequiredText(value: string, max: number): 'required' | 'tooLong' | null {
  const v = value.trim();
  if (!v) return 'required';
  return charCount(v) > max ? 'tooLong' : null;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const letters = words.length === 1 ? [...words[0]].slice(0, 2) : [[...words[0]][0], [...words[1]][0]];
  return letters.join('').toUpperCase();
}
