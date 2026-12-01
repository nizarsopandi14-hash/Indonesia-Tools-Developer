import { describe, expect, it } from 'vitest';
import { getAge } from '../src';

/** All NIKs in this suite are synthetic — see tests/validate-nik.test.ts. */

describe('getAge — calendar-accurate age', () => {
  it('computes years, months, days and totalDays against an explicit reference date', () => {
    // Birth date 1990-01-02; reference 2026-12-01.
    const age = getAge('3204050201900001', { referenceDate: new Date('2026-12-01') });
    expect(age).toEqual({
      years: 36,
      months: 10,
      days: 29,
      totalDays: 13482,
      formatted: '36 years, 10 months, 29 days',
    });
  });

  it('returns zeros for a birth date equal to the reference date', () => {
    // day part 01, month 12, yy 26 → birth 2026-12-01 = the reference date.
    const age = getAge('3204050112260001', { referenceDate: new Date('2026-12-01') });
    expect(age).toEqual({
      years: 0,
      months: 0,
      days: 0,
      totalDays: 0,
      formatted: '0 years, 0 months, 0 days',
    });
  });

  it('clamps month boundaries to the end of short months (Jan 31 → Mar 1 = 1 month 1 day)', () => {
    // NIK with day part 31 (male), month 01, yy 90 → birth 1990-01-31.
    const age = getAge('3204053101900001', { referenceDate: new Date('2026-03-01') });
    expect(age?.years).toBe(36);
    expect(age?.months).toBe(1);
    expect(age?.days).toBe(1);
  });

  it('handles leap-day birthdays', () => {
    const age = getAge('3204052902040001', { referenceDate: new Date('2026-12-01') });
    expect(age?.years).toBe(22);
    expect(age?.months).toBe(9);
    expect(age?.days).toBe(2);
    expect(age?.totalDays).toBe(8311);
  });

  it('returns null when the birth date could not be determined', () => {
    expect(getAge('3204053002040001', { referenceDate: new Date('2026-12-01') })).toBeNull();
    expect(getAge('320405020190000', { referenceDate: new Date('2026-12-01') })).toBeNull();
  });

  it('is deterministic: the same inputs always produce the same age', () => {
    const a = getAge('3204050201900001', { referenceDate: new Date('2026-12-01') });
    const b = getAge('3204050201900001', { referenceDate: new Date('2026-12-01') });
    expect(a).toEqual(b);
  });
});
