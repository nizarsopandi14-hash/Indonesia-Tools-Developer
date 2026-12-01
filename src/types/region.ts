/**
 * Public types describing Indonesian administrative regions.
 *
 * The numbering scheme used here is the Kemendagri *kependudukan* (population
 * administration) coding system — the same scheme encoded in the first six
 * digits of a NIK: `PP KK CC` (province, kabupaten/kota, kecamatan).
 *
 * @packageDocumentation
 */

/** Kabupaten (regency) or Kota (city). */
export type RegencyType = 'Kabupaten' | 'Kota';

/** A province record, keyed by its two-digit kependudukan code. */
export interface ProvinceInfo {
  /** Two-digit province code, e.g. `'32'` for Jawa Barat. */
  code: string;
  /** Province name, e.g. `'Jawa Barat'`. */
  name: string;
}

/** A kabupaten/kota (regency/city) record, keyed by its four-digit code. */
export interface RegencyInfo {
  /** Four-digit regency code (province code + local suffix), e.g. `'3273'`. */
  code: string;
  /** Regency name without the "Kabupaten"/"Kota" prefix, e.g. `'Bandung'`. */
  name: string;
  /** Whether this entry is a kabupaten or a kota. */
  type: RegencyType;
  /**
   * `true` when the code is a legacy pre-2022 kependudukan code that is no longer
   * assigned to a new NIK but still appears in NIKs issued before a regional split.
   */
  legacy?: boolean;
}

/** A kecamatan (district) record, keyed by its six-digit code. */
export interface DistrictInfo {
  /** Six-digit district code (regency code + local suffix), e.g. `'320401'`. */
  code: string;
  /** District name, e.g. `'Baleendah'`. */
  name: string;
  /** `true` for legacy pre-2022 codes (see {@link RegencyInfo.legacy}). */
  legacy?: boolean;
}

/**
 * Region information resolved from the six leading digits of a NIK.
 *
 * Every level is resolved independently: when only the province part of a code
 * is known to the active dataset, `regency` and `district` are `null` while the
 * known levels are still filled in. An unknown code is never treated as proof
 * that the NIK itself is fake — see the `REGION_NOT_FOUND` warning.
 */
export interface RegionInfo {
  /** The six-digit region part of the NIK (`PP KK CC`). */
  code: string;
  province: ProvinceInfo | null;
  regency: RegencyInfo | null;
  district: DistrictInfo | null;
}

/**
 * Provenance and coverage information of a region dataset. Ship this with any
 * custom dataset so downstream users can audit where the data came from.
 */
export interface RegionDatasetMetadata {
  /** Human-readable description of where the data was compiled from. */
  source: string;
  /** License under which the compiled data is redistributed. */
  license: string;
  /** ISO-8601 date (YYYY-MM-DD) on which the snapshot was retrieved. */
  retrievedAt: string;
  /** Number of records per level. */
  counts: {
    provinces: number;
    regencies: number;
    districts: number;
  };
  /** Caveats: normalisations applied, coverage gaps, snapshot limitations. */
  notes: string[];
}

/**
 * A region dataset used to resolve NIK region codes.
 *
 * {@link defaultRegionDataset} is bundled with the package; supply your own via
 * `options.regionDataset` (build one with {@link createRegionDataset}) to add
 * newer administrative units or to restrict/extend coverage.
 */
export interface RegionDataset {
  metadata: RegionDatasetMetadata;
  provinces: ProvinceInfo[];
  regencies: RegencyInfo[];
  districts: DistrictInfo[];
}

/**
 * Records to merge over {@link defaultRegionDataset} when building a custom
 * dataset with {@link createRegionDataset}. Entries whose code already exists
 * replace the built-in record; new codes are appended.
 */
export interface RegionDatasetOverrides {
  provinces?: ProvinceInfo[];
  regencies?: RegencyInfo[];
  districts?: DistrictInfo[];
  /** Replaces fields of the bundled metadata. */
  metadata?: Partial<RegionDatasetMetadata>;
}
