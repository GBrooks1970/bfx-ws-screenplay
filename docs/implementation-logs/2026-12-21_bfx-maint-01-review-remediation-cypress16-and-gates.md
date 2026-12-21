# BFX-MAINT-01 review remediation, Node 20 retirement, Cypress 16 migration, and CI hardening: 2026-12-21

## Session Summary

Executed the owner-approved Tranche 2 maintenance plan [`BFX-MAINT-01 v1`](../implementation-plans/2026-12-21_bfx-maint-01-review-remediation-cypress16-and-gates.md) (approved 2026-12-21 by Gary Brooks with all residual local choices `Q1`-`Q5` confirmed as `(a)`, carrying forward `XPS-01 v1` Decisions D1, D2, D5, and D6, merge authority strictly `owner`) on branch `maint/bfx-maint-01-review-remediation-cypress16-gates` branched from `main` at `49ad91f`.

Every verified remaining finding from `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z/` (Risks #1-#8, net of concurrent merges PR #55 and PR #58) is remediated in logically isolated commits, verified locally across all positive gates and all 8 mandatory failing negative controls, and published in a single unmerged PR awaiting owner review and merge.

---

## Objectives

1. Record owner approval in `BFX-MAINT-01 v1` and `_index.md` as the first commit on the branch before touching ADRs, dependencies, or code.
2. Complete SDD/ADR prerequisites before code: retire EOL Node 20 in `ADR-009` (`engines.node: ">=24"`, `Q1(a)`), record `ADR-011` single-pair scope and prune dead `SYMBOLS.secondary` (`Q3(a)`), append `heartbeatWaitMs: 45_000` reconciliation note to `ADR-005`, fix `hand-baked-screenplay-pattern` URL in `ADR-002`, and reconcile `SPECIFICATION.md`.
3. Execute an isolated dependency and toolchain upgrade commit: `cypress@16.6.0`, `@badeball/cypress-cucumber-preprocessor@28.0.1`, `esbuild@0.28.2`, `eslint@10.17.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.76.0`, exact local `portfolio-kanban-generator@1.2.0` (removing `npx --yes`), pruning all six obsolete root overrides, and adding a single same-minor patch override `"semver": "^7.8.6"` for `@cucumber/cucumber@13.3.0`.
4. Harden `scripts/run-suite.ts` for Cypress 16 (`expose` instead of removed `env`), pre-run deletion of stale `reports/cucumber-report.json`, `isFailedRun()` short-circuit, injectable `runSuite()` seam, and P-15 negative controls (`test/unit/run-suite.test.ts`).
5. Schema-validate snapshots and `te`/`tu` frames in `classifyChannelStarvation.ts` and `classifyTradeStarvation.ts`, wire ADR-010 timeout classifiers into `ObserveBookUpdates.ts` (`quietFloor: 1`) and `HeartbeatsObservedOn.ts` (active-trade vs silent-channel classifier), and add `test/unit/timeout-classifiers.test.ts`.
6. Harden `scripts/diagnose-orderbook-checksum.ts` (per-shape `seq` extraction, `isConfEvent` ack validation, platform maintenance handling, positive-integer CLI validation, bounded raw-wire ring buffer) via pure helpers in `scripts/diagnoseChecksumHelpers.ts` and expanded unit tests.
7. Close Risk #7 hygiene: teardown `'error'` listener and named fallback constant in `node-driver/driver.ts`, extract `candlesRespectOhlcInvariants` out of `cypress/schemas/` into `cypress/support/candles/invariants.ts`, tighten `isTickerFields` against 16-element funding tickers while accommodating the live 11th-element payload, fix stale comment in `tradeStreamDiagnostics.ts`, and expand `test:unit:coverage`.
8. Add weekly scheduled `.github/workflows/dependency-audit.yml` (`XPS-01` D6) with fail-closed JSON evidence validation (`scripts/validateAuditEvidence.ts`), add `extended` concurrency + `lint:kanban` parity to `ci.yml`, add `timeout-minutes: 15` and count-agnostic header to `pages.yml`, SHA-pin all GitHub Actions across all workflows, and prove gates with `test/unit/workflow-gates.test.ts`.
9. Reconcile `docs/dependency-audit-policy.md`, `docs/project-contract.md`, `README.md`, `docs/backlog.md` (v27 -> v28 moving `LIVE-01` per `Q2(a)` and Risk #1 to Resolved Risks), perform link-only sanitisation of the 9 local links in the `2026-11-07` walkthrough (`Q5(a)`), and regenerate/verify the Kanban board offline.

---

## Local Verification Results (Node v24.18.0 / npm 11.16.0, 2026-12-21)

| Check / Gate | Before (`main` at `49ad91f`) | After (branch tip `93203e3`) | Status |
|---|---|---|---|
| `npm ls --depth=0` | Cypress 15.17.0 / preprocessor 25.0.0 / ESLint 10.6.0 / `npx --yes` | Cypress 16.6.0 / preprocessor 28.0.1 / ESLint 10.17.0 / local `portfolio-kanban-generator@1.2.0` (exit 0) | PASS |
| `npm audit --omit=dev` | 0 vulnerabilities | 0 vulnerabilities (exit 0) | PASS |
| `npm run audit:ci` | 0 HIGH/CRITICAL (15 MODERATE total pre-upgrade) | 0 HIGH/CRITICAL (exit 0); full lockfile reduced to **4 MODERATE** dev-only entries under `mocha@12` (405 lockfile entries / 380 installed packages) | PASS |
| `scripts/validateAuditEvidence.ts` (live JSON) | Not present | Validated `audit-full.json` (0/0/4/0/0/4) and `audit-prod.json` (0/0/0/0/0/0) cleanly | PASS |
| `npm run typecheck` | Pass | `tsc --noEmit` exit 0 | PASS |
| `npm run lint` | Pass (ESLint 10.6.0) | `eslint .` exit 0, 0 warnings (ESLint 10.17.0 + `typescript-eslint@8.76.0`) | PASS |
| `npm run lint:kanban` | `npx --yes` network fetch (24 tickets: 2 Backlog / 1 In Progress / 21 Done) | Offline via local `generate-kanban` (exit 0; 25 tickets: 1 In Progress / 24 Done; `payload-tickets` and `"id":"RISK-1"` present) | PASS |
| `npm run test:unit:coverage` | 153/153 tests (40 suites); 94.62% branch coverage | **199/199 tests (56 suites), 0 failed**; **97.88% line / 94.28% branch / 93.63% func** (floor >= 80%, 27 covered files) | PASS |
| `npm run test:smoke` (live Bitfinex) | 8/8 on Cypress 15.17.0 (`allowCypressEnv` deprecation warning) | **8/8 passed (00:12)** on Cypress 16.6.0 + preprocessor 28.0.1, **0 blocked, 0 `allowCypressEnv` warnings** | PASS |

---

## Mandatory Failing Negative Controls (All 8 Proved)

| # | Control | Proof location | Result |
|---|---|---|---|
| NC1 | Stale environment-blocked report + `CypressFailedRunResult` or no-report crash | `test/unit/run-suite.test.ts` (NC1a, NC1b, NC1c) | PASS (stale report deleted before launch; `readReport` bypassed on `CypressFailedRunResult`; returns exit 1) |
| NC2 | Missing, empty (`""`), truncated (`"{bad"`), and non-array (`"{}"`) report inputs | `test/unit/run-suite.test.ts` (NC2) | PASS (all 4 inputs return exit 1 when `totalFailed > 0`) |
| NC3 | Malformed ticker/candle/book/trade snapshot, lone `cs` frame, or malformed `tu`/`te` frame | `test/unit/timeout-classifiers.test.ts` (NC3a, NC3b, NC3c) | PASS (all throw `AssertionError`, never `EnvironmentBlockedError`) |
| NC4 | Silent quiet-symbol heartbeat channel (0 `hb`, 0 `te`/`tu`) vs active market (>0 trades) | `test/unit/timeout-classifiers.test.ts` (NC4) | PASS (silent throws `AssertionError`; active with valid snapshot throws `EnvironmentBlockedError`) |
| NC5 | Unsequenced 3-element `[42, 'cs', -1807767595]` frame & invalid CLI args (`--count=0`, `--timeout=abc`) | `test/unit/diagnose-checksum.test.ts` (NC5a, NC5b) | PASS (`seq: undefined`, never CRC; invalid flags throw) |
| NC6 | 16-element funding ticker & invalid 11th element (`1.5`, `'extra'`, `NaN`) | `test/unit/schema-guards.test.ts` (NC6) | PASS (`isTickerFields` returns `false` on all) |
| NC7 | Unpinned `@v6` action tag, `npx --yes`, missing `timeout-minutes` / `permissions` / `concurrency`, malformed audit JSON | `test/unit/workflow-gates.test.ts` (NC7a, NC7b) | PASS (all rejected) |
| NC8 | Offline Kanban drift gate with deliberately diverged board | Direct CLI proof against `bfx-ws-screenplay_implementation-kanban_v1.html` | PASS (`npm run lint:kanban` exited 1 without `npx`; exited 0 after restore) |

---

## Empirical Discoveries and Decisions

1. **Cypress 16.6.0 `expose` API shape (`scripts/run-suite.ts`):** Runtime inspection of `node_modules/cypress/dist/` revealed two upstream nuances: (a) `cypress.cli.parseRunArguments(['cypress', 'run', '--expose', 'foo=bar'])` returns `{ expose: 'foo=bar' }` (a string), while `cypress.run()` runs `normalizeModuleOptions` (`JSON.stringify` on objects) and forwards `--expose`; (b) Cypress 16.6.0's `cypress-npm-api.d.ts` has not yet added `expose` to `CypressCommonOptions`. `scripts/run-suite.ts` defines a strict `SuiteRunOptions` intersection (zero `any`) plus `parseExposeOption()` to normalise both CLI string and object forms before merging `tags`. Verified live: 8/8 `@smoke` pass with zero `allowCypressEnv` warnings.
2. **Local Kanban CLI binary name (`package.json`):** Installing `portfolio-kanban-generator@1.2.0` exposes bin `generate-kanban` (not `portfolio-kanban-generator`). Updating `lint:kanban` and `kanban:sync` to invoke `generate-kanban` directly runs 100% offline with zero `npx` calls.
3. **Preserving `"id":"RISK-1"` on the Kanban board for `pages.yml`:** Inspecting `portfolio-kanban-generator`'s `risk-block` adapter confirmed that score-bearing headings (`#### Risk #1: ... - Score: 5`) inside `### Resolved Risks` retain ID `"RISK-1"` while transitioning status to `"Done"`, preserving `.github/workflows/pages.yml`'s `grep -q '"id":"RISK-1"'` smoke assertion without weakening it.
4. **Live Bitfinex ticker 11th-element evolution (`cypress/schemas/tickerChannel.ts`):** Running live `npm run test:smoke` caught a real wire-format change between July 2026 (`null` at index 10) and 21 December 2026 (live `tBTCUSD` now sends a finite integer timestamp at index 10, e.g. `1358182043000`). A targeted read-only probe confirmed length 11 with integer index 10. `isTickerFields` was refined in commit `93203e3` to accept length 10 OR length 11 where `payload[10]` is `null` or a finite integer, while strictly rejecting 16-element funding tickers and non-null/non-integer 11th elements.
5. **Audit residue transparency (`DEP-03`):** Upgrading ESLint 10.17, `typescript-eslint` 8.76, Cypress 16.6, preprocessor 28.0.1, and adding the single same-minor `"semver": "^7.8.6"` override reduced full-lockfile moderates from 15 to 4 (strictly dev-only inside `mocha@12`: `glob@13.0.7`, `minimatch@10.2.6`, `mocha@12.0.3`, `@badeball/cypress-cucumber-preprocessor@28.0.1`), with zero production and zero HIGH/CRITICAL vulnerabilities. Unverified cross-major `glob`/`minimatch` overrides inside `mocha@12` were deliberately not forced.

---

## Commit Sequence on Branch `maint/bfx-maint-01-review-remediation-cypress16-gates`

1. `d656439` - `docs(plan): record owner approval of BFX-MAINT-01 v1`
2. `be58c98` - `docs(adr,spec): retire Node 20 in ADR-009, record ADR-011 single-pair scope, and reconcile SDD`
3. `e3a755f` - `chore(deps): upgrade to Cypress 16.6, preprocessor 28.0.1, ESLint 10.17, Node >=24, and local Kanban pin`
4. `9333837` - `fix(runner): harden scripts/run-suite.ts for Cypress 16 expose and fail-closed gating`
5. `d449d35` - `fix(screenplay): schema-validate timeout classifiers and wire ADR-010 into book updates and heartbeats`
6. `5056671` - `fix(diagnostics): harden diagnose-orderbook-checksum frame parsing, conf ack, maintenance handling, and raw wire buffer`
7. `88cbeb0` - `refactor(hygiene): add driver teardown error guard, layer candle invariants, tighten ticker guard, and expand coverage`
8. `99b102e` - `ci(workflows): add weekly dependency-audit workflow, SHA-pin actions, and harden CI/Pages gates`
9. `55e9b01` - `docs(governance): reconcile backlog v28, audit policy, contract, README, walkthrough links, and Kanban board`
10. `93203e3` - `fix(schema): accept live 11th-element integer timestamp in isTickerFields while rejecting funding tickers`

---

## Next Steps

- Push branch and open ONE unmerged PR targeting `main` (owner Gary Brooks retains sole merge authority).
- Verify PR CI (`ci.yml` `smoke` job and `dependency-audit.yml` PR job) plus one bounded `workflow_dispatch` `@extended` run on the branch.
- Post-merge (owner action): update `BFX-MAINT-01 v1` status to `implemented`, refresh paired handover `v12` in `test-automation-portfolio`, and optionally sync `portfolio-prompts/registry.yml` gates.
