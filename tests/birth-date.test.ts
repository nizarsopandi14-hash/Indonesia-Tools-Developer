import { describe, expect, it } from 'vitest';
import { getBirthDate, resolveBirthYear } from '../src';

/** All NIKs in this suite are synthetic — see tests/validate-nik.test.ts. */
const REFERENCE_DATE = new Date('2026-12-01');

describe('getBirthDate — date extraction', () => {
  it('extracts the male birth date', () => {
    const birth = getBirthDate('3204050201900001', { referenceDate: REFERENCE_DATE });
    expect(birth).toEqual({
      day: 2,
      month: 1,
      year: 1990,
      formatted: '1990-01-02',
      // yy=90 → 2000+90 = 2090 would be future; the previous century is used.
      resolution: { rule: 'century-fallback', ambiguous: false },
    });
  });

  it('removes the +40 female day marker', () => {
    const birth = getBirthDate('3204054402920002', { referenceDate: REFERENCE_DATE });
    expect(birth?.day).toBe(4);
    expect(birth?.month).toBe(2);
    expect(birth?.year).toBe(1992);
  });

  it('returns null for structurally invalid NIKs', () => {
    expect(getBirthDate('320405020190000', { referenceDate: REFERENCE_DATE })).toBeNull();
    expect(getBirthDate('not-a-nik', { referenceDate: REFERENCE_DATE })).toBeNull();
    expect(getBirthDate('', { referenceDate: REFERENCE_DATE })).toBeNull();
  });

  it('rejects day component 00 (INVALID_DAY)', () => {
    const birth = getBirthDate('3204050001900001', { referenceDate: REFERENCE_DATE });
    expect(birth).toBeNull();
  });

  it('rejects month component 00 and 13 (INVALID_MONTH)', () => {
    expect(getBirthDate('3204050200900001', { referenceDate: REFERENCE_DATE })).toBeNull();
    expect(getBirthDate('3204050213900001', { referenceDate: REFERENCE_DATE })).toBeNull();
  });

  it('rejects day parts outside both gender ranges (INVALID_GENDER_DATE)', () => {
    // 32-40 and 72-99 encode neither a valid male nor female day.
    expect(getBirthDate('3204053801900001', { referenceDate: REFERENCE_DATE })).toBeNull();
    expect(getBirthDate('3204058001900001', { referenceDate: REFERENCE_DATE })).toBeNull();
  });

  it('rejects impossible calendar dates (INVALID_BIRTH_DATE)', () => {
    // 30 February 2004, 31 April, 29 February 2023 (non-leap).
    expect(getBirthDate('3204053002040001', { referenceDate: REFERENCE_DATE })).toBeNull();
    expect(getBirthDate('3204053104009001', { referenceDate: REFERENCE_DATE })).toBeNull();
    expect(getBirthDate('3204052902230001', { referenceDate: REFERENCE_DATE })).toBeNull();
  });

  it('accepts 29 February in leap years', () => {
    const birth = getBirthDate('3204052902040001', { referenceDate: REFERENCE_DATE });
    expect(birth?.formatted).toBe('2004-02-29');
    // Female leap-day: 29 + 40 = 69.
    const female = getBirthDate('3204056902040001', { referenceDate: REFERENCE_DATE });
    expect(female?.formatted).toBe('2004-02-29');
    expect(female?.day).toBe(29);
  });
});

describe('century resolution of the two-digit birth year', () => {
  it('falls back to the previous century when the current one is implausible (yy=99)', () => {
    const birth = getBirthDate('3204050101990001', { referenceDate: REFERENCE_DATE });
    expect(birth?.year).toBe(1999);
    expect(birth?.resolution.rule).toBe('century-fallback');
    expect(birth?.resolution.ambiguous).toBe(false);
  });

  it('prefers the current century for plausible recent years (yy=04 → 2004)', () => {
    const birth = getBirthDate('3204052902040001', { referenceDate: REFERENCE_DATE });
    expect(birth?.year).toBe(2004);
    expect(birth?.resolution.rule).toBe('century-preferred');
    expect(birth?.resolution.ambiguous).toBe(false);
  });

  it('applies an explicit yearPivot deterministically', () => {
    const pivot = { referenceDate: REFERENCE_DATE, yearPivot: 50 };
    const low = getBirthDate('3204050101100001', pivot); // yy=10
    const high = getBirthDate('3204050101600001', pivot); // yy=60
    expect(low?.year).toBe(2010);
    expect(low?.resolution).toEqual({ rule: 'year-pivot', yearPivot: 50, ambiguous: true });
    expect(high?.year).toBe(1960);
    expect(high?.resolution.rule).toBe('year-pivot');
  });

  it('errors on a future birth date when an explicit pivot forces it (INVALID_YEAR)', () => {
    const birth = getBirthDate('3204050101300001', {
      referenceDate: REFERENCE_DATE,
      yearPivot: 99,
    });
    // yearPivot=99 → yy=30 resolves to 2030, which is after the reference date.
    expect(birth).toBeNull();
  });

  it('flags ambiguity when both centuries are plausible (yy=26)', () => {
    const birth = getBirthDate('3204050101260001', { referenceDate: REFERENCE_DATE });
    // 2026 (newborn) and 1926 (age 100) are both plausible.
    expect(birth?.year).toBe(2026);
    expect(birth?.resolution.ambiguous).toBe(true);
    expect(birth?.resolution.rule).toBe('century-preferred');
  });

  it('resolveBirthYear exposes the rule set used', () => {
    // yy=90: 2000+90 = 2090 is future → previous century via fallback.
    expect(resolveBirthYear(90, 2026, 120).resolution.rule).toBe('century-fallback');
    expect(resolveBirthYear(99, 2026, 120).resolution.rule).toBe('century-fallback');
    // yy=10: 2010 is plausible in the current century.
    expect(resolveBirthYear(10, 2026, 120).resolution.rule).toBe('century-preferred');
    const pivoted = resolveBirthYear(10, 2026, 120, 50);
    expect(pivoted.resolution.rule).toBe('year-pivot');
    expect(pivoted.year).toBe(2010);
  });
});
