# Security Policy

## Supported versions

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Reporting a vulnerability

Please report vulnerabilities privately via GitHub's *Report a vulnerability*
button on the repository's Security tab (or email the maintainers if you
cannot use GitHub). Include:

- A description of the issue and its impact.
- Steps or a minimal reproduction.
- The versions affected.

We aim to acknowledge reports within 7 days and publish a fix or an
assessment within 30 days.

## Scope and security design

`indo-id-parser` is an **offline parser**. Its attack surface is deliberately
small:

- **Zero runtime dependencies** — no transitive supply chain.
- **No network access** — the library performs no HTTP requests, DNS lookups,
  or telemetry.
- **No logging or storage** — input is processed in memory and discarded; the
  library keeps no global state (dataset indexes are cached per dataset
  object via a `WeakMap` and contain no NIK data).
- **No code execution from data** — region data files are plain arrays and
  string rows; malformed custom datasets are rejected with `NIKError`
  (`INVALID_INPUT`) rather than partially applied.

### Not vulnerabilities

- "The parser accepted a NIK that later turned out to be fake" — the library
  does not (and cannot) verify issuance against Dukcapil; it validates
  structure and interprets encoded data. This is documented, intended
  behaviour.
- Unknown region codes producing warnings — snapshot datasets cannot cover
  every future administrative change. Use `strictRegion: true` if your
  pipeline needs fatal behaviour.

## Handling personal data in your application

This library never logs or stores NIKs, but your application still processes
identity numbers. Minimise risk: collect NIKs only when required, restrict
storage and logging, and comply with Indonesia's PDP Law (UU No. 27/2022) and
any other applicable regulations.
