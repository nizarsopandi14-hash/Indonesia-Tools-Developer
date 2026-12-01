import { describe, expect, it } from 'vitest';
import { getGender } from '../src';

/** All NIKs in this suite are synthetic — see tests/validate-nik.test.ts. */

describe('getGender — gender detection from the day part', () => {
  it('returns male for day parts 01-31', () => {
    expect(getGender('3204050201900001')).toBe('male'); // day part 02
    expect(getGender('3204053101900001')).toBe('male'); // day part 31
    expect(getGender('3204050101900001')).toBe('male'); // day part 01
  });

  it('returns female for day parts 41-71', () => {
    expect(getGender('3204054402920002')).toBe('female'); // day part 44 → day 4
    expect(getGender('3204054101900001')).toBe('female'); // day part 41 → day 1
    expect(getGender('3204057101900001')).toBe('female'); // day part 71 → day 31
  });

  it('returns null for day parts outside both ranges', () => {
    expect(getGender('3204053801900001')).toBeNull(); // 32-40: neither range
    expect(getGender('3204058001900001')).toBeNull(); // 72-99: neither range
    expect(getGender('3204050001900001')).toBeNull(); // 00: invalid day
  });

  it('returns null for malformed NIKs', () => {
    expect(getGender('320405020190000')).toBeNull(); // 15 digits
    expect(getGender('ABCDEFGHIJKLMNOP')).toBeNull(); // letters
    expect(getGender('')).toBeNull(); // empty
  });

  it('works without options (gender does not depend on dates or region data)', () => {
    expect(getGender('3171010101850003')).toBe('male');
    expect(getGender('3204054402920002')).toBe('female');
  });
});
