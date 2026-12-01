/**
 * Structural + region validation of a NIK.
 *
 * @packageDocumentation
 */

import { analyzeNIK, assembleIssues } from './analyze';
import type { NIKValidationResult } from '../types/nik';
import type { NIKParserOptions } from '../types/options';

/**
 * Validates a NIK and returns its structured errors and warnings.
 *
 * Two independent layers are reported:
 * - **Structural validation** (always): 16 digits, valid gender-encoded birth
 *   date, plausible birth year. Fatal problems go to `errors[]`.
 * - **Region validation** (dataset lookup): by default a code missing from the
 *   active dataset only produces a *warning*, because an unknown region code is
 *   not proof that a NIK is fake. With `strictRegion: true` it becomes fatal.
 *
 * @param nik - 16-digit NIK; whitespace and dashes are tolerated.
 * @param options - See {@link NIKParserOptions}.
 *
 * @example
 * ```ts
 * const { valid, errors } = validateNIK('3204010201900001');
 * if (!valid) console.log(errors.map((e) => e.code));
 * ```
 */
export function validateNIK(nik: unknown, options?: NIKParserOptions): NIKValidationResult {
  const analysis = analyzeNIK(nik, options);
  const { errors, warnings } = assembleIssues(analysis, options?.strictRegion === true);
  return { valid: errors.length === 0, nik: analysis.nik, errors, warnings };
}

/**
 * Returns `true` when {@link validateNIK} reports no fatal errors.
 *
 * By default this is **structural validation only**: 16 digits with a valid
 * gender-encoded birth date and a plausible birth year. Region codes are not
 * required to be in the dataset — an unknown region produces only a warning,
 * because an unknown region code is not proof that a NIK is fake. Pass
 * `strictRegion: true` (with a dataset) to require known region codes too.
 *
 * @param nik - 16-digit NIK; whitespace and dashes are tolerated.
 * @param options - See {@link NIKParserOptions}.
 *
 * @example
 * ```ts
 * isValidNIK('3204010201900001'); // true
 * isValidNIK('32040102019000');   // false (15 digits)
 * ```
 */
export function isValidNIK(nik: unknown, options?: NIKParserOptions): boolean {
  return validateNIK(nik, options).valid;
}
