/**
 * NIK string normalisation and display helpers.
 *
 * @packageDocumentation
 */

const SIXTEEN_DIGITS = /^\d{16}$/;

/**
 * Normalises raw NIK input for parsing:
 * removes whitespace, dashes and dots, upper-cases the remainder.
 * Character/length validation happens afterwards in the parser.
 */
export function normalizeNIK(input: string): string {
  return input.replace(/[\s.-]/g, '').toUpperCase();
}

/**
 * Formats a 16-digit NIK for display in groups of four:
 * `'3204010201900001'` → `'3204 0102 0190 0001'`.
 * Returns `null` when the input is not exactly 16 digits.
 */
export function formatNIK(nik: string): string | null {
  if (typeof nik !== 'string' || !SIXTEEN_DIGITS.test(nik)) return null;
  return `${nik.slice(0, 4)} ${nik.slice(4, 8)} ${nik.slice(8, 12)} ${nik.slice(12, 16)}`;
}
