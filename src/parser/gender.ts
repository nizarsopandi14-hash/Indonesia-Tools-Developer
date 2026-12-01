/**
 * Gender detection from the NIK day component.
 *
 * @packageDocumentation
 */

import type { Gender } from '../types/nik';
import { analyzeNIK } from './analyze';

/**
 * Detects the gender encoded in the NIK birth-date component.
 *
 * Convention used by Dukcapil: the day part is `01-31` for male and `41-71`
 * for female (real day = day part − 40). Returns `null` for any other value
 * (e.g. 32-40 or 72-99), for structural failures, or for non-string input
 * handling via `parseNIK` — this function itself returns `null` instead of
 * throwing for malformed *values*.
 *
 * @param nik - 16-digit NIK; whitespace and dashes are tolerated.
 *
 * @example
 * ```ts
 * getGender('3204010201900001'); // 'male'
 * getGender('3204014402920003'); // 'female' (day part 44 → day 4)
 * ```
 */
export function getGender(nik: unknown): Gender | null {
  return analyzeNIK(nik).gender;
}
