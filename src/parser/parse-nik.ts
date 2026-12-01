/**
 * Full structured parsing of a NIK.
 *
 * @packageDocumentation
 */

import { analyzeNIK, assembleIssues } from './analyze';
import type { ParsedNIK } from '../types/nik';
import type { NIKParserOptions } from '../types/options';

/**
 * Parses a NIK into its structured parts: birth date, age, gender, and region.
 *
 * - `valid` is `true` exactly when `errors` is empty; `warnings[]` never
 *   affects validity.
 * - Fields that could not be determined are `null`, never guessed: e.g. an
 *   invalid birth date yields `birthDate: null`, `age: null`.
 * - Region information is resolved independently per level: an unknown
 *   kecamatan still returns the known province/kabupaten levels.
 * - An unknown region code produces a warning by default
 *   (`strictRegion: true` turns it into an error) — it is not proof that the
 *   NIK is fake.
 *
 * @param nik - 16-digit NIK; whitespace and dashes are tolerated.
 * @param options - See {@link NIKParserOptions}.
 *
 * @example
 * ```ts
 * const parsed = parseNIK('3204010201900001', { referenceDate: new Date('2026-12-01') });
 * console.log(parsed.birthDate?.formatted); // '1990-01-02'
 * console.log(parsed.gender);               // 'male'
 * ```
 */
export function parseNIK(nik: unknown, options?: NIKParserOptions): ParsedNIK {
  const analysis = analyzeNIK(nik, options);
  const { errors, warnings } = assembleIssues(analysis, options?.strictRegion === true);
  return {
    valid: errors.length === 0,
    nik: analysis.nik,
    birthDate: analysis.birthDate,
    age: analysis.age,
    gender: analysis.gender,
    region: analysis.region,
    errors,
    warnings,
  };
}
