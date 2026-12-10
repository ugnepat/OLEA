import { describe, expect, it } from 'vitest';
import { addWeeks, digestCoverage, parseDateKey, toDateKey, weekIndex, weekKey, weekStart, weekdayOf } from './dates';

describe('weeks start on Monday in UTC', () => {
  it.each([
    ['2026-12-07T00:00:00Z', '2026-12-07'], // Monday midnight
    ['2026-12-09T15:30:00Z', '2026-12-07'], // Wednesday
    ['2026-12-13T23:59:59Z', '2026-12-07'], // Sunday, last second
    ['2026-12-14T00:00:00Z', '2026-12-14'], // next Monday
    ['2027-01-01T12:00:00Z', '2026-12-28'], // across a year boundary
    ['2024-02-29T12:00:00Z', '2024-02-26'], // leap day
  ])('%s → %s', (iso, expected) => {
    expect(weekKey(new Date(iso))).toBe(expected);
  });

  it('uses UTC, not local time: 01:30 Monday in Vilnius is still the previous week', () => {
    // 2026-12-06T23:30Z is Monday 01:30 in Vilnius (UTC+2).
    expect(weekKey(new Date('2026-12-06T23:30:00Z'))).toBe('2026-11-30');
  });

  it('weekStart is midnight UTC on a Monday', () => {
    const start = weekStart(new Date('2026-12-10T18:00:00Z'));
    expect(start.toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(start.getUTCDay()).toBe(1);
  });
});

describe('date keys', () => {
  it('round-trips', () => {
    expect(toDateKey(parseDateKey('2026-03-29'))).toBe('2026-03-29');
  });

  it('addWeeks moves by whole weeks', () => {
    expect(addWeeks('2026-12-07', 1)).toBe('2026-12-14');
    expect(addWeeks('2026-12-07', -2)).toBe('2026-11-23');
    // Across the end of summer time (no off-by-one-hour drift in UTC).
    expect(addWeeks('2026-10-19', 1)).toBe('2026-10-26');
  });

  it('weekIndex counts weeks from 5 Jan 1970', () => {
    expect(weekIndex('1970-01-05')).toBe(0);
    expect(weekIndex('2026-12-14') - weekIndex('2026-12-07')).toBe(1);
  });

  it('weekdayOf uses Monday-first keys', () => {
    expect(weekdayOf(new Date(2026, 11, 7, 12))).toBe('mon');
    expect(weekdayOf(new Date(2026, 11, 13, 12))).toBe('sun');
  });
});

describe('digestCoverage', () => {
  it('a digest made on Monday covers the previous Monday to Sunday', () => {
    const { from, to } = digestCoverage('2026-12-07');
    expect(toDateKey(from)).toBe('2026-11-30');
    expect(toDateKey(to)).toBe('2026-12-06');
    expect(from.getUTCDay()).toBe(1);
    expect(to.getUTCDay()).toBe(0);
  });
});
