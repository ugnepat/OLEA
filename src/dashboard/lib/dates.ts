/*
 * Week maths shared by the app and the weekly jobs. Weeks start on Monday and are
 * keyed in UTC, so a job running on a server and a browser in Vilnius agree on
 * which week it is. Shared with Node: no DOM, imports keep their .ts extension.
 */
import type { WeekKey, Weekday } from '../backend/types.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Monday 00:00 UTC of the week that contains `date`. */
export function weekStart(date: Date): Date {
  const day = (date.getUTCDay() + 6) % 7; // 0 = Monday
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - day));
}

export function weekKey(date: Date): WeekKey {
  return toDateKey(weekStart(date));
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function addWeeks(key: WeekKey, weeks: number): WeekKey {
  return toDateKey(addDays(parseDateKey(key), weeks * 7));
}

/** Whole weeks since 5 Jan 1970 (a Monday). Used to rotate sample data deterministically. */
export function weekIndex(key: WeekKey): number {
  return Math.round((parseDateKey(key).getTime() - Date.UTC(1970, 0, 5)) / (7 * DAY_MS));
}

/** A digest created on `digestWeek` covers the previous Monday to Sunday. */
export function digestCoverage(digestWeek: WeekKey): { from: Date; to: Date } {
  const monday = parseDateKey(digestWeek);
  return { from: addDays(monday, -7), to: addDays(monday, -1) };
}

export function weekdayOf(date: Date): Weekday {
  return WEEKDAYS[(date.getDay() + 6) % 7];
}
