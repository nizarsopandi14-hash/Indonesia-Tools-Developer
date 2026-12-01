import { describe, expect, it } from 'vitest';
import {
  createRegionDataset,
  defaultRegionDataset,
  getRegion,
  getRegionByCode,
  parseNIK,
  type ProvinceInfo,
  type RegionDataset,
} from '../src';

/** All NIKs in this suite are synthetic — see tests/validate-nik.test.ts. */
const REFERENCE_DATE = new Date('2026-12-01');

describe('defaultRegionDataset — bundled data', () => {
  it('covers all 38 provinces including the 2022 Papua split', () => {
    const codes = defaultRegionDataset.provinces.map((p) => p.code).sort();
    expect(defaultRegionDataset.provinces).toHaveLength(38);
    for (const expected of ['91', '92', '93', '94', '95', '96']) {
      expect(codes).toContain(expected);
    }
    const byCode = new Map(defaultRegionDataset.provinces.map((p) => [p.code, p.name]));
    expect(byCode.get('91')).toBe('Papua');
    expect(byCode.get('92')).toBe('Papua Barat');
    expect(byCode.get('93')).toBe('Papua Selatan');
    expect(byCode.get('94')).toBe('Papua Tengah');
    expect(byCode.get('95')).toBe('Papua Pegunungan');
    expect(byCode.get('96')).toBe('Papua Barat Daya');
  });

  it('includes legacy pre-2022 Papua codes flagged as legacy', () => {
    const legacyRegency = defaultRegionDataset.regencies.find((r) => r.code === '9101');
    expect(legacyRegency?.name).toBe('Merauke');
    expect(legacyRegency?.legacy).toBe(true);
  });

  it('ships provenance metadata with counts and snapshot caveats', () => {
    const meta = defaultRegionDataset.metadata;
    expect(meta.retrievedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(meta.counts).toEqual({ provinces: 38, regencies: 540, districts: 7879 });
    expect(meta.source).toContain('Kemendagri');
    expect(meta.notes.length).toBeGreaterThan(0);
    expect(meta.notes.join(' ')).toContain('proof that a NIK is fake');
  });
});

describe('getRegion — NIK region resolution', () => {
  it('resolves province, kabupaten/kota and kecamatan in one call', () => {
    const region = getRegion('3204050201900001');
    expect(region?.code).toBe('320405');
    expect(region?.province).toEqual({ code: '32', name: 'Jawa Barat' });
    expect(region?.regency).toEqual({ code: '3204', name: 'Bandung', type: 'Kabupaten' });
    expect(region?.district).toEqual({ code: '320405', name: 'Cileunyi' });
  });

  it('returns null only for structural failures', () => {
    expect(getRegion('320405020190000')).toBeNull();
    expect(getRegion('ABCDEFGHIJKLMNOP')).toBeNull();
  });
});

describe('getRegionByCode — standalone code lookup', () => {
  it('accepts 2-digit (province), 4-digit (regency) and 6-digit (district) codes', () => {
    const province = getRegionByCode('32');
    expect(province?.province?.name).toBe('Jawa Barat');
    expect(province?.regency).toBeNull();

    const regency = getRegionByCode('3204');
    expect(regency?.province?.name).toBe('Jawa Barat');
    expect(regency?.regency?.name).toBe('Bandung');
    expect(regency?.district).toBeNull();

    const district = getRegionByCode('320405');
    expect(district?.regency?.name).toBe('Bandung');
    expect(district?.district?.name).toBe('Cileunyi');
  });

  it('returns null for unknown codes and invalid shapes instead of throwing', () => {
    expect(getRegionByCode('99')).toBeNull();
    expect(getRegionByCode('320499')).toBeNull();
    expect(getRegionByCode('32040')).toBeNull(); // 5 digits: not a valid granularity
    expect(getRegionByCode('AB')).toBeNull();
    expect(getRegionByCode('')).toBeNull();
  });

  it('throws NIKError for non-string codes (programmatic misuse)', () => {
    expect(() => getRegionByCode(3204 as unknown as string)).toThrowError();
  });

  it('resolves legacy codes with the legacy flag', () => {
    const region = getRegionByCode('910101');
    expect(region?.regency?.name).toBe('Merauke');
    expect(region?.regency?.legacy).toBe(true);
    expect(region?.district?.name).toBe('Merauke');
  });
});

describe('custom datasets', () => {
  it('createRegionDataset patches records over the bundled dataset', () => {
    const dataset = createRegionDataset({
      districts: [{ code: '320499', name: 'Kecamatan Baru' }],
      provinces: [{ code: '32', name: 'Jawa Barat (renamed)' }],
    });

    const added = getRegionByCode('320499', dataset);
    expect(added?.district?.name).toBe('Kecamatan Baru');
    expect(added?.regency?.name).toBe('Bandung');

    const renamed = getRegionByCode('320405', dataset);
    expect(renamed?.province?.name).toBe('Jawa Barat (renamed)');
    expect(renamed?.regency?.name).toBe('Bandung');

    expect(dataset.metadata.counts.districts).toBe(defaultRegionDataset.metadata.counts.districts + 1);
  });

  it('accepts a fully custom dataset and works end-to-end with parseNIK', () => {
    const custom: RegionDataset = {
      metadata: {
        source: 'unit-test fixture',
        license: 'MIT',
        retrievedAt: '2026-12-01',
        counts: { provinces: 1, regencies: 1, districts: 1 },
        notes: ['Minimal fixture for tests.'],
      },
      provinces: [{ code: '81', name: 'Provinsi Uji' }],
      regencies: [{ code: '8101', name: 'Kabupaten Uji', type: 'Kabupaten' }],
      districts: [{ code: '810101', name: 'Kecamatan Uji' }],
    };
    const parsed = parseNIK('8101010101800001', { referenceDate: REFERENCE_DATE, regionDataset: custom });
    expect(parsed.valid).toBe(true);
    expect(parsed.region?.province?.name).toBe('Provinsi Uji');
    expect(parsed.region?.regency?.name).toBe('Kabupaten Uji');
    expect(parsed.region?.district?.name).toBe('Kecamatan Uji');
  });

  it('strictRegion becomes fatal against a restricted custom dataset', () => {
    const custom: RegionDataset = {
      metadata: defaultRegionDataset.metadata,
      provinces: [{ code: '81', name: 'Provinsi Uji' }],
      regencies: [{ code: '8101', name: 'Kabupaten Uji', type: 'Kabupaten' }],
      districts: [{ code: '810101', name: 'Kecamatan Uji' }],
    };
    const parsed = parseNIK('3204050201900001', {
      referenceDate: REFERENCE_DATE,
      regionDataset: custom,
      strictRegion: true,
    });
    expect(parsed.valid).toBe(false);
    expect(parsed.errors.map((e) => e.code)).toEqual(['INVALID_REGION_CODE']);
  });

  it('rejects malformed custom datasets with a clear error', () => {
    expect(() =>
      createRegionDataset({
        // Runtime-validated: a province code must be 2 digits, '3204' is 4.
        provinces: [{ code: '3204', name: 'Wrong level' } as unknown as ProvinceInfo],
      }),
    ).toThrowError();
    expect(() =>
      createRegionDataset({
        regencies: [{ code: '8101', name: 'Kabupaten Uji', type: 'Kabupaten' }],
      }),
    ).not.toThrowError();
  });
});
