/**
 * indo-id-parser — parse, validate, and extract structured information from
 * Indonesian NIK (Nomor Induk Kependudukan) numbers.
 *
 * Everything works offline with zero dependencies. Region data is bundled;
 * the library never calls an API and never logs or stores the NIK.
 *
 * **Important:** this library performs *offline structural and region-code
 * analysis only*. It cannot verify that a NIK actually exists in the official
 * Dukcapil database — no offline tool can.
 *
 * @example
 * ```ts
 * import { parseNIK } from 'indo-id-parser';
 *
 * const parsed = parseNIK('3204010201900001', { referenceDate: new Date('2026-12-01') });
 * console.log(parsed.birthDate?.formatted); // '1990-01-02'
 * console.log(parsed.gender);               // 'male'
 * ```
 *
 * @packageDocumentation
 */

// Public API — 8 functions
export { validateNIK, isValidNIK } from './parser/validate-nik';
export { parseNIK } from './parser/parse-nik';
export { getBirthDate, resolveBirthYear } from './parser/birth-date';
export { getAge } from './parser/age';
export { getGender } from './parser/gender';
export { getRegion, getRegionByCode } from './parser/region';

// Errors
export { NIKError, issue } from './errors/nik-error';
export type { NIKErrorCode, NIKIssue, NIKIssueField } from './errors/nik-error';

// Types
export type {
  AgeInfo,
  BirthDateInfo,
  Gender,
  NIKValidationResult,
  ParsedNIK,
  YearResolution,
  YearResolutionRule,
} from './types/nik';
export { DEFAULT_MAX_AGE } from './types/options';
export type { NIKParserOptions } from './types/options';
export type {
  DistrictInfo,
  ProvinceInfo,
  RegionDataset,
  RegionDatasetMetadata,
  RegionDatasetOverrides,
  RegionInfo,
  RegencyInfo,
  RegencyType,
} from './types/region';

// Region data
export {
  createRegionDataset,
  defaultRegionDataset,
  DISTRICT_ROWS,
  PROVINCE_ENTRIES,
  REGENCY_ENTRIES,
  REGENCY_ROWS,
  REGION_METADATA,
} from './data/regions';

// Utilities
export { formatNIK, normalizeNIK } from './utils/format';
