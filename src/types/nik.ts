/**
 * Public types describing the outcome of NIK parsing and validation.
 *
 * @packageDocumentation
 */

import type { NIKIssue } from '../errors/nik-error';
import type { RegionInfo } from './region';

/** Gender encoded in the day component of a NIK. */
export type Gender = 'male' | 'female';

/** How the two-digit birth-year component was expanded into a full year. */
export type YearResolutionRule =
  /** Explicit `options.yearPivot` was applied (deterministic). */
  | 'year-pivot'
  /** Current century (2000 + YY) was preferred and is plausible. */
  | 'century-preferred'
  /** Current century was implausible (future birth date), so the previous century was used. */
  | 'century-fallback';

/** Metadata about the century inference applied to the two-digit birth year. */
export interface YearResolution {
  /** Rule that produced the final year. */
  rule: YearResolutionRule;
  /** Pivot used, present when {@link rule} is `'year-pivot'`. */
  yearPivot?: number;
  /**
   * `true` when the alternative century would also be plausible given the
   * configured `maxAge` — the NIK alone cannot distinguish the two. A warning
   * with code `AMBIGUOUS_BIRTH_YEAR` is emitted alongside this flag.
   */
  ambiguous: boolean;
}

/** Birth date extracted from the `DD MM YY` component of a NIK. */
export interface BirthDateInfo {
  /** Day of month (1-31). For female NIKs the +40 marker is already removed. */
  day: number;
  /** Month (1-12). */
  month: number;
  /** Full four-digit birth year (century resolved via {@link resolution}). */
  year: number;
  /** ISO-8601 calendar date, e.g. `'1990-08-17'`. */
  formatted: string;
  /** How the two-digit year was expanded into {@link year}. */
  resolution: YearResolution;
}

/** Age at a reference date, broken down into full calendar years, months, days. */
export interface AgeInfo {
  /** Completed years. */
  years: number;
  /** Remaining whole months (0-11) after subtracting {@link years}. */
  months: number;
  /** Remaining days (0-30) after subtracting {@link years} and {@link months}. */
  days: number;
  /** Total whole days between birth date and reference date. */
  totalDays: number;
  /** Human-readable form, e.g. `'36 years, 10 months, 29 days'`. */
  formatted: string;
}

/**
 * Full result of {@link parseNIK}.
 *
 * `errors` contains fatal problems (the NIK is structurally invalid, or region
 * validation failed under `strictRegion: true`). `warnings` contains non-fatal
 * caveats. `valid` is `true` exactly when `errors` is empty — warnings never
 * affect validity. Fields that could not be determined are `null` instead of
 * guessed.
 */
export interface ParsedNIK {
  /** `true` when no fatal errors were found (warnings do not affect this). */
  valid: boolean;
  /** Normalised NIK: whitespace and dashes removed, 16 characters. */
  nik: string;
  birthDate: BirthDateInfo | null;
  age: AgeInfo | null;
  gender: Gender | null;
  region: RegionInfo | null;
  errors: NIKIssue[];
  warnings: NIKIssue[];
}

/** Result of {@link validateNIK}: validity plus the error/warning lists. */
export interface NIKValidationResult {
  /** `true` when no fatal errors were found. */
  valid: boolean;
  /** Normalised NIK (whitespace and dashes removed). */
  nik: string;
  errors: NIKIssue[];
  warnings: NIKIssue[];
}
