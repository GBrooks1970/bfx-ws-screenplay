# Recommendations

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:08Z
**Baseline:** `7a346eb` (`main`)

## Recommended Refactors

- **P1 - Harden `scripts/run-suite.ts` against stale reports and failed Cypress launches (Risk #1):** Delete `reports/cucumber-report.json` (`rmSync(..., { force: true })`) before calling `cypress.run()`, short-circuit immediately on `isFailedRun(results)` without reading any report, merge forwarded `--env` flags instead of overwriting them, and extract an injectable seam for unit tests covering stale, missing, empty, and malformed report cases (delivering and strengthening backlog Potential Next Step 2).
- **P1 - Schema-validate snapshots inside the ADR-008/ADR-010 timeout classifiers (Risk #3):** Pass each channel's existing schema guard (`isTickerFields`, `isTradeFields`, `isBookLevel`, `isCandleFields`) into `onChannelObservationTimeout` and `onTradeObservationTimeout` so `snapshotReceived` is true only when a genuine schema-valid snapshot arrived, and detect malformed buffered snapshots/`tu` frames in `classifyTradeStarvation.ts` instead of hardcoding `malformedFrameSeen: false`. Add unit tests for both gatherers and include them in `test:unit:coverage`.
- **P2 - Fix `scripts/diagnose-orderbook-checksum.ts` frame parsing and contract accuracy (Risk #5):** Restrict `seq` extraction on `'cs'` frames to `frame.length >= 4` (`frame[3]`) so 3-element unsequenced checksum frames never misread the CRC as a sequence number, validate `conf` ack `status === 'OK'` and `flags === COMBINED_DIAGNOSTIC_CONF`, validate CLI numeric arguments, and either capture bounded raw wire text on mismatch or align the docstrings with actual behaviour.
- **P2 - Close ADR-010 wait gaps and SDD SPEC-004 parity (Risk #4):** Wire `onChannelObservationTimeout` (`quietFloor: 1`) into `ObserveBookUpdates` and add an active-trade vs silent-channel timeout classifier to `HeartbeatsObservedOn`. Reconcile SPEC-004's omitted Scenario Outline (`tETHUSD` / precision-frequency-depth) either by implementing it or recording an ADR change note and pruning dead `SYMBOLS.secondary`.
- **P3 - Clean up minor transport, layering, and CI parity rough edges (Risks #7, #8):** Attach a no-op `'error'` listener after `removeAllListeners()` before `terminate()`/`close()` in `node-driver/driver.ts`, move `candlesRespectOhlcInvariants` out of `cypress/schemas/candlesChannel.ts` to keep schemas Screenplay-free, reconcile `isTickerFields` comments vs length check, add `concurrency` and `lint:kanban` to CI's `extended` job, add job-level `timeout-minutes` to `pages.yml`, and align `docs/project-contract.md` gates with `ci.yml`.

## Next Steps

- **Step 1 (Immediate -- Governance Reconciliation, Risk #2):** Merge or supersede open PR #55 (DEP-04 resolved) and draft PR #58 (LIFECYCLE-PILOTS delivery), reconcile LIVE-01 in `docs/backlog.md` with PR #56 (`bca0d11`) and the six consecutive green nightly runs, update `README.md` (`ws@8.23.1`, `12 MODERATE`, ADR-007..009 table rows, hand-baked repo URL), `SPECIFICATION.md` (`ADR-001..010`), `ADR-005` (`45 s`), `pages.yml` header comment, and local `file:///d:/...` walkthrough links, then regenerate and verify `bfx-ws-screenplay_implementation-kanban_v1.html` with `npm run kanban:sync && npm run lint:kanban`.
- **Step 2 (Immediate -- Local Workspace Hygiene):** Run `npm ci` in the local checkout so `node_modules/` reflects `package-lock.json` (`ws@8.23.1` and `cross-spawn@7.1.2` rather than stale `ws@8.21.0`).
- **Step 3 (Next Sprint -- Safety-Critical Gate and Classifier Fixes):** Raise a saved implementation plan for Risk #1 (`run-suite.ts` fail-closed fix + unit tests, absorbing backlog Potential Next Step 2) and Risk #3 (timeout-classifier snapshot validation + unit tests), followed by Risk #5 (`diagnose-orderbook-checksum.ts` bug fix).
- **Step 4 (Next Sprint -- Dependency Maintenance under DEP-03 & Risk #1):** Assess refreshing `eslint` / `@eslint/js` / `typescript-eslint` within their current majors to reduce the 12 moderate DEP-03 findings immediately, and schedule the owner decision on retiring Node 20 to unlock Cypress 16 + cucumber-preprocessor 28.

## Future Project Ideas

- **Local deterministic WebSocket replay server for offline `@extended` smoke-testing:** Add an opt-in local mock/replay `ws` server driven by `test/fixtures/frames.fixtures.json` and `test/fixtures/live-01/*.json` so all 23 Cypress/Cucumber scenarios (including failure-injection scenarios for `EnvironmentBlockedError`, malformed snapshots, and checksum mismatches) can run deterministically on PRs without touching the live Bitfinex feed.
- **Implement stretch unit `SPEC-007` (Sequencing):** The `SEQ_ALL` (`65536`) flag plumbing and monotonicity helper already exist out-of-band in `scripts/diagnose-orderbook-checksum.ts`, making formal SDD promotion of `SPEC-007` low-cost if desired for interview depth.
- **Lockfile-pinned Kanban tooling and CI formatting gate:** Pin `portfolio-kanban-generator@1.2.0` in `devDependencies` (if audit-clean) and wire `prettier --check` into `ci.yml` so every CI check is 100% deterministic, offline-reproducible after `npm ci`, and format-verified.
- **Cross-channel multi-symbol parameterisation:** Extend `SPEC-004` (or a dedicated `@extended` matrix) with a Scenario Outline across `tBTCUSD` and `tETHUSD` and multiple precision/length settings (`P0`/`P1`, `25`/`100`) to showcase Bitfinex book aggregation rules and eliminate unused `SYMBOLS.secondary`.

## Recorded Open Questions (Unattended Review)

Because this review ran unattended, the following owner decisions are recorded rather than assumed:

- **Q1 (LIVE-01 lifecycle status):** Commit `bca0d11` (PR #56) fixed the sub-`1e-6` amount serialisation rule (`ADR-007`), both archived captures replay 10/10 Bitfinex CRCs, and six consecutive scheduled nightly `@extended` runs on `main` (7-12 December 2026) have passed. Should `LIVE-01` move to Resolved Risks in `docs/backlog.md`, or stay open in a Monitoring state until a live run containing a sub-`1e-6` checksum snapshot is explicitly observed?
- **Q2 (Open reconciliation PRs #55 and #58):** Should PR #55 (`docs(dep-04): record ws/cross-spawn audit repair as resolved`) and draft PR #58 (`Record verified delivery of the standalone workflow in #57`) be merged individually, or superseded by a single combined governance reconciliation PR covering DEP-04, LIVE-01, LIFECYCLE-PILOTS, `README.md`, and the Kanban board?
- **Q3 (SPEC-004 Scenario Outline & `SYMBOLS.secondary`):** Should `SPEC-004-book-channel.feature` be extended to include the parameterised Scenario Outline (`tETHUSD`, precision/frequency/length) specified in `SPECIFICATION.md` lines 282 and 324, or should an ADR formally record the single-pair `P0/F0/25` scope and remove dead `SYMBOLS.secondary`?
- **Q4 (Node 20 retirement & Cypress 16 migration -- backlog Risk #1):** Upstream Node 20 reached EOL in April 2026. Is the owner ready to raise `package.json#engines` (`>=22` or `>=24`) and update `ADR-009` so the pinned trio can move to Cypress 16 + `@badeball/cypress-cucumber-preprocessor@28` (and address Cypress's `allowCypressEnv` deprecation)?
- **Q5 (DEP-03 non-trio ESLint refresh):** Should exact dev pins for `eslint` / `@eslint/js` / `typescript-eslint` be updated within their current majors to clear the `minimatch`-chain moderate advisories (`npm audit` cites `typescript-eslint@8.75.0`) ahead of any Cypress/Node migration?

---

[<- Previous: Cross-Cutting Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)
