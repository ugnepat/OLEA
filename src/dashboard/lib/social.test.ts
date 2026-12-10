import { describe, expect, it } from 'vitest';
import { normalizeLinkedin, normalizeTiktok } from './social';

describe('normalizeTiktok', () => {
  it.each([
    ['brand', 'brand'],
    ['@Brand.Name', 'brand.name'],
    ['  @brand_1  ', 'brand_1'],
    ['https://www.tiktok.com/@brand?lang=en', 'brand'],
    ['tiktok.com/@brand/video/123', 'brand'],
    ['m.tiktok.com/@brand', 'brand'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeTiktok(input)).toEqual({ value: expected });
  });

  it('treats empty as "not provided"', () => {
    expect(normalizeTiktok('  ')).toEqual({ value: null });
  });

  it.each(['a', 'x'.repeat(25), 'has space', 'brand.', 'emoji😀', 'https://instagram.com/brand'])('rejects %s', (input) => {
    expect(normalizeTiktok(input)).toEqual({ value: null, error: 'invalid' });
  });
});

describe('normalizeLinkedin', () => {
  it.each([
    ['https://www.linkedin.com/company/acme/', 'https://www.linkedin.com/company/acme'],
    ['linkedin.com/company/acme?trk=x', 'https://www.linkedin.com/company/acme'],
    ['http://lt.linkedin.com/in/jane-doe', 'https://www.linkedin.com/in/jane-doe'],
    ['https://www.linkedin.com/School/vu', 'https://www.linkedin.com/school/vu'],
    ['acme-group', 'https://www.linkedin.com/company/acme-group'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeLinkedin(input)).toEqual({ value: expected });
  });

  it('treats empty as "not provided"', () => {
    expect(normalizeLinkedin('')).toEqual({ value: null });
  });

  it.each(['https://example.com/acme', 'linkedin.com/feed', 'two words', '-acme'])('rejects %s', (input) => {
    expect(normalizeLinkedin(input)).toEqual({ value: null, error: 'invalid' });
  });
});
