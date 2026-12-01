import type { RegionDatasetMetadata } from '../../types/region';

/**
 * Provenance of the bundled region dataset. Kept in code so it ships with the package
 * and can be inspected at runtime via `defaultRegionDataset.metadata`.
 */
export const REGION_METADATA: RegionDatasetMetadata = {
  source:
    'Kemendagri kependudukan administrative codes (Kepmendagri 2025 dataset), compiled ' +
    'from the MIT-licensed npm packages indonesia-nodejs v1.1.0 (current codes) and ' +
    'parsenik v1.0.3 (legacy pre-2022 Papua codes); cross-validated against ' +
    'kode-wilayah-id v1.2.0.',
  license: 'MIT (data compilations); codes themselves are public administrative data.',
  retrievedAt: '2026-12-01',
  counts: {
    provinces: 38,
    regencies: 540,
    districts: 7879,
  },
  notes: [
    'Codes are Kemendagri kependudukan codes — the numbering scheme used in NIK ' +
      '(PP = province, KK = kabupaten/kota, CC = kecamatan).',
    'Regencies/districts marked legacy:true carry pre-2022 kependudukan codes (old Papua ' +
      'numbering, e.g. 9101 Merauke) that are no longer assigned but still appear in NIKs ' +
      'issued before the 2022 Papua province split.',
    'Names were lightly normalised: case (title case) and spelling variants across ' +
      'sources (e.g. "Labuhan Haji" vs "Labuhanhaji"). Codes were never modified.',
    'Snapshot caveat: administrative units created after the dataset snapshot (and the ' +
      'very old pre-e-KTP Jakarta regency codes 3102-3105) may be absent. An unknown ' +
      'region code is reported as a warning, never as proof that a NIK is fake.',
    'Village/desa level is intentionally out of scope: NIK region codes stop at kecamatan.',
  ],
};
