# Annex: Metrics, Validation, Contradictions and Dependency Audit

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:08Z
**Baseline:** `7a346eb` (`main`, post PR #59)
**Environment:** Windows, Node `v24.18.0`, npm `11.16.0`

---

## 1. Local Validation Command Results

| Command | Exit | Result | Details |
|---|---|---|---|
| `npm run typecheck` | `0` | PASS | `tsc --noEmit` clean across `cypress/`, `node-driver/`, `scripts/`, `test/`, `cypress.config.ts` |
| `npm run lint` | `0` | PASS | `eslint .` clean, zero errors/warnings |
| `npm run test:unit:coverage` | `0` | PASS | 153/153 tests passing across 40 suites (2669 ms); 97.28% lines, **94.62% branches** (floor 80%), 92.97% functions |
| `npm run audit:ci` | `0` | PASS | `npm audit --audit-level=high`: 0 CRITICAL, 0 HIGH (12 MODERATE below threshold) |
| `npm audit` | `1` | 12 MODERATE | `glob <=14.0.5` + `minimatch 7.0.0 - 11.0.7` chains (DEP-03) |
| `npm run lint:kanban` | `0` | PASS | `kanban: in sync -- 24 ticket(s), 2 Backlog / 2 In Progress / 20 Done.` |
| `npm run test:smoke` | `0` | PASS | Live Bitfinex public WS API v2: 8/8 passing in 9 s (`SPEC-001` 5/5 in 1 s, `SPEC-002` 3/3 in 7 s); emitted Cypress `allowCypressEnv` deprecation warning |

Note on local `node_modules`: `npm ls` reported `ws@8.21.0 invalid: "8.23.1"` and `cross-spawn@7.0.6` in the pre-existing local `node_modules/` directory while `package.json` and `package-lock.json` pin `ws@8.23.1` and `cross-spawn@7.1.2`. No `npm ci` mutation was performed during this read-only code review.

## 2. GitHub Actions and Pull Request Snapshot (Verified via `gh`)

Recent `main` CI runs (`gh run list --branch main --limit 10`):

| Run ID | Date (UTC) | Trigger | Result | Duration | Notes |
|---|---|---|---|---|---|
| `49120011782` | 2026-12-13T14:13Z | push (PR #59) | success | 1m45s | `smoke` green on `7a346eb` |
| `49000417774` | 2026-12-12T16:54Z | schedule | success | 2m51s | Nightly `@extended` #6 green post PR #56 |
| `48844452369` | 2026-12-11T18:10Z | schedule | success | 3m17s | Nightly `@extended` #5 green post PR #56 |
| `48598139218` | 2026-12-10T16:52Z | schedule | success | 2m58s | Nightly `@extended` #4 green post PR #56 |
| `48329248174` | 2026-12-09T14:52Z | schedule | success | 2m53s | Nightly `@extended` #3 green post PR #56 |
| `48107335621` | 2026-12-08T16:33Z | push (PR #57) | success | 1m57s | `smoke` green on `96fac45` |
| `48067772037` | 2026-12-08T13:13Z | schedule | success | 2m47s | Nightly `@extended` #2 green post PR #56 |
| `47811274276` | 2026-12-07T11:33Z | schedule | success | 3m09s | Nightly `@extended` #1 green post PR #56 |
| `47651521569` | 2026-12-06T12:50Z | push (PR #56) | success | 1m20s | `smoke` green on `bca0d11` (LIVE-01 fix) |
| `47638187253` | 2026-12-06T10:23Z | schedule | failure | 3m32s | Captured 2026-12-06 `1e-8` LIVE-01 recurrence |

Open Pull Requests (`gh pr list --state open`):

- **PR #55** (OPEN, 2026-12-05, branch `claude/dep-04-resolved-20261205`): `docs(dep-04): record ws/cross-spawn audit repair as resolved`
- **PR #58** (DRAFT, 2026-12-08, branch `codex/lifecycle-pilot-delivery`): `Record verified delivery of the standalone workflow in #57`

## 3. Unit Branch-Coverage Breakdown (`npm run test:unit:coverage`)

| File | Line % | Branch % | Funcs % |
|---|---:|---:|---:|
| `cypress/schemas/bookChannel.ts` | 100.00 | 96.00 | 100.00 |
| `cypress/schemas/candlesChannel.ts` | 84.62 | 92.59 | 66.67 |
| `cypress/schemas/channelFrames.ts` | 100.00 | 91.30 | 100.00 |
| `cypress/schemas/confEvent.ts` | 100.00 | 94.12 | 100.00 |
| `cypress/schemas/errorEvent.ts` | 100.00 | 93.75 | 100.00 |
| `cypress/schemas/index.ts` | 85.42 | 96.43 | 82.86 |
| `cypress/schemas/infoEvent.ts` | 100.00 | 94.44 | 100.00 |
| `cypress/schemas/pongEvent.ts` | 90.91 | 93.33 | 100.00 |
| `cypress/schemas/subscribedAck.ts` | 100.00 | 93.75 | 100.00 |
| `cypress/schemas/tickerChannel.ts` | 100.00 | 86.67 | 81.82 |
| `cypress/schemas/tradesChannel.ts` | 100.00 | 94.74 | 75.00 |
| `cypress/schemas/unsubscribedAck.ts` | 100.00 | 92.86 | 100.00 |
| `cypress/support/books/crc32.ts` | 100.00 | 93.75 | 100.00 |
| `cypress/support/books/index.ts` | 100.00 | 100.00 | 100.00 |
| `cypress/support/books/invariants.ts` | 100.00 | 96.97 | 100.00 |
| `cypress/support/books/orderBook.ts` | 99.35 | 95.16 | 100.00 |
| `cypress/support/screenplay/core/errors.ts` | 100.00 | 95.00 | 100.00 |
| `cypress/support/screenplay/questions/checksumDiagnostics.ts` | 95.16 | 85.71 | 100.00 |
| `cypress/support/screenplay/questions/checksumReplay.ts` | 99.66 | 98.40 | 96.67 |
| `cypress/support/screenplay/streams/channelWindowDiagnostics.ts` | 100.00 | 90.91 | 100.00 |
| `cypress/support/screenplay/trades/tradeStreamDiagnostics.ts` | 100.00 | 90.91 | 100.00 |
| `node-driver/driver.ts` | 97.14 | 91.67 | 86.84 |
| `node-driver/predicates.ts` | 96.77 | 97.92 | 100.00 |
| `scripts/environmentBlockedGate.ts` | 92.09 | 91.67 | 88.89 |
| **All included files** | **97.28** | **94.62** | **92.97** |

## 4. Backlog and Documentation vs `main` Contradiction Matrix

| Artefact | File:Line | Current Claim on `main` | Verified Reality on `main` (`7a346eb`) |
|---|---|---|---|
| DEP-04 status | [docs/backlog.md](../../../docs/backlog.md) (lines 41-50, 384) | HIGH (Score 20), `IN PROGRESS`, awaiting review/push/merge | Merged 2026-12-05 in PR #54 (`55bbd04`); `ws@8.23.1`, `cross-spawn@7.1.2`, `audit:ci` passing; PR #55 reconciliation still open |
| DEP-04 audit status | [dependency-audit-policy.md](../../../docs/dependency-audit-policy.md) (line 27) | `"Until that branch merges, main remains red."` | `main` has passed 9 consecutive CI runs since PR #54 |
| DEP-04 plan index | [implementation-plans/_index.md](../../../docs/implementation-plans/_index.md) (line 20) | `"awaiting push, PR and merge"` | Merged as `55bbd04` (PR #54) |
| README pin & audit | [README.md](../../../README.md) (lines 200, 206) | `ws 8.21.0`; `"As of 7 November 2026 ... 19 MODERATE"` | `package.json` pins `ws 8.23.1`; `npm audit` reports `12 MODERATE` |
| LIVE-01 status | [docs/backlog.md](../../../docs/backlog.md) (lines 57-121, 385) | `NEEDS INVESTIGATION (root cause unresolved)`; last update `2026-11-24` | PR #56 (`bca0d11`, 2026-12-06) implemented revised ADR-007 small-amount rule, pinned 2026-12-06 capture, matches 10/10 CRCs, 6 green nightlies |
| LIFECYCLE-PILOTS | [implementation-plans/_index.md](../../../docs/implementation-plans/_index.md) (lines 8, 14) | `"Delivery in progress"` | PR #57 (`96fac45`) merged 2026-12-08; draft PR #58 unmerged |
| Published Kanban | [bfx-ws-screenplay_implementation-kanban_v1.html](../../../bfx-ws-screenplay_implementation-kanban_v1.html) | `DEP-04` In Progress (HIGH), `LIVE-01` Backlog (MEDIUM) | Matches stale `docs/backlog.md` rather than merged `main` |
| README ADR table | [README.md](../../../README.md) (lines 88-96) | Lists ADR-001..006 and ADR-010 only | `docs/adr/` contains ADR-001 through ADR-010 (ADR-007/008/009 omitted from table) |
| Spec ADR range | [SPECIFICATION.md](../../../SPECIFICATION.md) (line 14) | `docs/adr/ADR-001..009` | `ADR-010` exists and governs build gating |
| Heartbeat timeout | [ADR-005](../../../docs/adr/ADR-005-time-and-flake-policy.md) (line 10) | `30-second constant` | `config/index.ts` (line 28) sets `heartbeatWaitMs: 45_000` |
| SPEC-004 outline | [SPECIFICATION.md](../../../SPECIFICATION.md) (lines 282, 324) | Scenario Outline + `tETHUSD` secondary pair | `SPEC-004` hardcodes `tBTCUSD` `P0/F0/25`; `SYMBOLS.secondary` unused |
| Contract gates | [project-contract.md](../../../docs/project-contract.md) (lines 5-7) | 3 gates (`typecheck`, `lint`, `test:smoke`) | `ci.yml` enforces 6 gates (+ `audit:ci`, `lint:kanban`, `test:unit:coverage`) |
| Pages comment | [pages.yml](../../../.github/workflows/pages.yml) (lines 4-5) | `"17 tickets, 16 of them Done"` | Board has 24 tickets (20 Done, 2 In Progress, 2 Backlog) |
| Hand-baked URL | [README.md](../../../README.md) (line 61), [ADR-002](../../../docs/adr/ADR-002-screenplay-in-house.md) (line 12) | `GBrooks1970/hand-baked-screenplay-pattern` | Portfolio registry lists `NeoCognitus70/hand-baked-screenplay-pattern` |
| Local file links | [2026-11-07_live-01-diagnostic-harness-and-handover-v10.md](../../../docs/walkthroughs/2026-11-07_live-01-diagnostic-harness-and-handover-v10.md) (lines 13-21) | 9 `file:///d:/_CLAUDE_COWORK/...` links | Non-portable local Windows paths in a public repo |

## 5. Dependency, Security, and Licence Inventory

- **Declared licence:** MIT ([LICENSE](../../../LICENSE) lines 1-21; [package.json](../../../package.json) line 7).
- **Secrets scan:** Zero API keys, tokens, passwords, or private credentials found in tracked files.
- **Direct devDependencies ([package.json](../../../package.json) lines 36-50, all exact-pinned):**
  - `@badeball/cypress-cucumber-preprocessor@25.0.0`, `@bahmutov/cypress-esbuild-preprocessor@2.2.8`, `cypress@15.17.0`, `esbuild@0.28.1` (pinned trio -- backlog Risk #1)
  - `ws@8.23.1` (`@types/ws@8.18.1`), `typescript@5.9.3`, `@types/node@26.1.0`, `tsx@4.23.0`
  - `eslint@10.6.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.62.1`, `prettier@3.9.4`
- **Root npm overrides ([package.json](../../../package.json) lines 11-21):** `mocha.diff@^8.0.3`, `mocha.serialize-javascript@^7.0.5`, `postcss@8.5.24`, `brace-expansion@^5.0.12`, `js-yaml@^4.3.2`, `nanoid@^3.3.18`, `browserslist@^4.28.8`.
- **Active `npm audit` moderate advisories (12 affected package entries, 0 CRITICAL / 0 HIGH / 0 LOW):**
  - `glob <=14.0.5` (`node_modules/glob`, `node_modules/mocha/node_modules/glob`, propagating to `mocha`): `GHSA-3g3m-2fjr-6pw4`, `GHSA-qxr8-q827-836c`, `GHSA-c6wh-w8c3-cv3g`.
  - `minimatch 7.0.0 - 11.0.7` (`node_modules/minimatch`, `node_modules/mocha/node_modules/minimatch`, propagating to `@eslint/config-array`, `@typescript-eslint/{eslint-plugin,parser,type-utils,typescript-estree,utils}`, `typescript-eslint`, `eslint`, `find-cypress-specs`, `mocha`): `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`.

---

[<- Previous: Migration Plans](../07_MIGRATION_PLANS.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md)
