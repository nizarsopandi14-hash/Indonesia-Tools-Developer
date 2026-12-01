# Publishing to npm

This guide walks through publishing `indo-id-parser` to the npm registry from
scratch, and releasing updates afterwards.

## 0. Prerequisites

- An npm account: create one at <https://www.npmjs.com/signup> and **verify
  your email** (publishing fails otherwise).
- **2FA enabled** on your account (Settings → Two-Factor Authentication) —
  npm requires it for new packages.
- Node.js >= 18 and npm >= 9 installed locally.

## 1. Check the package name is free

`indo-id-parser` is unscoped, so it must be globally unique on npm:

```bash
npm view indo-id-parser version
# npm error 404 Not Found … → the name is available
```

If it were taken you would need to pick another name (or a scoped one like
`@itd/indo-id-parser` — scoped packages must be published with
`npm publish --access public`).

## 2. Verify package metadata

`package.json` is already configured:

- `name` / `version` / `author` (ITD — Indonesia Tools Developer) / `license`
- `"type": "module"` with an `exports` map serving ESM (`dist/index.js`),
  CommonJS (`dist/index.cjs`) and types (`dist/index.d.ts`)
- `"files": ["dist", "examples", "CHANGELOG.md", "LICENSE", "README.md"]` —
  everything else stays out of the tarball
- `"engines": { "node": ">=18" }`
- `prepublishOnly` runs typecheck + lint + tests + build automatically

Before your first publish, update the `repository`, `homepage` and `bugs`
fields to your actual GitHub repository so npm links them correctly.

## 3. Log in

```bash
npm login          # opens a browser flow; verify with:
npm whoami
```

## 4. Final pre-release check

```bash
npm run typecheck          # strict TypeScript, no errors
npm run lint               # ESLint clean
npm test                   # 55 tests, all green
npm run build              # dist/ ESM + CJS + d.ts
npm pack --dry-run         # inspect the tarball contents (13 files)
```

`npm pack --dry-run` must list only: `dist/index.{js,cjs,d.ts,d.cts}` +
source maps, `examples/*.ts`, `README.md`, `CHANGELOG.md`, `LICENSE`,
`package.json`. If anything else shows up, fix the `files` field first.

## 5. Publish

```bash
npm publish
```

Because `prepublishOnly` is defined, this automatically re-runs typecheck,
lint, tests and the build before the tarball is created. With 2FA enabled
you will be prompted for an OTP (or pass it directly: `npm publish --otp=123456`).

Verify the result:

```bash
npm view indo-id-parser           # metadata
# open https://www.npmjs.com/package/indo-id-parser
```

Then try installing it in a scratch folder and running the Quick Start from
the README against the installed package.

## 6. Releasing an update

npm registry versions are **immutable** — you can never re-publish the same
version. Always bump first:

```bash
npm version patch    # 1.0.0 → 1.0.1  (bug fixes)
npm version minor    # → 1.1.0        (new backwards-compatible features)
npm version major    # → 2.0.0        (breaking changes)
```

`npm version` updates `package.json`, creates a git tag, and (if configured)
you push the tag with `git push --follow-tags`. Then:

```bash
npm publish
```

Update `CHANGELOG.md` before every release.

## 7. Publishing from GitHub Actions (optional)

1. Create an npm **automation token**: npmjs.com → Access Tokens → *Generate
   new token* → Classic → Automation.
2. Add it as a repository secret named `NPM_TOKEN` (Settings → Secrets and
   variables → Actions).
3. Add `.github/workflows/publish.yml`:

```yaml
name: Publish

on:
  release:
    types: [published]

jobs:
  publish:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write          # enables npm provenance
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          registry-url: 'https://registry.npmjs.org'
          cache: npm
      - run: npm ci
      - run: npm run build
      - run: npm publish --provenance
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

Tokens are secrets: never commit one, and revoke it immediately if it leaks.

## 8. Common pitfalls

| Symptom | Cause / fix |
| ------- | ----------- |
| `403 Forbidden - … publish over the previously published versions` | You forgot to bump the version (`npm version patch`). |
| `You must verify your email` | Verify via the email npm sent at signup. |
| `npm ERR! 429 Too Many Requests` / OTP issues | Retry with `npm publish --otp=<code>`. |
| Consumers get "Module not found" | The `exports` map and `files` must match real build output — run `npm pack --dry-run` and check `dist/`. |
| Types missing for `require()` users | Keep `dist/index.d.cts` in the tarball (tsup emits it). |
| Unpacked size exploded | Check that no source maps or test data snuck in; `files` field is the whitelist. |

## 9. After publishing

- `npm deprecate indo-id-parser@1.0.0 "message"` — if a release must be
  discouraged (versions cannot be deleted).
- Watch the GitHub Actions CI badge and the npm downloads chart.
- Tag releases (`npm version` already does) and write release notes from
  `CHANGELOG.md`.
