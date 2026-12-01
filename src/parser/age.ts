/**
 * Age calculation from the birth date encoded in a NIK.
 *
 * @packageDocumentation
 */

import type { NIKParserOptions } from '../types/options';
import type { AgeInfo } from '../types/nik';
import { analyzeNIK } from './analyze';

/**
 * Computes the age at the reference date from the birth date encoded in a NIK.
 *
 * Returns `null` when the NIK is structurally invalid or the birth date could
 * not be determined. The age is calendar-accurate (completed years, whole
 * months, remaining days) and independent of the host time zone: both the
 * birth date and `options.referenceDate` are handled as UTC calendar dates.
 *
 * @param nik - 16-digit NIK; whitespace and dashes are tolerated.
 * @param options - See {@link NIKParserOptions}; `referenceDate` defaults to now.
 *
 * @example
 * ```ts
 * const age = getAge('3204010201900001', { referenceDate: new Date('2026-12-01') });
 * console.log(age?.years); // 36
 * ```
 */
export function getAge(nik: unknown, options?: NIKParserOptions): AgeInfo | null {
  return analyzeNIK(nik, options).age;
}
