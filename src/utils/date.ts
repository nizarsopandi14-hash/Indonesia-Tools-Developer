/**
 * Pure calendar-date helpers.
 *
 * All functions work on plain `{ year, month, day }` objects and integer day
 * numbers (days since the Unix epoch) instead of `Date` instances. This avoids
 * time-zone drift entirely: a NIK encodes a calendar date, and both the birth
 * date and the reference date are compared in that space.
 *
 * @packageDocumentation
 */

/** A plain calendar date. `month` is 1-12, `day` is 1-31. */
export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

const MS_PER_DAY = 86_400_000;

/** Returns `true` for Gregorian leap years. */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Number of days in a month. `month` must be 1-12; invalid months yield 31. */
export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

/** Zero-pads a number to two digits. */
export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Formats a calendar date as an ISO-8601 calendar date (`YYYY-MM-DD`). */
export function toISODate(date: CalendarDate): string {
  return `${date.year}-${pad2(date.month)}-${pad2(date.day)}`;
}

/**
 * Converts a calendar date to a whole day number (days since 1970-01-01,
 * negative before it). Computed via UTC so the result is time-zone independent.
 */
export function serialDay(date: CalendarDate): number {
  return Math.floor(Date.UTC(date.year, date.month - 1, date.day) / MS_PER_DAY);
}

/** Extracts the UTC calendar parts of a `Date`. */
export function dateToCalendar(date: Date): CalendarDate {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

/** Returns `true` when the date is a real calendar date (e.g. not 30 February). */
export function isValidCalendarDate(date: CalendarDate): boolean {
  if (!Number.isInteger(date.year) || !Number.isInteger(date.month) || !Number.isInteger(date.day)) {
    return false;
  }
  if (date.month < 1 || date.month > 12) return false;
  return date.day >= 1 && date.day <= daysInMonth(date.year, date.month);
}

/**
 * Calendar age between two dates, in completed years / whole months / days.
 *
 * Convention: month boundaries are clamped to the end of short months
 * (1990-01-31 + 1 month = 1990-02-28 in a non-leap year). Returns `null` when
 * the reference date is before the birth date.
 */
export function calendarAge(
  birth: CalendarDate,
  ref: CalendarDate,
): { years: number; months: number; days: number; totalDays: number } | null {
  const birthSerial = serialDay(birth);
  const refSerial = serialDay(ref);
  if (refSerial < birthSerial) return null;

  // Anchor = birth date shifted by `totalMonths` months, with the day clamped
  // to the length of the anchor month. Anchor serial numbers are pure UTC math.
  let totalMonths = (ref.year - birth.year) * 12 + (ref.month - birth.month);
  const anchorSerial = (months: number): number => {
    const year = birth.year + Math.floor((birth.month - 1 + months) / 12);
    const month = ((((birth.month - 1 + months) % 12) + 12) % 12) + 1;
    const day = Math.min(birth.day, daysInMonth(year, month));
    return serialDay({ year, month, day });
  };
  if (refSerial < anchorSerial(totalMonths)) totalMonths -= 1;

  const days = refSerial - anchorSerial(totalMonths);
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days,
    totalDays: refSerial - birthSerial,
  };
}
