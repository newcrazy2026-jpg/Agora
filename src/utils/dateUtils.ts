export interface GameDateLike {
  year?: number;
  month?: number; // 0-indexed (0 = January, 11 = December)
  day?: number;
}

const MS_PER_DAY = 86_400_000;
// Anchor 2020-01-01 to 737300 (same magnitude as legacy year * 365) so existing saved timestamps stay compatible.
const ANCHOR_UTC_DAYS = Math.floor(Date.UTC(2020, 0, 1) / MS_PER_DAY);
const ANCHOR_GAME_DAYS = 2020 * 365;

/**
 * Exact Gregorian calendar day count (handles 28/29/30/31-day months and leap years).
 * Expects 0-indexed month (0 = Jan, 11 = Dec), matching JS Date and artist.currentMonth.
 */
export function toRealCalendarDays(d?: GameDateLike | null): number {
  if (!d) return 0;
  const year = Math.floor(Number(d.year) || 0);
  const rawMonth = Math.floor(Number(d.month) || 0);
  const month = Math.min(11, Math.max(0, rawMonth));
  const day = Math.max(1, Math.floor(Number(d.day) || 1));
  if (year <= 0) return 0;

  const utcDays = Math.floor(Date.UTC(year, month, day) / MS_PER_DAY);
  return ANCHOR_GAME_DAYS + (utcDays - ANCHOR_UTC_DAYS);
}

/**
 * Exact calendar days elapsed from `earlier` to `later`.
 */
export function diffRealCalendarDays(
  later?: GameDateLike | null,
  earlier?: GameDateLike | null
): number {
  return toRealCalendarDays(later) - toRealCalendarDays(earlier);
}

/**
 * Exact number of days in a given (year, 0-indexed month).
 */
export function getDaysInRealMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}
