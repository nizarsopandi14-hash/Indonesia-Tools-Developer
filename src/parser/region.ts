/**
 * Region mapping: NIK prefix → province / kabupaten-kota / kecamatan.
 *
 * @packageDocumentation
 */

import { defaultRegionDataset, getRegionIndex } from '../data/regions';
import { NIKError } from '../errors/nik-error';
import type { NIKParserOptions } from '../types/options';
import type { RegionDataset, RegionInfo } from '../types/region';
import { analyzeNIK } from './analyze';

/**
 * Resolves the region encoded in the first six digits of a NIK
 * (`PP KK CC` = province, kabupaten/kota, kecamatan).
 *
 * Levels resolve independently: when only the province is known, `regency`
 * and `district` are `null` but `province` is still filled in. Returns `null`
 * only for structural failures (wrong length/characters). An unknown code does
 * not throw — check `validateNIK(...).warnings` for `INVALID_REGION_CODE` /
 * `REGION_NOT_FOUND`.
 *
 * @param nik - 16-digit NIK; whitespace and dashes are tolerated.
 * @param options - See {@link NIKParserOptions}; only `regionDataset` matters here.
 */
export function getRegion(nik: unknown, options?: NIKParserOptions): RegionInfo | null {
  return analyzeNIK(nik, options).region;
}

/**
 * Resolves a standalone region code — 2 digits (province), 4 digits
 * (kabupaten/kota) or 6 digits (kecamatan) — against a dataset.
 *
 * Levels resolve independently, same as {@link getRegion}. Returns `null`
 * when the code is not in the dataset or has an invalid shape. Throws a
 * {@link NIKError} (`INVALID_INPUT`) when `code` is not a string.
 *
 * @param code - 2, 4 or 6-digit region code.
 * @param dataset - Defaults to the bundled {@link defaultRegionDataset}.
 *
 * @example
 * ```ts
 * getRegionByCode('32');     // { code: '32', province: {...}, ... }
 * getRegionByCode('320401'); // full province + kabupaten + kecamatan
 * ```
 */
export function getRegionByCode(code: unknown, dataset?: RegionDataset): RegionInfo | null {
  if (typeof code !== 'string') {
    throw new NIKError('INVALID_INPUT', `Region code must be a string; received ${typeof code}.`);
  }
  const cleaned = code.trim();
  if (!/^\d{2}$|^\d{4}$|^\d{6}$/.test(cleaned)) return null;
  const index = getRegionIndex(dataset ?? defaultRegionDataset);
  const provinceCode = cleaned.slice(0, 2);
  const regencyCode = cleaned.length >= 4 ? cleaned.slice(0, 4) : null;
  const districtCode = cleaned.length === 6 ? cleaned : null;

  const province = index.provinces.get(provinceCode) ?? null;
  const regency =
    province !== null && regencyCode !== null ? (index.regencies.get(regencyCode) ?? null) : null;
  const district =
    regency !== null && districtCode !== null ? (index.districts.get(districtCode) ?? null) : null;

  // The deepest requested level decides whether the code resolved at all:
  // a lookup for an unknown kecamatan returns null even if its parents are known.
  const deepest = districtCode !== null ? district : regencyCode !== null ? regency : province;
  if (deepest === null) return null;

  return {
    code: cleaned,
    province: province !== null ? { code: province.code, name: province.name } : null,
    regency:
      regency !== null
        ? {
            code: regency.code,
            name: regency.name,
            type: regency.type,
            ...(regency.legacy ? { legacy: true } : {}),
          }
        : null,
    district:
      district !== null
        ? { code: district.code, name: district.name, ...(district.legacy ? { legacy: true } : {}) }
        : null,
  };
}
