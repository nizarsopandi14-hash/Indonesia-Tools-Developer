# Contributing to indo-id-parser

Thank you for considering a contribution to **ITD (Indonesia Tools
Developer)** projects. This document explains the development workflow and
the rules that keep the library trustworthy.

## Development setup

Requirements:

- Node.js >= 18
- npm >= 9

```bash
git clone <your-fork-url>
cd indo-id-parser
npm install
npm run typecheck && npm run lint && npm test
```

## Project layout

```text
src/
  index.ts            public entry point (all exports)
  parser/             analyze pipeline + the 8 public API functions
  data/regions/       AUTO-GENERATED dataset (see below) + index/metadata
  types/              public TypeScript types
  errors/             NIKError, error codes, NIKIssue
  utils/              pure date math + NIK string helpers
tests/                Vitest suites (synthetic NIKs only)
examples/             runnable scripts referenced by the README
scripts/              data provenance helpers (repository only)
```

## Rules

1. **Never invent data.** Region codes and names must come from a verifiable
   source. If you add administrative units, include the source (and its
   license) in the dataset metadata `source`/`notes` fields.
2. **Never commit real NIKs.** All test fixtures and examples must be
   synthetic. A structurally valid synthetic NIK is fine; a real person's
   number is not.
3. **No Dukcapil claims.** The library interprets offline data. Do not add
   features or wording that imply official verification.
4. **Strict TypeScript.** `strict: true` stays on; no `any`, no `@ts-ignore`
   without an explanation comment.
5. **Unknown ≠ fake.** Region codes missing from a dataset must remain
   warnings (unless `strictRegion`), never proof of a fake NIK.
6. **Tests for every fix.** New error handling, date edge cases, or dataset
   behaviour needs a test that fails without the change.

## Typical workflow

```bash
# 1. Branch
git checkout -b feat/my-change

# 2. Make the change, keep quality gates green
npm run typecheck
npm run lint
npm test

# 3. Regenerate the dataset (only after editing the generator or sources;
#    the generator lives outside the package and is documented in its header)
node scripts/build-region-data.mjs

# 4. Verify the examples still run
npm run examples

# 5. Commit and open a PR with a clear description
```

## Pre-PR checklist

- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm test` passes (add tests for new behaviour)
- [ ] `npm run build` succeeds and `npm pack --dry-run` shows the expected files
- [ ] README updated if the public API changed
- [ ] CHANGELOG.md updated under an "Unreleased" heading
- [ ] No real NIKs, no invented region data, no Dukcapil-verification claims
