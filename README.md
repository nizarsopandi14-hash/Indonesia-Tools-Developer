# indo-id-parser

**ITD — Indonesia Tools Developer**

[![npm version](https://img.shields.io/npm/v/indo-id-parser)](https://www.npmjs.com/package/indo-id-parser)
[![npm downloads](https://img.shields.io/npm/dm/indo-id-parser)](https://www.npmjs.com/package/indo-id-parser)
[![license](https://img.shields.io/npm/l/indo-id-parser)](./LICENSE)
[![node compatibility](https://img.shields.io/node/v/indo-id-parser)](./package.json)
[![TypeScript](https://img.shields.io/npm/types/indo-id-parser)](./src)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue)](./.github/workflows/ci.yml)

> Parse, validate, and extract structured information from Indonesian National
> Identity Numbers (**NIK / KTP**) — offline, zero-dependency, strict TypeScript.

`indo-id-parser` reads the information that can be *interpreted* from a Nomor
Induk Kependudukan (NIK): birth date, age, gender, and the issuing region. It
never calls a server, never stores input, and never claims to verify anything
against official Dukcapil records — it interprets the documented number format
plus a bundled, openly licensed region dataset.

---

## Table of Contents

1. [Important disclaimer](#important-disclaimer)
2. [Features](#features)
3. [Requirements](#requirements)
4. [Installation](#installation)
5. [Quick start](#quick-start)
6. [How a NIK is structured](#how-a-nik-is-structured)
7. [API reference — validateNIK & isValidNIK](#api-reference---validatenik--isvalidnik)
8. [API reference — parseNIK](#api-reference---parsenik)
9. [API reference — getBirthDate](#api-reference---getbirthdate)
10. [API reference — getAge](#api-reference---getage)
11. [API reference — getGender](#api-reference---getgender)
12. [API reference — getRegion & getRegionByCode](#api-reference---getregion--getregionbycode)
13. [Result object shape](#result-object-shape)
14. [Options reference](#options-reference)
15. [Birth year and century resolution](#birth-year-and-century-resolution)
16. [Age calculation details](#age-calculation-details)
17. [Gender detection](#gender-detection)
18. [Region mapping and the bundled dataset](#region-mapping-and-the-bundled-dataset)
19. [Custom datasets](#custom-datasets)
20. [Error handling](#error-handling)
21. [Warnings vs errors](#warnings-vs-errors)
22. [Security and privacy](#security-and-privacy)
23. [Limitations](#limitations)
24. [Runnable examples](#runnable-examples)
25. [Testing](#testing)
26. [Building](#building)
27. [Continuous integration](#continuous-integration)
28. [Publishing to npm](#publishing-to-npm)
29. [Contributing](#contributing)
30. [Changelog](#changelog)
31. [License](#license)
32. [Acknowledgements](#acknowledgements)

## Important disclaimer

This library performs **offline structural and region-code analysis only**.

- It can tell you whether a NIK is *well-formed* (16 digits, a real calendar
  date, a plausible birth year) and what its parts *encode*.
- It **cannot** tell you whether a NIK was actually issued by Dukcapil, whether
  it belongs to a real person, or whether it is currently active. **No offline
  tool can do that.** Only the official Dukcapil services can verify that.
- An unknown region code is reported as a *warning*, never as proof that a NIK
  is fake. Legitimate NIKs may reference codes that a dataset snapshot does not
  cover yet.

## Features

- **Structural validation** — length, charset, gender-encoded day part, real
  calendar dates (leap years included), plausible birth years.
- **Birth date extraction** — the `DD MM YY` part, with the female `+40` day
  marker removed and the two-digit year expanded to a full year.
- **Age calculation** — calendar-accurate `years / months / days` breakdown at
  any `referenceDate`, independent of the host time zone.
- **Gender detection** — `male` / `female` from the day part.
- **Region mapping** — NIK prefix → province → kabupaten/kota → kecamatan
  using the bundled Kemendagri kependudukan dataset (38 provinces, 540
  kabupaten/kota, 7 879 kecamatan — current *and* legacy pre-2022 codes).
- **Custom datasets** — patch the bundled data or supply your own.
- **Strict TypeScript** — written in `strict` mode, ships `.d.ts` declarations,
  no `any`.
- **Zero runtime dependencies** — ESM + CommonJS builds, Node 18+, works in
  browsers too (no Node APIs used).
- **No network, no logging, no storage.**

## Requirements

| Requirement | Version |
| ----------- | ------- |
| Node.js     | >= 18   |
| TypeScript  | >= 5.0 (only for TypeScript consumers) |

The runtime code uses no Node-specific APIs, so it also runs in modern
browsers and bundlers.

## Installation

```bash
npm install indo-id-parser
```

```bash
pnpm add indo-id-parser
```

```bash
yarn add indo-id-parser
```

## Quick start

```ts
import { parseNIK } from 'indo-id-parser';

// SYNTHETIC example — this NIK is not an issued number and does not belong to
// any real person. Replace it with the NIK you want to interpret at runtime.
const nik = '3204050201900001';

const parsed = parseNIK(nik, { referenceDate: new Date('2026-12-01') });

console.log(parsed.birthDate?.formatted);   // '1990-01-02'
console.log(parsed.age?.formatted);         // '36 years, 10 months, 29 days'
console.log(parsed.gender);                 // 'male'
console.log(parsed.region?.province?.name); // 'Jawa Barat'
console.log(parsed.region?.regency?.name);  // 'Bandung'
console.log(parsed.region?.district?.name); // 'Cileunyi'
console.log(parsed.valid);                  // true
console.log(parsed.warnings);               // []
```

For reproducible results pass an explicit `referenceDate` — otherwise the
current date is used and ages change every day.

## How a NIK is structured

A NIK is 16 digits. The meaning of each part is documented in the official
Dukcapil/Kemendagri kependudukan coding scheme:

```text
PP KK CC  DD MM YY  SSSS
32 04 05  02 01 90  0001
└─province─┘ └date──┘ └─┴ serial

PP        province code (2 digits)
KK        kabupaten/kota code (2 digits, PP-prefixed)
CC        kecamatan code (2 digits, PPKK-prefixed)
DD        birth day — 01–31 for male, 41–71 for female (real day = DD − 40)
MM        birth month (01–12)
YY        birth year, two digits — century must be inferred (see below)
SSSS      serial number (per kecamatan, per date; 0001 starts at male)
```

The two-digit year is inherently ambiguous: `YY = 90` may mean 1990 or 2090.
This library makes the inference rule explicit and configurable — see
[Birth year and century resolution](#birth-year-and-century-resolution).

## API reference — validateNIK & isValidNIK

```ts
import { validateNIK, isValidNIK } from 'indo-id-parser';

validateNIK(nik: unknown, options?: NIKParserOptions): NIKValidationResult
isValidNIK(nik: unknown, options?: NIKParserOptions): boolean
```

`validateNIK` returns `{ valid, nik, errors, warnings }`. `valid` is `true`
exactly when `errors` is empty — warnings never affect validity.

By default validation is **structural only**. Region codes are checked against
the active dataset but an unknown code only produces a warning. With
`strictRegion: true`, unknown region codes become fatal errors.

```ts
const result = validateNIK('9901010101900001', { referenceDate: new Date('2026-12-01') });
result.valid;   // true
result.warnings.map((w) => w.code); // ['INVALID_REGION_CODE']

const strict = validateNIK('9901010101900001', {
  referenceDate: new Date('2026-12-01'),
  strictRegion: true,
});
strict.valid;   // false
strict.errors.map((e) => e.code); // ['INVALID_REGION_CODE']
```

`isValidNIK(nik, options)` is the boolean shortcut for `validateNIK(...).valid`.

## API reference — parseNIK

```ts
import { parseNIK } from 'indo-id-parser';

parseNIK(nik: unknown, options?: NIKParserOptions): ParsedNIK
```

The all-in-one function. Fields that cannot be determined are `null`, never
guessed. See [Result object shape](#result-object-shape) for the full type.

## API reference — getBirthDate

```ts
import { getBirthDate } from 'indo-id-parser';

getBirthDate(nik: unknown, options?: NIKParserOptions): BirthDateInfo | null
```

Returns the encoded birth date with the female `+40` marker removed, or `null`
when the NIK is structurally invalid or the date is impossible.

```ts
getBirthDate('3204050201900001', { referenceDate: new Date('2026-12-01') });
// { day: 2, month: 1, year: 1990, formatted: '1990-01-02',
//   resolution: { rule: 'century-fallback', ambiguous: false } }

getBirthDate('3204054402920002', ...); // female: day part 44 → day 4, month 02, year 1992
```

## API reference — getAge

```ts
import { getAge } from 'indo-id-parser';

getAge(nik: unknown, options?: NIKParserOptions): AgeInfo | null
```

Calendar-accurate age at the reference date. Returns `null` when the birth
date could not be determined.

```ts
getAge('3204050201900001', { referenceDate: new Date('2026-12-01') });
// { years: 36, months: 10, days: 29, totalDays: 13482,
//   formatted: '36 years, 10 months, 29 days' }
```

## API reference — getGender

```ts
import { getGender } from 'indo-id-parser';

getGender(nik: unknown): Gender | null
```

`'male'` for day parts 01–31, `'female'` for 41–71, `null` otherwise. Needs no
options — gender does not depend on dates or region data.

## API reference — getRegion & getRegionByCode

```ts
import { getRegion, getRegionByCode } from 'indo-id-parser';

getRegion(nik: unknown, options?: NIKParserOptions): RegionInfo | null
getRegionByCode(code: unknown, dataset?: RegionDataset): RegionInfo | null
```

`getRegion` resolves the first six digits of a NIK. Levels resolve
independently: an unknown kecamatan still returns the known province and
kabupaten/kota levels; a structurally invalid NIK returns `null`.

```ts
getRegion('3204050201900001');
// {
//   code: '320405',
//   province: { code: '32', name: 'Jawa Barat' },
//   regency:  { code: '3204', name: 'Bandung', type: 'Kabupaten' },
//   district: { code: '320405', name: 'Cileunyi' },
// }
```

`getRegionByCode` looks up a standalone region code — 2 digits (province),
4 digits (kabupaten/kota), or 6 digits (kecamatan). It returns `null` when the
deepest requested level is not in the dataset, and never throws for bad
*values* (a non-string `code` throws a `NIKError`).

## Result object shape

```ts
interface ParsedNIK {
  valid: boolean;              // errors.length === 0 (warnings don't count)
  nik: string;                 // normalised: spaces/dashes removed
  birthDate: BirthDateInfo | null;
  age: AgeInfo | null;
  gender: Gender | null;       // 'male' | 'female'
  region: RegionInfo | null;
  errors: NIKIssue[];          // fatal problems
  warnings: NIKIssue[];        // non-fatal caveats
}

interface BirthDateInfo {
  day: number;          // 1–31, +40 marker already removed
  month: number;        // 1–12
  year: number;         // full year after century resolution
  formatted: string;    // ISO 'YYYY-MM-DD'
  resolution: YearResolution;
}

interface YearResolution {
  rule: 'year-pivot' | 'century-preferred' | 'century-fallback';
  yearPivot?: number;   // present when rule === 'year-pivot'
  ambiguous: boolean;   // true when both centuries are plausible
}

interface AgeInfo {
  years: number;
  months: number;       // 0–11 remainder after years
  days: number;         // 0–30 remainder after months
  totalDays: number;    // whole days between birth and reference date
  formatted: string;
}

interface RegionInfo {
  code: string;                                   // six-digit PP KK CC
  province: { code: string; name: string } | null;
  regency:  { code: string; name: string; type: 'Kabupaten' | 'Kota'; legacy?: boolean } | null;
  district: { code: string; name: string; legacy?: boolean } | null;
}

interface NIKIssue {
  code: NIKErrorCode;
  field?: 'length' | 'characters' | 'birthDate' | 'gender' | 'region';
  message: string;
}
```

## Options reference

```ts
interface NIKParserOptions {
  referenceDate?: Date;         // default: new Date(); handled as a UTC calendar date
  yearPivot?: number;           // 0–99; deterministic century rule (default: smart rule)
  maxAge?: number;              // 1–150; plausibility bound (default: 120)
  regionDataset?: RegionDataset; // default: bundled dataset
  strictRegion?: boolean;       // default: false; unknown codes → error instead of warning
}
```

Invalid option values (a non-Date `referenceDate`, a non-integer `yearPivot`,
…) throw a `NIKError` with code `INVALID_INPUT` — these are programming
mistakes, not NIK problems.

## Birth year and century resolution

`YY` is expanded by the first rule that applies:

1. **`yearPivot` given** — deterministic: `YY <= yearPivot ? 2000 + YY : 1900 + YY`.
   A future birth date then raises `INVALID_YEAR` because the rule leaves no
   alternative. Use this when you need bit-for-bit reproducible results.
2. **Smart rule (default)** — prefer `2000 + YY`; if that date is in the future
   or older than `maxAge`, use `1900 + YY` when plausible. `YY = 90` with a
   2026 reference date resolves to 1990 (rule `'century-fallback'`); `YY = 04`
   resolves to 2004 (rule `'century-preferred'`).
3. **Neither century plausible** — keep `2000 + YY` and flag ambiguous.

The resolved year always comes with a `resolution` object. When the *other*
century would also produce a plausible age (`0…maxAge`), `ambiguous` is `true`
and a warning with code `AMBIGUOUS_BIRTH_YEAR` is emitted. This is honest:
`YY = 26` may be a newborn (2026) or a centenarian (1926) — the NIK alone
cannot distinguish the two.

## Age calculation details

- Pure calendar math on year/month/day integers and UTC-serial day numbers —
  no `Date` timezone drift, no DST surprises. The same inputs always produce
  the same output regardless of the host machine's time zone.
- Month boundaries are clamped to short months: 1990-01-31 + 1 month =
  1990-02-28 (non-leap), so Jan 31 → Mar 1 is `1 month, 1 day`.
- Leap-day birthdays work: 2004-02-29 at 2026-12-01 is `22 years, 9 months,
  2 days`.
- `totalDays` is the exact whole-day difference — useful for computing ages
  in days only.

## Gender detection

The Dukcapil convention: the birth-day component is `01–31` for male and
`41–71` for female (real day = component − 40). Components `32–40` and
`72–99` are invalid for both — the parser reports `INVALID_GENDER_DATE` and
returns `gender: null`.

## Region mapping and the bundled dataset

The first six digits of a NIK use the **Kemendagri kependudukan** codes
(`PP` province, `KK` kabupaten/kota, `CC` kecamatan). The bundled dataset
ships with provenance metadata, readable at runtime:

```ts
import { defaultRegionDataset } from 'indo-id-parser';

defaultRegionDataset.metadata;
// {
//   source: 'Kemendagri kependudukan administrative codes (Kepmendagri 2025 dataset)…',
//   license: 'MIT (data compilations); codes themselves are public administrative data.',
//   retrievedAt: '2026-12-01',
//   counts: { provinces: 38, regencies: 540, districts: 7879 },
//   notes: [ … snapshot caveats … ],
// }
```

Coverage:

| Level           | Current | Legacy (pre-2022) | Total |
| --------------- | ------- | ----------------- | ----- |
| Provinces       | 38      | —                 | 38    |
| Kabupaten/kota  | 514     | 26                | 540   |
| Kecamatan       | 7 285   | 594               | 7 879 |

- **Current codes** follow the Kepmendagri 2025 dataset, including the
  provinces created by the 2022 Papua split (93 Papua Selatan, 94 Papua
  Tengah, 95 Papua Pegunungan, 96 Papua Barat Daya) and the dual Jakarta
  codes (3101 Kepulauan Seribu, 3171–3175 the five kota administrasi).
- **Legacy codes** (`legacy: true`) are pre-2022 kependudukan codes — mostly
  the old Papua numbering (e.g. `9101` Kabupaten Merauke) — that are no
  longer assigned but still appear in NIKs issued before the split.
- Data was compiled from the MIT-licensed npm packages `indonesia-nodejs`
  v1.1.0 (current codes) and `parsenik` v1.0.3 (legacy codes), and
  cross-validated against `kode-wilayah-id` v1.2.0: **zero code conflicts**,
  only cosmetic spelling differences. See `scripts/build-region-data.mjs`
  comments in the repository for the full provenance chain.

Snapshot caveats (also recorded in `metadata.notes`):

- Administrative units created after the snapshot may be missing → the lookup
  reports `REGION_NOT_FOUND` (a warning by default).
- The very old pre-e-KTP Jakarta codes `3102–3105` are not verifiable in the
  compiled sources and are therefore **not** included.
- Village (desa/kelurahan) level is out of scope: NIK region codes stop at
  kecamatan.

## Custom datasets

Patch the bundled dataset (existing codes are replaced, new codes appended):

```ts
import { createRegionDataset, parseNIK } from 'indo-id-parser';

const dataset = createRegionDataset({
  districts: [{ code: '320499', name: 'Kecamatan Baru' }],
  provinces: [{ code: '32', name: 'Jawa Barat (renamed)' }],
});

parseNIK(nik, { regionDataset: dataset });
```

Or supply a fully custom dataset:

```ts
import type { RegionDataset } from 'indo-id-parser';

const custom: RegionDataset = {
  metadata: {
    source: 'my verified source',
    license: '…',
    retrievedAt: '2026-12-01',
    counts: { provinces: 1, regencies: 1, districts: 1 },
    notes: ['Replace with your own data and document its origin.'],
  },
  provinces: [{ code: '81', name: 'Provinsi Contoh' }],
  regencies: [{ code: '8101', name: 'Kabupaten Contoh', type: 'Kabupaten' }],
  districts: [{ code: '810101', name: 'Kecamatan Contoh' }],
};
```

Malformed datasets throw a `NIKError` (`INVALID_INPUT`) on first use — wrong
code shapes, empty names, duplicate codes, and invalid regency types are all
rejected. Dataset objects are indexed once and cached (`WeakMap`), so custom
datasets cost nothing on repeated calls.

## Error handling

All NIK problems are **returned** as structured issues; nothing throws for bad
NIK *values*. Codes:

| Code                   | Severity            | Meaning                                                        |
| ---------------------- | ------------------- | -------------------------------------------------------------- |
| `INVALID_LENGTH`       | error               | Not exactly 16 digits after normalisation                       |
| `INVALID_CHARACTERS`   | error               | Characters other than digits 0–9                                |
| `INVALID_DAY`          | error               | Day component `00`                                              |
| `INVALID_GENDER_DATE`  | error               | Day part outside 01–31 and 41–71 (e.g. 32–40, 72–99)            |
| `INVALID_MONTH`        | error               | Month component `00` or `13+`                                   |
| `INVALID_BIRTH_DATE`   | error               | Components do not form a real calendar date (e.g. Feb 30)       |
| `INVALID_YEAR`         | error               | Resolved birth date is after the reference date                 |
| `INVALID_REGION_CODE`  | warning / error¹    | Province code missing from the active dataset                   |
| `REGION_NOT_FOUND`     | warning / error¹    | Kabupaten/kota or kecamatan code missing from the dataset       |
| `AMBIGUOUS_BIRTH_YEAR` | warning             | Both centuries plausible for the two-digit year                 |
| `INVALID_INPUT`        | thrown only         | Programmatic misuse (non-string NIK, invalid options/dataset)   |

¹ Warning by default; fatal with `strictRegion: true`.

```ts
const { valid, errors, warnings } = validateNIK('3204053002040001');
valid;    // false
errors;   // [{ code: 'INVALID_BIRTH_DATE', field: 'birthDate', message: '…' }]
```

## Warnings vs errors

Two independent layers — do not conflate them:

1. **Structural validation** (always on): is the NIK well-formed? Fatal
   problems go to `errors[]` and flip `valid` to `false`.
2. **Region validation** (dataset lookup): is the code *known to the active
   dataset*? By default a missing code is only a warning — an unknown code is
   **not** proof that a NIK is fake, because datasets are snapshots.
   `strictRegion: true` promotes these to errors for pipelines that require
   fully known codes.

## Security and privacy

- **Zero runtime dependencies** — the whole supply chain is your bundler.
- **No network access** — the library makes no HTTP calls, ever.
- **No logging, no storage** — nothing writes the NIK anywhere; parsing is
  pure in-memory computation with no global state.
- **Test data is synthetic** — every NIK in the test suite, examples and this
  README is generated for documentation and does not belong to any real
  person. Please do not commit real NIKs into issues or PRs.
- Report vulnerabilities privately — see [SECURITY.md](./SECURITY.md).

## Limitations

- No Dukcapil verification (see the [disclaimer](#important-disclaimer)).
- The two-digit birth year is inherently ambiguous; the library surfaces the
  chosen rule instead of pretending certainty.
- The region dataset is a snapshot; new administrative units need a dataset
  update (see [Custom datasets](#custom-datasets)).
- The serial part (`SSSS`) has no documented per-kecamatan semantics that can
  be safely interpreted offline, so it is validated as digits only — it is
  never used to guess anything.
- Names in the dataset were case/spelling-normalised across sources; codes
  were never modified.

## Runnable examples

The [`examples/`](./examples) directory contains three runnable scripts
(synthetic NIKs only):

```bash
npm run examples
# or individually:
npx tsx examples/basic.ts
npx tsx examples/validation.ts
npx tsx examples/custom-dataset.ts
```

## Testing

```bash
npm test              # run once (55 tests, 6 suites)
npm run test:watch    # watch mode
npm run test:coverage # V8 coverage report (text + HTML + lcov)
```

The suite covers 25+ scenarios: valid male/female parsing, every error code,
leap years, century resolution (smart rule and explicit pivots), ambiguity
warnings, exact age maths including month clamping, region resolution at all
three levels, legacy codes, custom datasets, strict region mode, input
normalisation, and time-zone independence.

## Building

```bash
npm run build
```

Produces `dist/index.js` (ESM), `dist/index.cjs` (CommonJS) and
`dist/index.d.ts` / `dist/index.d.cts` (declarations) via tsup. The
`package.json` `exports` map wires everything up for both module systems.

## Continuous integration

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs on every push
and PR across **Node 18 / 20 / 22**: checkout → setup → `npm ci` → typecheck →
lint → test → build, and uploads the coverage report.

## Publishing to npm

See [PUBLISHING.md](./PUBLISHING.md) for the complete, step-by-step guide:
account setup, pre-release checklist, `npm pack --dry-run` inspection,
versioning, 2FA, GitHub Actions publishing, and common pitfalls.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the development workflow, the
data contribution policy (codes must be verifiable — never invented), and the
pre-PR checklist.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md). This project adheres to Semantic
Versioning.

## License

[MIT](./LICENSE) © 2026 ITD (Indonesia Tools Developer)

## Acknowledgements

- Region codes are public administrative data compiled from the MIT-licensed
  npm packages [`indonesia-nodejs`](https://www.npmjs.com/package/indonesia-nodejs)
  (Kepmendagri 2025 dataset), [`parsenik`](https://www.npmjs.com/package/parsenik)
  (legacy pre-2022 codes), and cross-checked against
  [`kode-wilayah-id`](https://www.npmjs.com/package/kode-wilayah-id).
- NIK structure follows the public Dukcapil/Kemendagri kependudukan coding
  documentation.
- Built by **ITD (Indonesia Tools Developer)**.
