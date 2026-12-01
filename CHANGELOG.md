# Changelog

All notable changes to `indo-id-parser` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-01

Initial public release.

### Added

- Public API (all offline, zero runtime dependencies):
  - `parseNIK()` — full structured extraction: validity, birth date, age,
    gender, region, errors, warnings.
  - `validateNIK()` / `isValidNIK()` — validation with structural problems in
    `errors[]` and dataset-coverage caveats in `warnings[]`
    (`strictRegion: true` promotes region coverage to fatal errors).
  - `getBirthDate()` — encoded birth date with the female `+40` day marker
    removed and a `resolution` metadata object.
  - `getAge()` — calendar-accurate `years / months / days / totalDays` at a
    configurable `referenceDate`, computed with pure UTC date math
    (time-zone independent).
  - `getGender()` — `male` / `female` from the day-part range.
  - `getRegion()` / `getRegionByCode()` — tiered region lookup
    (province → kabupaten/kota → kecamatan) with independent per-level
    resolution and `legacy` flags.
- Configurable two-digit-year interpretation: the smart default
  (`century-preferred` / `century-fallback`) plus an explicit `yearPivot`
  rule; `AMBIGUOUS_BIRTH_YEAR` warnings surface genuinely ambiguous years
  instead of pretending certainty.
- `maxAge` plausibility bound (default 120) used by year resolution.
- Bundled region dataset: 38 provinces, 540 kabupaten/kota (514 current +
  26 legacy), 7 879 kecamatan (7 285 current + 594 legacy) — Kemendagri
  kependudukan codes compiled from the MIT-licensed `indonesia-nodejs` v1.1.0
  (Kepmendagri 2025 dataset) and `parsenik` v1.0.3 (pre-2022 codes),
  cross-validated against `kode-wilayah-id` v1.2.0 (zero code conflicts).
  Includes the 2022 Papua-split provinces (93–96) and dual Jakarta codes.
- Custom dataset support: `createRegionDataset()` patching and fully custom
  `RegionDataset` objects, validated on first use and cached per object.
- Structured error system: 10 result codes (`INVALID_LENGTH`,
  `INVALID_CHARACTERS`, `INVALID_DAY`, `INVALID_GENDER_DATE`, `INVALID_MONTH`,
  `INVALID_BIRTH_DATE`, `INVALID_YEAR`, `INVALID_REGION_CODE`,
  `REGION_NOT_FOUND`, `AMBIGUOUS_BIRTH_YEAR`) plus `INVALID_INPUT` thrown only
  for programmatic misuse.
- Dual-format build: ESM + CommonJS + `.d.ts`/`.d.cts` declarations via tsup.
- 55 tests across 6 Vitest suites; CI across Node 18/20/22 (typecheck, lint,
  test, build).
- Documentation: README, PUBLISHING.md, CONTRIBUTING.md, SECURITY.md, three
  runnable examples (synthetic NIKs only).
