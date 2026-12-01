/**
 * Configuration options shared by the NIK parsing functions.
 *
 * @packageDocumentation
 */

import type { RegionDataset } from './region';

/**
 * Default plausibility bound for birth years, used when `maxAge` is omitted.
 * A resolved birth date whose age exceeds this bound is considered implausible.
 */
export const DEFAULT_MAX_AGE = 120;

/**
 * Options accepted by every NIK function that needs context.
 *
 * All fields are optional. Everything defaults sensibly for interactive use;
 * for reproducible results (tests, batch processing) pass an explicit
 * `referenceDate`.
 */
export interface NIKParserOptions {
  /**
   * "Today" used for age calculation and century inference of the two-digit
   * birth year. Defaults to `new Date()`. The date is interpreted as a UTC
   * calendar date, so results do not depend on the host time zone.
   */
  referenceDate?: Date;
  /**
   * Deterministic century rule: two-digit years `YY <= yearPivot` resolve to
   * `2000 + YY`, otherwise to `1900 + YY`. When omitted, a smarter rule is
   * used: the current century is preferred, falling back to the previous
   * century when the resulting birth date would be in the future. Setting an
   * explicit pivot trades flexibility for reproducibility.
   */
  yearPivot?: number;
  /**
   * Maximum plausible age (completed years) at the reference date. Used to
   * judge which century a two-digit year belongs to and to flag implausible
   * dates. Defaults to {@link DEFAULT_MAX_AGE}.
   */
  maxAge?: number;
  /**
   * Region dataset used to resolve the six-digit region code. Defaults to the
   * bundled {@link defaultRegionDataset}. Pass a dataset built with
   * `createRegionDataset` to add newer units or your own corrections.
   */
  regionDataset?: RegionDataset;
  /**
   * When `true`, a region code that is missing from the active dataset becomes
   * a *fatal* error (`INVALID_REGION_CODE` / `REGION_NOT_FOUND` in `errors`,
   * `valid: false`). When `false` (default), the same situation is only a
   * warning — an unknown region code is not proof that a NIK is fake.
   */
  strictRegion?: boolean;
}
