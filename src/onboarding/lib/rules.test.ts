import { describe, expect, it } from 'vitest';
import { checkImageBasics, formatMegabytes } from './files';
import { displayWebsite, normalizeInstagram, normalizeWebsite } from './normalize';
import { charCount, initials, passwordChecks, validateEmail, validateNewPassword, validateRequiredText } from './validation';

describe('normalizeWebsite', () => {
  it.each([
    ['acme.com', 'https://acme.com'],
    ['  www.acme.com  ', 'https://www.acme.com'],
    ['https://acme.com/', 'https://acme.com'],
    ['http://acme.com', 'http://acme.com'],
    ['ACME.com/Shop?ref=ig', 'https://acme.com/Shop?ref=ig'],
    ['shop.acme.co.uk:8080/path', 'https://shop.acme.co.uk:8080/path'],
    ['café.fr', 'https://xn--caf-dma.fr'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeWebsite(input)).toEqual({ value: expected });
  });

  it('treats empty as "not provided"', () => {
    expect(normalizeWebsite('   ')).toEqual({ value: null });
  });

  it.each(['acme', 'acme com', 'localhost:3000', 'ftp://acme.com', 'mailto:hi@acme.com', 'https://', 'acme.c', 'user:pw@acme.com'])(
    'rejects %s',
    (input) => {
      expect(normalizeWebsite(input).error).toBe('invalid');
    },
  );
});

describe('normalizeInstagram', () => {
  it.each([
    ['@Acme.Coffee', 'acme.coffee'],
    ['acme_coffee', 'acme_coffee'],
    ['instagram.com/acme', 'acme'],
    ['https://www.instagram.com/acme/', 'acme'],
    ['https://instagram.com/acme?hl=en', 'acme'],
    ['m.instagram.com/acme/reels/', 'acme'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeInstagram(input)).toEqual({ value: expected });
  });

  it('flags post links as not a profile', () => {
    expect(normalizeInstagram('https://www.instagram.com/p/C1abc/').error).toBe('notProfile');
  });

  it.each(['@', 'two words', '.acme', 'acme.', 'ac..me', 'a'.repeat(31), 'facebook.com/acme', 'instagram.com/'])('rejects %s', (input) => {
    expect(normalizeInstagram(input).error).toBe('invalid');
  });
});

describe('displayWebsite', () => {
  it('strips scheme, www and trailing slash', () => {
    expect(displayWebsite('https://www.acme.com/shop/')).toBe('acme.com/shop');
  });
});

describe('validation', () => {
  it('validates email', () => {
    expect(validateEmail('')).toBe('required');
    expect(validateEmail('name@company')).toBe('invalid');
    expect(validateEmail(' name@company.com ')).toBeNull();
  });

  it('requires 8+ chars, a letter and a number', () => {
    expect(validateNewPassword('')).toBe('required');
    expect(validateNewPassword('abcdefgh')).toBe('weak');
    expect(validateNewPassword('1234567a')).toBeNull();
    expect(passwordChecks('ab1')).toEqual({ length: false, letter: true, number: true });
  });

  it('enforces required text and limits on trimmed values, counting emoji as one', () => {
    expect(validateRequiredText('   ', 80)).toBe('required');
    expect(validateRequiredText('a'.repeat(80), 80)).toBeNull();
    expect(validateRequiredText('a'.repeat(81), 80)).toBe('tooLong');
    expect(validateRequiredText(` ${'a'.repeat(80)} `, 80)).toBeNull();
    expect(charCount('🚀🚀')).toBe(2);
  });

  it('builds initials', () => {
    expect(initials('Northwind coffee roasters')).toBe('NC');
    expect(initials('acme')).toBe('AC');
    expect(initials('  ')).toBe('');
  });
});

describe('image rules', () => {
  const file = (name: string, type: string, bytes = 10) => new File([new Uint8Array(bytes)], name, { type });

  it('accepts PNG, JPG and SVG', () => {
    expect(checkImageBasics(file('logo.png', 'image/png'))).toBeNull();
    expect(checkImageBasics(file('logo.jpeg', 'image/jpeg'))).toBeNull();
    expect(checkImageBasics(file('logo.svg', 'image/svg+xml'))).toBeNull();
    expect(checkImageBasics(file('logo.svg', ''))).toBeNull();
  });

  it('rejects other types and names the type', () => {
    expect(checkImageBasics(file('anim.gif', 'image/gif'))).toEqual({ code: 'type', detected: 'GIF' });
    expect(checkImageBasics(file('deck.pdf', 'application/pdf'))).toEqual({ code: 'type', detected: 'PDF' });
  });

  it('rejects files over 5 MB, but allows exactly 5 MB', () => {
    expect(checkImageBasics(file('big.png', 'image/png', 5 * 1024 * 1024))).toBeNull();
    expect(checkImageBasics(file('big.png', 'image/png', 5 * 1024 * 1024 + 1))).toEqual({
      code: 'size',
      bytes: 5 * 1024 * 1024 + 1,
    });
  });

  it('rounds sizes up so an over-limit file never reads as 5.0 MB', () => {
    expect(formatMegabytes(5 * 1024 * 1024 + 1)).toBe('5.1');
    expect(formatMegabytes(7.24 * 1024 * 1024)).toBe('7.3');
  });
});
