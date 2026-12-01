/**
 * Internal analysis pipeline shared by every public API function.
 * Single source of truth: all wrappers derive their results from {@link analyzeNIK}.
 *
 * @packageDocumentation
 */

import { defaultRegionDataset, getRegionIndex } from '../data/regions';
import { NIKError, issue } from '../errors/nik-error';
import type { NIKIssue } from '../errors/nik-error';
import type { AgeInfo, BirthDateInfo, Gender } from '../types/nik';
import { DEFAULT_MAX_AGE, type NIKParserOptions } from '../types/options';
import type { RegionInfo } from '../types/region';
import { calendarAge, dateToCalendar, daysInMonth, pad2, serialDay, toISODate } from '../utils/date';
import { normalizeNIK } from '../utils/format';
import { resolveBirthYear } from './birth-date';

/** Raw components extracted from a structurally valid NIK (before validation). */
interface Components {
  dayPart: number;
  month: number;
  yy: number;
}

/** Internal result of the analysis pipeline. */
export interface Analysis {
  /** Normalised NIK (may be short/long when INVALID_LENGTH applies). */
  nik: string;
  /** Fatal format problems (length, characters). */
  structuralErrors: NIKIssue[];
  /** Date components as parsed from the string; undefined for structural failures. */
  components?: Components;
  /** `true` when day/month components passed their range checks. */
  dateComponentsValid: boolean;
  /** Gender from the day-part range; null when invalid or structural failure. */
  gender: Gender | null;
  birthDate: BirthDateInfo | null;
  age: AgeInfo | null;
  /** Fatal date problems (INVALID_DAY / INVALID_MONTH / INVALID_GENDER_DATE / INVALID_BIRTH_DATE / INVALID_YEAR). */
  dateErrors: NIKIssue[];
  region: RegionInfo | null;
  /** Region problems — fatal only when `strictRegion` is on. */
  regionIssues: NIKIssue[];
  /** Non-fatal caveats (AMBIGUOUS_BIRTH_YEAR). */
  warnings: NIKIssue[];
}

export interface NormalizedOptions {
  referenceDate: Date;
  yearPivot?: number;
  maxAge: number;
  regionDataset: typeof defaultRegionDataset | Parameters<typeof getRegionIndex>[0];
  strictRegion: boolean;
}

/** Validates and applies defaults to the options object. Throws NIKError on misuse. */
export function normalizeOptions(options?: NIKParserOptions): NormalizedOptions {
  if (options !== undefined && (options === null || typeof options !== 'object' || Array.isArray(options))) {
    throw new NIKError('INVALID_INPUT', 'options must be an object when provided.');
  }
  const referenceDate = options?.referenceDate ?? new Date();
  if (!(referenceDate instanceof Date) || Number.isNaN(referenceDate.getTime())) {
    throw new NIKError('INVALID_INPUT', 'options.referenceDate must be a valid Date when provided.');
  }
  const yearPivot = options?.yearPivot;
  if (yearPivot !== undefined && (!Number.isInteger(yearPivot) || yearPivot < 0 || yearPivot > 99)) {
    throw new NIKError(
      'INVALID_INPUT',
      'options.yearPivot must be an integer between 0 and 99 when provided.',
    );
  }
  const maxAge = options?.maxAge ?? DEFAULT_MAX_AGE;
  if (!Number.isInteger(maxAge) || maxAge < 1 || maxAge > 150) {
    throw new NIKError('INVALID_INPUT', 'options.maxAge must be an integer between 1 and 150 when provided.');
  }
  const regionDataset = options?.regionDataset ?? defaultRegionDataset;
  return {
    referenceDate,
    ...(yearPivot !== undefined ? { yearPivot } : {}),
    maxAge,
    regionDataset,
    strictRegion: options?.strictRegion === true,
  };
}

/** Splits the analysis result into the fatal errors / non-fatal warnings pair. */
export function assembleIssues(
  analysis: Analysis,
  strictRegion: boolean,
): { errors: NIKIssue[]; warnings: NIKIssue[] } {
  const errors = [...analysis.structuralErrors, ...analysis.dateErrors];
  const warnings = [...analysis.warnings];
  if (strictRegion) errors.push(...analysis.regionIssues);
  else warnings.push(...analysis.regionIssues);
  return { errors, warnings };
}

const SIXTEEN_DIGITS = /^\d{16}$/;
const DIGITS_ONLY = /^\d*$/;

/**
 * Analyses raw NIK input. Never throws for bad NIK *values* — everything is
 * reported through the structured issue lists. Throws {@link NIKError} only
 * for programmatic misuse (non-string NIK, invalid options).
 */
export function analyzeNIK(nik: unknown, options?: NIKParserOptions): Analysis {
  if (typeof nik !== 'string') {
    throw new NIKError('INVALID_INPUT', `NIK must be a string; received ${typeof nik}.`);
  }
  const opts = normalizeOptions(options);
  const cleaned = normalizeNIK(nik);

  const empty: Analysis = {
    nik: cleaned,
    structuralErrors: [],
    dateComponentsValid: false,
    gender: null,
    birthDate: null,
    age: null,
    dateErrors: [],
    region: null,
    regionIssues: [],
    warnings: [],
  };

  if (!SIXTEEN_DIGITS.test(cleaned)) {
    if (cleaned.length !== 16) {
      empty.structuralErrors.push(
        issue(
          'INVALID_LENGTH',
          `NIK must contain exactly 16 digits; received ${cleaned.length} after normalisation.`,
          'length',
        ),
      );
    }
    if (!DIGITS_ONLY.test(cleaned)) {
      empty.structuralErrors.push(
        issue(
          'INVALID_CHARACTERS',
          'NIK may only contain the digits 0-9 (after removing spaces, dashes and dots).',
          'characters',
        ),
      );
    }
    return empty;
  }

  // ---- components -------------------------------------------------------
  const dayPart = Number(cleaned.slice(6, 8));
  const month = Number(cleaned.slice(8, 10));
  const yy = Number(cleaned.slice(10, 12));
  const components: Components = { dayPart, month, yy };

  let gender: Gender | null = null;
  if (dayPart >= 1 && dayPart <= 31) gender = 'male';
  else if (dayPart >= 41 && dayPart <= 71) gender = 'female';
  const day = gender === 'female' ? dayPart - 40 : dayPart;

  const dateErrors: NIKIssue[] = [];
  if (dayPart === 0) {
    dateErrors.push(issue('INVALID_DAY', 'Birth day component is 00.', 'birthDate'));
  } else if (gender === null) {
    dateErrors.push(
      issue(
        'INVALID_GENDER_DATE',
        `Birth day component ${pad2(dayPart)} is outside the male (01-31) and female (41-71) ranges.`,
        'gender',
      ),
    );
  }
  if (month < 1 || month > 12) {
    dateErrors.push(
      issue('INVALID_MONTH', `Birth month component must be 01-12; received ${pad2(month)}.`, 'birthDate'),
    );
  }
  const dateComponentsValid = dateErrors.length === 0;

  // ---- birth date -------------------------------------------------------
  const refCal = dateToCalendar(opts.referenceDate);
  const warnings: NIKIssue[] = [];
  const { year, resolution } = resolveBirthYear(yy, refCal.year, opts.maxAge, opts.yearPivot);
  if (resolution.ambiguous) {
    warnings.push(
      issue(
        'AMBIGUOUS_BIRTH_YEAR',
        `Birth year ${pad2(yy)} was resolved to ${year} using the '${resolution.rule}' rule; the ` +
          `alternative century would also be plausible within maxAge=${opts.maxAge}. The true century ` +
          'cannot be determined from the NIK alone.',
        'birthDate',
      ),
    );
  }

  let birthDate: BirthDateInfo | null = null;
  if (dateComponentsValid) {
    if (day > daysInMonth(year, month)) {
      dateErrors.push(
        issue(
          'INVALID_BIRTH_DATE',
          `Components ${pad2(day)}/${pad2(month)}/${pad2(yy)} do not form a valid calendar date in ${year}.`,
          'birthDate',
        ),
      );
    } else {
      const candidate: BirthDateInfo = {
        day,
        month,
        year,
        formatted: toISODate({ year, month, day }),
        resolution,
      };
      const isFuture = serialDay({ year, month, day }) > serialDay(refCal);
      if (isFuture) {
        dateErrors.push(
          issue(
            'INVALID_YEAR',
            `Resolved birth date ${candidate.formatted} is after the reference date ${toISODate(refCal)}. ` +
              'Pass an explicit options.yearPivot if the automatic century rule picked the wrong century.',
            'birthDate',
          ),
        );
      } else {
        birthDate = candidate;
      }
    }
  }

  // ---- age --------------------------------------------------------------
  let age: AgeInfo | null = null;
  if (birthDate !== null) {
    const computed = calendarAge(
      { year: birthDate.year, month: birthDate.month, day: birthDate.day },
      refCal,
    );
    if (computed !== null) {
      age = {
        years: computed.years,
        months: computed.months,
        days: computed.days,
        totalDays: computed.totalDays,
        formatted: `${computed.years} years, ${computed.months} months, ${computed.days} days`,
      };
    }
  }

  // ---- region -----------------------------------------------------------
  const index = getRegionIndex(opts.regionDataset);
  const regionCode = cleaned.slice(0, 6);
  const provinceCode = regionCode.slice(0, 2);
  const regencyCode = regionCode.slice(0, 4);
  const province = index.provinces.get(provinceCode) ?? null;
  const regency = province !== null ? (index.regencies.get(regencyCode) ?? null) : null;
  const district = regency !== null ? (index.districts.get(regionCode) ?? null) : null;

  const region: RegionInfo = {
    code: regionCode,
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

  const regionIssues: NIKIssue[] = [];
  if (province === null) {
    regionIssues.push(
      issue(
        'INVALID_REGION_CODE',
        `Province code '${provinceCode}' is not present in the active region dataset. This is not proof ` +
          'that the NIK is fake: the dataset may simply not cover it.',
        'region',
      ),
    );
  } else if (regency === null) {
    regionIssues.push(
      issue(
        'REGION_NOT_FOUND',
        `Kabupaten/kota code '${regencyCode}' is not present in the active region dataset. This is not ` +
          'proof that the NIK is fake: the dataset may simply not cover it.',
        'region',
      ),
    );
  } else if (district === null) {
    regionIssues.push(
      issue(
        'REGION_NOT_FOUND',
        `Kecamatan code '${regionCode}' is not present in the active region dataset. This is not proof ` +
          'that the NIK is fake: the dataset may simply not cover it.',
        'region',
      ),
    );
  }

  return {
    nik: cleaned,
    structuralErrors: [],
    components,
    dateComponentsValid,
    gender,
    birthDate,
    age,
    dateErrors,
    region,
    regionIssues,
    warnings,
  };
}
