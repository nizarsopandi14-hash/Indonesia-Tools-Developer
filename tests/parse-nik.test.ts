import { describe, expect, it } from 'vitest';
import { parseNIK } from '../src';

/** All NIKs in this suite are synthetic — see tests/validate-nik.test.ts. */
const REFERENCE_DATE = new Date('2026-12-01');

describe('parseNIK — full parsing', () => {
  it('parses a male NIK into all components', () => {
    const parsed = parseNIK('3204050201900001', { referenceDate: REFERENCE_DATE });
    expect(parsed.valid).toBe(true);
    expect(parsed.nik).toBe('3204050201900001');
    expect(parsed.gender).toBe('male');
    expect(parsed.birthDate).toEqual({
      day: 2,
      month: 1,
      year: 1990,
      formatted: '1990-01-02',
      // yy=90 → 2000+90 = 2090 would be in the future, so the previous century wins.
      resolution: { rule: 'century-fallback', ambiguous: false },
    });
    expect(parsed.age).toEqual({
      years: 36,
      months: 10,
      days: 29,
      totalDays: 13482,
      formatted: '36 years, 10 months, 29 days',
    });
    expect(parsed.region?.province?.name).toBe('Jawa Barat');
    expect(parsed.region?.regency?.name).toBe('Bandung');
    expect(parsed.region?.district?.name).toBe('Cileunyi');
    expect(parsed.warnings).toEqual([]);
  });

  it('parses a female NIK (day part carries the +40 marker)', () => {
    const parsed = parseNIK('3204054402920002', { referenceDate: REFERENCE_DATE });
    expect(parsed.valid).toBe(true);
    expect(parsed.gender).toBe('female');
    expect(parsed.birthDate?.day).toBe(4);
    expect(parsed.birthDate?.month).toBe(2);
    expect(parsed.birthDate?.year).toBe(1992);
    expect(parsed.birthDate?.formatted).toBe('1992-02-04');
  });

  it('returns null fields and errors for a structurally invalid NIK', () => {
    const parsed = parseNIK('32040502019A0001', { referenceDate: REFERENCE_DATE });
    expect(parsed.valid).toBe(false);
    expect(parsed.birthDate).toBeNull();
    expect(parsed.age).toBeNull();
    expect(parsed.gender).toBeNull();
    expect(parsed.region).toBeNull();
    expect(parsed.errors.length).toBeGreaterThan(0);
  });

  it('keeps valid=true when only region warnings exist (non-strict by default)', () => {
    // Province 99 does not exist in the dataset.
    const parsed = parseNIK('9901010101900001', { referenceDate: REFERENCE_DATE });
    expect(parsed.valid).toBe(true);
    expect(parsed.birthDate?.year).toBe(1990);
    expect(parsed.region?.province).toBeNull();
    expect(parsed.region?.regency).toBeNull();
    expect(parsed.warnings.map((w) => w.code)).toEqual(['INVALID_REGION_CODE']);
    expect(parsed.errors).toEqual([]);
  });

  it('reports unknown kabupaten/kota codes as REGION_NOT_FOUND warnings', () => {
    // Province 32 is known, regency 3299 is not.
    const parsed = parseNIK('3299010101900001', { referenceDate: REFERENCE_DATE });
    expect(parsed.valid).toBe(true);
    expect(parsed.region?.province?.name).toBe('Jawa Barat');
    expect(parsed.region?.regency).toBeNull();
    expect(parsed.region?.district).toBeNull();
    expect(parsed.warnings.map((w) => w.code)).toEqual(['REGION_NOT_FOUND']);
  });

  it('reports unknown kecamatan codes as REGION_NOT_FOUND warnings but keeps higher levels', () => {
    // Regency 3204 (Bandung) is known, district 320499 is not.
    const parsed = parseNIK('3204990101900001', { referenceDate: REFERENCE_DATE });
    expect(parsed.valid).toBe(true);
    expect(parsed.region?.regency?.name).toBe('Bandung');
    expect(parsed.region?.district).toBeNull();
    expect(parsed.warnings.map((w) => w.code)).toEqual(['REGION_NOT_FOUND']);
  });

  it('turns unknown region codes into fatal errors with strictRegion: true', () => {
    const parsed = parseNIK('9901010101900001', {
      referenceDate: REFERENCE_DATE,
      strictRegion: true,
    });
    expect(parsed.valid).toBe(false);
    expect(parsed.errors.map((e) => e.code)).toEqual(['INVALID_REGION_CODE']);
    expect(parsed.warnings).toEqual([]);
  });

  it('resolves legacy pre-2022 codes and flags them', () => {
    // 9101/910101 = Kabupaten Merauke under the pre-2022 Papua numbering.
    const parsed = parseNIK('9101010201950004', { referenceDate: REFERENCE_DATE });
    expect(parsed.valid).toBe(true);
    expect(parsed.region?.province?.name).toBe('Papua');
    expect(parsed.region?.regency?.name).toBe('Merauke');
    expect(parsed.region?.regency?.legacy).toBe(true);
    expect(parsed.region?.district?.name).toBe('Merauke');
    expect(parsed.region?.district?.legacy).toBe(true);
    expect(parsed.birthDate?.formatted).toBe('1995-01-02');
  });

  it('resolves Jakarta kota administrasi codes', () => {
    const parsed = parseNIK('3171010101850003', { referenceDate: REFERENCE_DATE });
    expect(parsed.region?.province?.name).toBe('DKI Jakarta');
    expect(parsed.region?.regency?.name).toBe('Jakarta Pusat');
    expect(parsed.region?.regency?.type).toBe('Kota');
    expect(parsed.region?.district?.name).toBe('Gambir');
  });

  it('does not depend on the host time zone for the reference date', () => {
    const a = parseNIK('3204050201900001', { referenceDate: new Date('2026-12-01') });
    const b = parseNIK('3204050201900001', { referenceDate: new Date('2026-12-01T00:00:00Z') });
    expect(a.age?.totalDays).toBe(b.age?.totalDays);
    expect(a.birthDate?.formatted).toBe(b.birthDate?.formatted);
  });
});
