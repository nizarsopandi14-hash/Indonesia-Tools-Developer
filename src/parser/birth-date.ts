/**
 * Birth-date extraction from a NIK and two-digit-year century resolution.
 *
 * @packageDocumentation
 */

import type { BirthDateInfo, YearResolution } from '../types/nik';
import type { NIKParserOptions } from '../types/options';
import { analyzeNIK } from './analyze';

/**
 * Expands the two-digit birth year into a full year.
 *
 * Rules (in order):
 * 1. `yearPivot` given → `YY <= yearPivot ? 2000 + YY : 1900 + YY` (deterministic).
 * 2. Otherwise prefer `2000 + YY`; if that birth date would be in the future
 *    or older than `maxAge`, use `1900 + YY` when plausible.
 * 3. If neither century is plausible, keep `2000 + YY` and flag ambiguous.
 *
 * `ambiguous` is `true` whenever the *other* century would also produce a
 * plausible age (0..maxAge). The real century cannot be derived from a NIK
 * alone — callers get the warning `AMBIGUOUS_BIRTH_YEAR` in that case.
 */
export function resolveBirthYear(
  yy: number,
  refYear: number,
  maxAge: number,
  yearPivot?: number,
): { year: number; resolution: YearResolution } {
  const plausible = (year: number): boolean => year <= refYear && refYear - year <= maxAge;

  if (yearPivot !== undefined) {
    const year = yy <= yearPivot ? 2000 + yy : 1900 + yy;
    const alt = year >= 2000 ? year - 100 : year + 100;
    return { year, resolution: { rule: 'year-pivot', yearPivot, ambiguous: plausible(alt) } };
  }

  const currentCentury = 2000 + yy;
  const previousCentury = 1900 + yy;
  if (plausible(currentCentury)) {
    return {
      year: currentCentury,
      resolution: { rule: 'century-preferred', ambiguous: plausible(previousCentury) },
    };
  }
  if (plausible(previousCentury)) {
    return {
      year: previousCentury,
      resolution: { rule: 'century-fallback', ambiguous: plausible(currentCentury) },
    };
  }
  return { year: currentCentury, resolution: { rule: 'century-preferred', ambiguous: true } };
}

/**
 * Extracts the birth date encoded in a NIK.
 *
 * Returns `null` when the NIK is structurally invalid or the date components
 * cannot form a valid calendar date (see `validateNIK` / `parseNIK` for the
 * detailed error codes). The +40 female day marker is removed automatically.
 *
 * @param nik - 16-digit NIK; whitespace and dashes are tolerated.
 * @param options - See {@link NIKParserOptions}.
 */
export function getBirthDate(nik: unknown, options?: NIKParserOptions): BirthDateInfo | null {
  return analyzeNIK(nik, options).birthDate;
}
