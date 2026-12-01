import { describe, expect, it } from 'vitest';
import { isValidNIK, validateNIK } from '../src';

/**
 * All NIKs used in this suite are synthetic. They follow the documented NIK
 * structure and reference real administrative codes from the bundled dataset,
 * but they are not issued numbers and do not belong to any real person.
 */

const REFERENCE_DATE = new Date('2026-12-01');

describe('validateNIK — structural validation', () => {
  it('accepts a structurally valid synthetic male NIK', () => {
    const result = validateNIK('3204050201900001', { referenceDate: REFERENCE_DATE });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.nik).toBe('3204050201900001');
  });

  it('normalises spaces and dashes before validating', () => {
    const spaced = validateNIK('3204 0502 0190 0001', { referenceDate: REFERENCE_DATE });
    const dashed = validateNIK('3204-0502-0190-0001', { referenceDate: REFERENCE_DATE });
    expect(spaced.valid).toBe(true);
    expect(dashed.valid).toBe(true);
    expect(spaced.nik).toBe('3204050201900001');
    expect(dashed.nik).toBe('3204050201900001');
  });

  it('rejects NIKs that are too short or too long (INVALID_LENGTH)', () => {
    const short = validateNIK('320405020190000', { referenceDate: REFERENCE_DATE });
    const long = validateNIK('32040502019000010', { referenceDate: REFERENCE_DATE });
    const empty = validateNIK('', { referenceDate: REFERENCE_DATE });
    expect(short.valid).toBe(false);
    expect(short.errors.map((e) => e.code)).toEqual(['INVALID_LENGTH']);
    expect(long.errors.map((e) => e.code)).toEqual(['INVALID_LENGTH']);
    expect(empty.errors.map((e) => e.code)).toEqual(['INVALID_LENGTH']);
  });

  it('rejects non-digit characters (INVALID_CHARACTERS)', () => {
    const result = validateNIK('32040502019A0001', { referenceDate: REFERENCE_DATE });
    expect(result.valid).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('INVALID_CHARACTERS');
  });

  it('can report length and character problems together', () => {
    const result = validateNIK('32A4', { referenceDate: REFERENCE_DATE });
    expect(result.valid).toBe(false);
    const codes = result.errors.map((e) => e.code).sort();
    expect(codes).toEqual(['INVALID_CHARACTERS', 'INVALID_LENGTH']);
  });

  it('throws NIKError for non-string input (programmatic misuse)', () => {
    expect(() => validateNIK(3204050201900001 as unknown as string)).toThrowError();
  });

  it('isValidNIK mirrors validateNIK().valid', () => {
    expect(isValidNIK('3204050201900001', { referenceDate: REFERENCE_DATE })).toBe(true);
    expect(isValidNIK('320405020190000', { referenceDate: REFERENCE_DATE })).toBe(false);
    expect(isValidNIK('3204053801900001', { referenceDate: REFERENCE_DATE })).toBe(false);
  });
});
