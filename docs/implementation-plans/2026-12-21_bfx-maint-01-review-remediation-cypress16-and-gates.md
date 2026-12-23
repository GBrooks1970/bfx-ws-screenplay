---
version: 1
created: 2026-12-21T16:35Z
updated: 2026-12-23T10:48Z
project: bfx-ws-screenplay
type: implementation-plan
item: BFX-MAINT-01
status: implemented
approved: "2026-12-21"
approved-by: Gary Brooks
merge-authority: owner
delivered: "2026-12-23"
delivered-by: Antigravity (merged on owner authority)
pull-request: GBrooks1970/bfx-ws-screenplay#62
merge-commit: 0f7d0c8
language: en-GB
---

# Implementation plan: BFX-MAINT-01 - Review remediation, Node 20 retirement, Cypress 16 migration, and CI hardening

**Goal.** Deliver one consolidated Tranche 2 maintenance PR for `bfx-ws-screenplay` under approved portfolio umbrella plan `XPS-01 v1` (2026-12-14, Decisions D1, D2, D5, D6), remediating every verified remaining finding from the merged [Antigravity Gemini 4 v1 code review](../../.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z/01_EXECUTIVE_SUMMARY.md) (Risks #1-#8, net of concurrent merges PR #55 and PR #58), retiring EOL Node 20 via `ADR-009`, upgrading the pinned Cypress/Cucumber/ESLint toolchain to Cypress 16 + `@badeball/cypress-cucumber-preprocessor` 28, adding the portfolio-standard weekly scheduled dependency-audit workflow, hardening fail-closed build and timeout gates with negative controls, and reconciling remaining backlog, README, contract, and Kanban drift.

  - **In scope:**
    - **SDD / ADR prerequisites (first):** Revise `docs/adr/ADR-009-node-support-baseline.md` to retire EOL Node 20 (`XPS-01` D5; exact floor confirmed under Q1); record `docs/adr/ADR-011-spec-004-single-pair-scope.md` (or implement the SPEC-004 Scenario Outline per Q3); append the `heartbeatWaitMs: 45_000` reconciliation note to `docs/adr/ADR-005-time-and-flake-policy.md`; fix the `hand-baked-screenplay-pattern` URL in `docs/adr/ADR-002-screenplay-in-house.md`.
    - **Toolchain upgrade, `expose` migration, and audit hygiene (Risk #6, Backlog Risk #1, `DEP-03`, `XPS-01` D5 & Theme 5):** Update `package.json#engines`, upgrade exact dev pins to `cypress@16.6.0`, `@badeball/cypress-cucumber-preprocessor@28.0.1`, `esbuild@0.28.2`, `eslint@10.17.0`, and `typescript-eslint@8.76.0` (retaining `@bahmutov/cypress-esbuild-preprocessor@2.2.8` and `@eslint/js@10.0.1`), migrate `scripts/run-suite.ts` from removed Cypress `env` to `expose`, prune obsolete/downgrading root `overrides`, evaluate a safe `semver@^7.8.6` patch override if `@cucumber/cucumber@13.3.0` still pins `7.8.5`, add `portfolio-kanban-generator@1.2.0` to `devDependencies` (removing `npx --yes` from `lint:kanban`/`kanban:sync`), and refresh `docs/dependency-audit-policy.md` with exact post-upgrade audit evidence.
    - **Fail-closed suite runner and P-15 negative controls (Risk #1 HIGH, Backlog Potential Next Step 2, `XPS-01` Theme 2):** Delete stale `reports/cucumber-report.json` before `cypress.run()`, short-circuit non-zero on `isFailedRun(results)` without reading any report, merge forwarded `--expose` options alongside `tags`, extract an injectable `runSuite()` seam, add unit tests with mandatory failing negative controls in `test/unit/run-suite.test.ts`, and include `scripts/run-suite.ts` in `test:unit:coverage`.
    - **Schema-validated timeout classifiers and ADR-010 wait coverage (Risks #3, #4, `XPS-01` Theme 2):** Pass channel snapshot validators into `classifyChannelStarvation.ts`, validate snapshot and `te`/`tu` frames in `classifyTradeStarvation.ts` so ADR-008's `malformed` product-failure branch is reachable, wire `onChannelObservationTimeout` (`quietFloor: 1`) into `ObserveBookUpdates.ts`, add an active-trade vs silent-channel timeout classifier to `HeartbeatsObservedOn.ts`, unit-test all gatherers with failing negative controls, and include them in `test:unit:coverage`.
    - **Out-of-band checksum diagnostic probe fixes (Risk #5, `XPS-01` Theme 3):** Fix `parseSequencedFrame` in `scripts/diagnose-orderbook-checksum.ts` so 3-element unsequenced `cs` frames never misread the CRC as `seq`, validate `conf` ack `status`/`flags` via `isConfEvent`, handle platform maintenance codes, validate positive integer CLI args, retain a bounded ring buffer of raw wire text printed on mismatch, add unit tests, and include its pure helpers in `test:unit:coverage`.
    - **Localised transport, schema, and coverage hygiene (Risk #7):** Attach a no-op `'error'` listener after `removeAllListeners()` before `terminate()`/`close()` in `node-driver/driver.ts` (with unit test), extract `candlesRespectOhlcInvariants` out of `cypress/schemas/candlesChannel.ts` into `cypress/support/candles/invariants.ts`, tighten `isTickerFields` to reject 16-element funding tickers while allowing length 10 or length 11 with trailing `null`, fix the stale comment in `tradeStreamDiagnostics.ts`, and add `bookFolding.ts` to `test:unit:coverage`.
    - **CI workflow parity, SHA pinning, and weekly dependency audit (Risks #6, #8, `XPS-01` D6 & Theme 5):** Add `.github/workflows/dependency-audit.yml` (Mondays 06:00 UTC, `workflow_dispatch`, PR path filter, `contents: read`, `concurrency`, `timeout-minutes: 10`, lock-only JSON evidence + fail-closed schema validation, `npm audit --omit=dev` and `npm run audit:ci`, artifact upload, job summary); add `concurrency` and `lint:kanban` to `extended` in `.github/workflows/ci.yml`; add job-level `timeout-minutes: 15` and update the stale ticket-count comment in `.github/workflows/pages.yml`; pin all GitHub Actions across all three workflows to verified 40-char commit SHAs; add `test/unit/workflow-gates.test.ts` with failing negative controls.
    - **Remaining post-PR #55/#58 governance reconciliation (Risk #2 HIGH, `XPS-01` Theme 4 & Section D):** Reconcile `LIVE-01` (per Q2), Backlog Risk #1, `DEP-03`, Potential Next Step 2, and `BFX-MAINT-01` in `docs/backlog.md` (v27 -> v28); reconcile `README.md`, `SPECIFICATION.md` governance/Section 11 notes, and `docs/project-contract.md` (all 6 CI gates); optionally sanitise the 9 local `file:///d:/_CLAUDE_COWORK/` links in `docs/walkthroughs/2026-11-07_live-01-diagnostic-harness-and-handover-v10.md` (per Q5); regenerate `bfx-ws-screenplay_implementation-kanban_v1.html` with `npm run kanban:sync` and prove parity with `npm run lint:kanban`.
  - **Excluded / out of scope:**
    - Re-doing work already merged on `main` at `49ad91f` by **PR #55** (`DEP-04` resolved in `docs/backlog.md` v27, `docs/dependency-audit-policy.md`, `docs/implementation-plans/_index.md`, and the Kanban board) and **PR #58** (`LIFECYCLE-PILOTS` delivered in `_index.md`).
    - Implementing deferred stretch unit `SPEC-007` (Sequencing) or building an offline WebSocket replay mock server.
    - Weakening the flagship SPEC-004 five-consecutive-match CRC-32 contract or ADR-010's product-failure precedence.
    - Forcing unverified cross-major `overrides` (`glob@14/15` or `minimatch@11` under `mocha@12`) if live install shows upstream Mocha 12 incompatibility; moderate-only dev residue below `audit:ci`'s HIGH threshold will be recorded transparently rather than introducing breakage.
    - Merging any PR autonomously (owner retains merge authority) or editing unrelated portfolio repositories inside this project PR (paired handover v12 and `portfolio-prompts/registry.yml` sync follow post-merge).
  - **Acceptance criteria:**
    - `npm ci` followed by `npm run audit:ci`, `npm run typecheck`, `npm run lint`, `npm run lint:kanban` (offline via lockfile-pinned `portfolio-kanban-generator@1.2.0`), `npm run test:unit:coverage` (>=80% branch floor including newly added modules), and `npm run test:smoke` (zero `allowCypressEnv` warnings) all pass cleanly on Node 24.
    - Every mandatory failing negative control in Verification fails as expected when injected.
    - PR CI (`ci.yml` smoke job and `dependency-audit.yml` PR trigger) runs green; one dispatched live `@extended` run confirms all 23 scenarios under Cypress 16 + preprocessor 28 (reporting any ADR-010 `environment-blocked` outcomes separately).
    - Zero live contradictions remain between `docs/backlog.md`, `README.md`, `SPECIFICATION.md`, `docs/adr/`, `docs/dependency-audit-policy.md`, `docs/project-contract.md`, `docs/implementation-plans/_index.md`, and `bfx-ws-screenplay_implementation-kanban_v1.html`.

## Evidence gathered before planning

All evidence below was gathered read-only on 2026-12-21 against `bfx-ws-screenplay` `main` at `49ad91f7009a9650383f8eef09db733ad7ea45b4` (Windows, Node `v24.18.0`, npm `11.16.0`); no installs, builds, commits, or code edits were performed.

| Finding | Consequence for the plan |
|---|---|
| **Concurrent-merge delta verified (`git log c995467..49ad91f`, `gh pr list --state open`):** `main` fast-forwarded to `49ad91f` with **0 open PRs**. PR #58 (`4f7e600`, 2026-12-14) closed `LIFECYCLE-PILOTS` delivery drift in `docs/implementation-plans/_index.md`. PR #55 (`49ad91f`, 2026-12-14, merge `46ae530`) moved `DEP-04` to Resolved Risks in `docs/backlog.md` v27, updated `docs/dependency-audit-policy.md` and `_index.md`, and regenerated the Kanban board (`24 ticket(s), 2 Backlog / 1 In Progress / 21 Done`, CI `49383434798` and Pages `49383434858` green). | Exclude `DEP-04` and `LIFECYCLE-PILOTS` reconciliation from this plan; scope Risk #2 strictly to verified remaining drift (`LIVE-01`, `README.md`, `SPECIFICATION.md`, `ADR-002`, `ADR-005`, `docs/project-contract.md`, `pages.yml` comment, optional walkthrough link sanitisation). |
| **Live `npm audit --package-lock-only --json` (2026-12-21):** Exit `1`, **15 MODERATE**, 0 CRITICAL, 0 HIGH, 0 LOW (`audit:ci` passes). Compared with the 12 MODERATE review snapshot on 2026-12-13, a new moderate ReDoS advisory `GHSA-rfgr-cjwv-66j6` on `semver` (`6.0.0 - 6.3.1 \|\| 7.0.0 - 7.8.5`, fixed `>=7.8.6`) added 3 entries (`semver`, `@cucumber/cucumber`, `@badeball/cypress-cucumber-preprocessor`). Remaining roots are `minimatch` (`7.0.0 - 11.0.7`, `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`, fixed `>=11.0.8`) and `glob` (`<=14.0.5`, `GHSA-3g3m-2fjr-6pw4`, `GHSA-qxr8-q827-836c`, `GHSA-c6wh-w8c3-cv3g`). | Upgrading `eslint@10.17.0` and `typescript-eslint@8.76.0` resolves `minimatch@11.0.20` across the entire ESLint / `@typescript-eslint` tree. Upgrading preprocessor to `28.0.1` removes `find-cypress-specs` and upgrades `mocha` to `^12.0.0` (`12.0.3`, `glob@^13.0.0`, `minimatch@^10.2.2`, `diff@^9.0.0`, `js-yaml@^5.0.0`). Because `@cucumber/cucumber@13.3.0` still exact-pins `semver@7.8.5`, evaluate a safe `semver@^7.8.6` patch override during install; record any residual `mocha@12` `glob`/`minimatch` moderates honestly in `DEP-03`. |
| **Live upstream registry check (`npm view`, 2026-12-21):** `cypress@16.6.0` (`engines: ^22.0.0 \|\| ^24.0.0 \|\| >=26.0.0`), `@badeball/cypress-cucumber-preprocessor@28.0.1` (`engines: ^20.12.0 \|\| ^21.7.0 \|\| >=22`, peer `cypress` includes `^16.0.0`), `@bahmutov/cypress-esbuild-preprocessor@2.2.8` (latest, peer `esbuild >=0.17.0`), `esbuild@0.28.2`, `eslint@10.17.0` (`engines: ^20.19.0 \|\| ^22.13.0 \|\| >=24`), `@eslint/js@10.0.1`, `typescript-eslint@8.76.0`, `portfolio-kanban-generator@1.2.0` (`engines: >=18`, **zero dependencies**). | All pins are mutually compatible on Node 24 (`>=24` recommended in Q1). Adding `portfolio-kanban-generator@1.2.0` to `devDependencies` adds zero transitive dependencies and eliminates `npx --yes`. Existing `package.json#overrides` (`mocha.diff@^8.0.3`, `js-yaml@^4.3.2`, `postcss`, `nanoid`, `browserslist`) must be pruned so they do not downgrade `mocha@12` (`diff@9`, `js-yaml@5`) or linger unused. |
| **Cypress 16 `expose` breaking change + codebase scan:** Cypress 16 removes `Cypress.env()` and `allowCypressEnv`; `@badeball/cypress-cucumber-preprocessor` v27+/28 reads CLI/module options from `expose` (`--expose` / `-x`) rather than `env`. Codebase scan confirmed zero `Cypress.env(` calls anywhere in `cypress/`; the sole usage is `scripts/run-suite.ts` line 59 (`env: { tags }`). | Migrate `scripts/run-suite.ts` from `env: { tags }` to `expose: { ...forwardedExpose, tags }` (verified against installed `cypress@16.6.0` types at implementation time), resolving both Cypress 16 compatibility and the `allowCypressEnv` deprecation warning in one change. |
| **Live nightly CI health (`gh run list --branch main`):** Since PR #56 (`bca0d11`, 2026-12-06), **14 of 15** scheduled `@extended` runs passed (6 from 7-12 Dec plus `49131085677`, `49347554219`, and 6 consecutive passes `49807858486`..`50764518450` from 16-21 Dec). The single non-green run (`49654382069`, 2026-12-15) was cancelled at 30m20s inside `npm run test:extended` (job timeout), with zero checksum failures observed. | Supports reconciling `LIVE-01` in `docs/backlog.md` and putting Resolved vs Monitoring status cleanly to the owner (Q2). |
| **Target file verification:** Inspected `scripts/run-suite.ts` (L26-72), `classifyChannelStarvation.ts` (L50-82), `classifyTradeStarvation.ts` (L33-65), `ObserveBookUpdates.ts` (L20-30), `HeartbeatsObservedOn.ts` (L11-34), `scripts/diagnose-orderbook-checksum.ts` (L69-125, L195-298, L325-340), `node-driver/driver.ts` (L136-140, L208, L228-231), `cypress/schemas/candlesChannel.ts` (L18, L86-91), `cypress/schemas/tickerChannel.ts` (L9-10, L40-46), `cypress/support/config/index.ts` (L28, L50), `SPEC-004-book-channel.feature` (L1-30), `.github/workflows/ci.yml`, `.github/workflows/pages.yml`, and `docs/project-contract.md`. | Every code defect from Risks #1, #3, #4, #5, #7, #8 is empirically confirmed on `49ad91f`. Also confirmed `.github/workflows/pages.yml` line 57 asserts `grep -q '"id":"RISK-1"'` on `_site/index.html`, which must remain green after moving Risk #1 to Resolved Risks. |
| **Prettier read-only probe (`npx --no-install prettier --check`):** 170 files total (84 `.ts` files) fail Prettier check on Windows CRLF checkout because `.prettierrc.json` omits `endOfLine` and no `.gitattributes` exists. | Do not add a repo-wide `prettier --check .` gate inside this PR without owner sign-off (Q4); doing so would obscure functional diffs with 170-file whitespace churn. |
| **GitHub Actions commit SHAs verified via `gh api` (2026-12-21):** `actions/checkout@v5` (`fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09`) / `@v6` (`d23441a48e516b6c34aea4fa41551a30e30af803`), `actions/setup-node@v6` (`249970729cb0ef3589644e2896645e5dc5ba9c38`), `actions/upload-artifact@v6` (`b7c566a772e6b6bfb58ed0dc250532a479d7789f`), `actions/configure-pages@v5` (`983d7736d9b0ae728b81ab479565c72886d7745b`), `actions/upload-pages-artifact@v4` (`7b1f4a764d45c48632c6b24a0339c27f5614fb0b`), `actions/deploy-pages@v4` (`d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e`). | Pin every workflow action across `ci.yml`, `pages.yml`, and `dependency-audit.yml` to immutable 40-char SHAs with `# vN` comments (`XPS-01` Theme 5). |

## Proposed design

### 1. SDD and ADR prerequisites (specification first)
- **`docs/adr/ADR-009-node-support-baseline.md`:** Append a dated revision (2026-12-21, authorised by `XPS-01` D5) retiring EOL Node 20 (EOL April 2026) and setting the unified supported minimum and CI baseline to Node 24 (`engines.node: ">=24"` recommended per Q1; or `>=22.13.0` if Q1 selects Node 22 LTS, with Node 22 verification required). Preserve the July 2026 Node 20.19.5 record as historical evidence and record the new Node 24 floor evidence so every gate, including `test:unit:coverage`, is promised everywhere.
- **SPEC-004 SDD alignment (Q3):** Under the recommended option (a), create `docs/adr/ADR-011-spec-004-single-pair-scope.md` explaining why SPEC-004 validates `tBTCUSD` `P0/F0/25` (the checksum-proven combination) rather than multiplying live-API connections across a parameter matrix, cross-reference it in `SPECIFICATION.md` Sections 8 and 11, and remove dead `SYMBOLS.secondary` (`tETHUSD`) from `cypress/support/config/index.ts`. If the owner chooses (b), author and present the `SPEC-004-book-channel.feature` Scenario Outline diff for review before writing `SubscribeToTheOrderBook` / `TheBookConfirmation` code.
- **Historical ADR accuracy:** Add a dated reconciliation note to `docs/adr/ADR-005-time-and-flake-policy.md` noting `heartbeatWaitMs` is `45_000` (SPEC-006 review Q3), and fix `GBrooks1970` -> `NeoCognitus70` in `docs/adr/ADR-002-screenplay-in-house.md`.

### 2. Coordinated Node 20 retirement, Cypress 16 / preprocessor 28 / ESLint upgrade, and offline Kanban pin
- **Direct devDependency pin updates (`package.json` + regenerated `package-lock.json`):**
  - `cypress`: `15.17.0` -> `16.6.0`
  - `@badeball/cypress-cucumber-preprocessor`: `25.0.0` -> `28.0.1`
  - `@bahmutov/cypress-esbuild-preprocessor`: keep `2.2.8`
  - `esbuild`: `0.28.1` -> `0.28.2`
  - `eslint`: `10.6.0` -> `10.17.0`
  - `@eslint/js`: keep `10.0.1`
  - `typescript-eslint`: `8.62.1` -> `8.76.0`
  - `portfolio-kanban-generator`: add exact `"1.2.0"` (zero transitive deps) and change `lint:kanban` / `kanban:sync` scripts to invoke `portfolio-kanban-generator` directly via local `node_modules/.bin` instead of `npx --yes`.
- **Overrides pruning and audit resolution:** Remove `mocha.diff`, `mocha.serialize-javascript`, `js-yaml`, `postcss`, `nanoid`, and `browserslist` from `package.json#overrides` before regenerating `package-lock.json`, then verify `npm ls` and `npm audit`:
  - Retain `brace-expansion` override only if `npm ls` still shows a vulnerable copy.
  - Add `"semver": "^7.8.6"` (same-minor patch bump from `7.8.5`) if `@cucumber/cucumber@13.3.0` still exact-pins `7.8.5` and triggers `GHSA-rfgr-cjwv-66j6`.
  - Do not force unverified cross-major `glob` or `minimatch` overrides inside `mocha@12`; verify `audit:ci` exits `0` (`0 CRITICAL`, `0 HIGH`) and record the exact remaining moderate count and package paths in `docs/dependency-audit-policy.md` and `docs/backlog.md` (`DEP-03`).
- **Cypress 16 configuration check (`cypress.config.ts`, `scripts/run-suite.ts`):** Confirm `addCucumberPreprocessorPlugin(on, config)` and `createEsbuildPlugin(config)` work cleanly under preprocessor `28.0.1` + Cypress `16.6.0`, and pass tags via `expose` instead of `env`.

### 3. Fail-closed `scripts/run-suite.ts` and P-15 negative controls (Risk #1)
- Extract `export async function runSuite(argv: readonly string[], deps?: Partial<RunSuiteDeps>): Promise<number>` in `scripts/run-suite.ts` with injectable `parseRunArguments`, `cypressRun`, `removeReport`, `readReport`, `reportPath`, `log`, and `error`, keeping the CLI entry point behind `require.main === module` (matching `scripts/diagnose-orderbook-checksum.ts`).
- Execution order inside `runSuite`:
  1. Validate non-empty `tags` argument (exit `2` on missing tag expression).
  2. Delete any pre-existing `reports/cucumber-report.json` via `rmSync(reportPath, { force: true })` **before** calling `cypressRun(...)`, eliminating stale-report false greens across runs.
  3. Parse forwarded CLI args and merge `expose` safely: `expose: { ...forwardedExpose, tags }` (preserving any user-forwarded `--expose` / `-x` keys while migrating off Cypress 15's removed `env`).
  4. If `isFailedRun(results)` is `true`, log `results.message` to `error` and return `results.failures || 1` immediately **without** calling `readReport()` or `decideExitCode()`.
  5. Otherwise read the freshly generated report (missing, empty, or malformed JSON returns `null`), invoke `decideExitCode(report, results.totalFailed)`, print `formatDecision(decision)` when blocked or failing scenarios exist, and return `decision.exitCode`.
- Add `test/unit/run-suite.test.ts` and include `scripts/run-suite.ts` in `test:unit:coverage`.

### 4. Schema-validated timeout classifiers and complete ADR-010 coverage (Risks #3, #4)
- **Channel snapshot validation (`cypress/support/screenplay/streams/classifyChannelStarvation.ts`):**
  - Add `isValidSnapshot: (frame: unknown) => boolean` to `ChannelTimeoutContext`.
  - Evaluate `snapshotReceived` by checking whether `dataFrames` contains a valid snapshot frame matching `isValidSnapshot` (not merely `dataFrames.length > 0`). On `book`, verify the frame payload is a non-empty array of `BookLevel` entries (`isBookLevel`), never accepting a lone `cs` frame as a snapshot.
  - Provide channel-appropriate snapshot validators from `ReceivedUpdates.fromTheTicker` (`isTickerFields`), `ReceivedUpdates.candles` (`isCandleFields` with `CANDLES.timeframeMs`), `ChecksumVerifications.firstConsecutive`, and `ObserveBookUpdates.atLeast` (`Array.isArray(payload) && payload.length > 0 && payload.every(isBookLevel)`).
- **Trade snapshot and `te`/`tu` validation (`cypress/support/screenplay/trades/classifyTradeStarvation.ts`):**
  - Validate the snapshot frame (`dataFrames[0]` payload is an array whose elements all satisfy `isTradeFields`) and every buffered `te`/`tu` frame payload (`isTradeFields`).
  - Set `snapshotReceived: true` only when a schema-valid snapshot array arrived, and set `malformedFrameSeen: true` whenever any buffered snapshot entry or `te`/`tu` frame fails `isTradeFields` (making ADR-008's `malformed` product-failure branch reachable in production).
- **Missing ADR-010 wait handlers (`ObserveBookUpdates.ts`, `HeartbeatsObservedOn.ts`):**
  - Attach `onChannelObservationTimeout` (`channel: 'book'`, `quietFloor: 1`, `requiredCount: this.updates`, valid book snapshot guard) to `ObserveBookUpdates.atLeast()`.
  - Add a pure classifier `classifyHeartbeatWindow()` (in `cypress/support/screenplay/streams/heartbeatWindowDiagnostics.ts` or beside `channelWindowDiagnostics.ts`) plus gatherer wired into `HeartbeatsObservedOn.theTradesChannel()`: on timeout, peek the trades channel snapshot, `hb`, `te`, and `tu` frames. If a schema-valid snapshot is present and live trades (`te` or `tu` > 0) arrived during the window (legitimately resetting Bitfinex's 15 s idle heartbeat timer on `tZECBTC`), throw `EnvironmentBlockedError`; if no valid snapshot arrived or neither heartbeats nor trades arrived, throw `AssertionError` (product failure).
- Add `test/unit/timeout-classifiers.test.ts` covering all three gatherers and the heartbeat classifier, and add the new/updated modules to `test:unit:coverage`.

### 5. `scripts/diagnose-orderbook-checksum.ts` fixes (Risk #5)
- Fix `parseSequencedFrame(frame, chanId)`: extract `seq` strictly by frame shape:
  - `'cs'` frame: `seq` is `frame[3]` only when `frame.length >= 4 && typeof frame[3] === 'number' && Number.isInteger(frame[3])` (so `[chanId, 'cs', crc]` yields `seq: undefined`).
  - `'hb'` and data frames (`snapshot`, `update`): `seq` is `frame[2]` only when `frame.length >= 3 && typeof frame[2] === 'number' && Number.isInteger(frame[2])`.
- Add `parseDiagnosticCliArgs(argv)` rejecting `NaN`, non-integer, or `<= 0` `--count` / `--timeout` values (exiting `2` with usage message on CLI).
- Validate `conf` acknowledgement with `isConfEvent(parsed)` and require `status === 'OK'` and `flags === COMBINED_DIAGNOSTIC_CONF` before subscribing (rejecting clearly otherwise).
- Check `info` events for `ENVIRONMENT_BLOCKED_INFO_CODES` or `platform.status === 0` and terminate with a clear environment-blocked notice rather than hanging until timeout.
- Keep a bounded ring buffer (`MAX_RAW_HISTORY = 10`) of raw `rawText` wire frames and print them on checksum mismatch so the script fulfils its documented raw-wire-token contract.
- Expand `test/unit/diagnose-checksum.test.ts` and include the pure parsing/CLI helpers in `test:unit:coverage`.

### 6. Minor transport, schema-layering, and coverage cleanup (Risk #7)
- `node-driver/driver.ts`: add `socket.on('error', () => {})` immediately after `socket.removeAllListeners()` before `socket.terminate()` (line 138) and `socket.close()` (line 229); replace hardcoded `10_000` fallback on line 208 with named constant `DEFAULT_POLL_TIMEOUT_MS = 10_000`; add a teardown-error lifecycle test in `test/unit/driver-lifecycle.test.ts`.
- `cypress/support/candles/invariants.ts` + `cypress/support/candles/index.ts`: move `candlesRespectOhlcInvariants` out of `cypress/schemas/candlesChannel.ts` (keeping `ohlcInvariantsHold` and `isCandleFields` pure in `cypress/schemas/`) so `cypress/schemas/` has zero imports from `cypress/support/screenplay/core`. Update `cypress/schemas/index.ts`, `cypress/support/step_definitions/spec-005.steps.ts`, and `test/unit/invariants.test.ts`.
- `cypress/schemas/tickerChannel.ts`: tighten `isTickerFields` to accept `payload.length === 10 || (payload.length === 11 && payload[10] === null)`, matching the live-vs-docs delta while genuinely rejecting 16-element funding tickers as documented on lines 9-10; update `test/unit/schema-guards.test.ts`.
- `cypress/support/screenplay/trades/tradeStreamDiagnostics.ts`: update line 16 comment to reference `test/unit/trade-stream-classification.test.ts`.
- `package.json` `test:unit:coverage`: add `cypress/support/screenplay/questions/bookFolding.ts`, `cypress/support/screenplay/streams/classifyChannelStarvation.ts`, `cypress/support/screenplay/streams/heartbeatWindowDiagnostics.ts` (or equivalent), `cypress/support/screenplay/trades/classifyTradeStarvation.ts`, `scripts/run-suite.ts`, and pure parsing exports of `scripts/diagnose-orderbook-checksum.ts`.

### 7. Weekly scheduled dependency audit and CI workflow parity (Risks #6, #8, `XPS-01` D6 & Theme 5)
- **New `.github/workflows/dependency-audit.yml` (D6):**
  - Triggers: `schedule` (`cron: '0 6 * * 1'`, Mondays 06:00 UTC), `workflow_dispatch`, and `pull_request` filtered to `.github/workflows/dependency-audit.yml`, `package.json`, `package-lock.json`, `docs/dependency-audit-policy.md`.
  - Least privilege & concurrency: `permissions: contents: read`, `concurrency: { group: dependency-audit-${{ github.ref }}, cancel-in-progress: false }`, `timeout-minutes: 10`.
  - Steps (all SHA-pinned Actions, `persist-credentials: false`, Node 24, `cache: npm`): `npm ci`; capture lock-only JSON evidence (`npm audit --package-lock-only --json` and `--omit=dev --json` into `reports/audit/`) and fail closed if either JSON file is missing, unparseable, or lacks `metadata.vulnerabilities`; run `npm audit --omit=dev` (must exit `0`: zero production vulnerabilities); run `npm run audit:ci` (`npm audit --audit-level=high`); upload `reports/audit/` (`if: always()`, `if-no-files-found: error`, `retention-days: 7`); write `$GITHUB_STEP_SUMMARY`.
- **Update `.github/workflows/ci.yml`:** Add `concurrency: { group: ci-extended-${{ github.ref }}, cancel-in-progress: false }` and `npm run lint:kanban` to the `extended` job; pin `actions/checkout`, `actions/setup-node`, and `actions/upload-artifact` to verified 40-char SHAs (`persist-credentials: false`).
- **Update `.github/workflows/pages.yml`:** Add job-level `timeout-minutes: 15`, update the stale `"17 tickets, 16 of them Done"` header comment (lines 4-5) to be count-agnostic, pin `actions/checkout`, `actions/configure-pages`, `actions/upload-pages-artifact`, and `actions/deploy-pages` to verified 40-char SHAs, and verify `grep -q '"id":"RISK-1"'` continues to match the regenerated board.
- **Workflow-gate unit test (`test/unit/workflow-gates.test.ts`):** Deterministically assert SHA-pinned actions, `permissions: contents: read`, `concurrency`, `timeout-minutes`, `audit:ci`, `lint:kanban`, absence of `npx --yes` in `package.json`, and fail-closed audit-evidence validator behaviour, including failing negative controls.

### Alternatives considered
- **Option A (Recommended):** One consolidated Tranche 2 maintenance plan and PR with cleanly separated commits per workstream (SDD/ADRs -> dependency & Cypress 16 upgrade -> fail-closed `run-suite.ts` + timeout classifiers -> `diagnose-orderbook-checksum.ts` + minor hygiene -> CI workflows -> backlog/README/Kanban reconciliation). Matches `XPS-01` D1, avoids repeated lockfile/backlog/Pages churn, and allows granular commit-level rollback.
- **Option B:** Split into two separate PRs (Cypress 16 + Node 20 retirement in PR 1; gate hardening + workflows + docs in PR 2). Rejected under `XPS-01` D1 because `scripts/run-suite.ts` must simultaneously migrate `env` -> `expose` for Cypress 16 and receive its fail-closed hardening + negative controls.
- **Option C:** Keep Node 20 / Cypress 15 pinned and update only ESLint + code fixes. Rejected because the owner already authorised retiring Node 20 and adopting Cypress 16 + preprocessor 28 in `XPS-01` Decision D5.

### Risks and mitigations
- **Risk 1: Cypress 16 + `@badeball/cypress-cucumber-preprocessor@28.0.1` config or esbuild-plugin breaking change.** *Mitigation:* Inspect installed `cypress@16.6.0` `CypressRunOptions` `.d.ts` and preprocessor `28.0.1` README/types immediately after `npm install`, run local `npm run test:smoke` and one dispatched CI `@extended` run (23 scenarios) before marking delivery complete, and keep the toolchain commit isolated for instant rollback.
- **Risk 2: Residual moderate advisories under `mocha@12` (`glob@13` / `minimatch@10`).** *Mitigation:* Do not blindly force cross-major overrides that could break Mocha's CJS loader; verify `npm audit --omit=dev` = `0` and `npm run audit:ci` (`--audit-level=high`) = `0`, and document any remaining moderate-only dev entries transparently in `docs/dependency-audit-policy.md` and `docs/backlog.md` (`DEP-03`).
- **Risk 3: Live Bitfinex quiet market during PR smoke or dispatched `@extended` run.** *Mitigation:* Respect live-API etiquette (one local smoke verification, one dispatched `@extended` CI run); distinguish `environment-blocked` outcomes per ADR-010 rather than adding retries or sleeps.
- **Risk 4: Pages deploy assertion breaking if Risk #1 changes ID in the Kanban board.** *Mitigation:* Run `npm run kanban:sync && npm run lint:kanban` and verify `grep -q '"id":"RISK-1"' bfx-ws-screenplay_implementation-kanban_v1.html` before pushing.

## Steps

1. **Authorisation and baseline sync (prerequisite):** After explicit owner approval of `BFX-MAINT-01 v1` (including answers to Q1-Q5), record approval in this plan and `_index.md`, commit the approved plan first on branch `maint/bfx-maint-01-review-remediation-cypress16-gates` created from clean `origin/main` (`49ad91f` or later), and sync local `node_modules/` cleanly.
2. **SDD and ADR updates (specification before code):**
   - Update `docs/adr/ADR-009-node-support-baseline.md` (retire Node 20, set floor per Q1).
   - Add `docs/adr/ADR-011-spec-004-single-pair-scope.md` and prune `SYMBOLS.secondary` from `cypress/support/config/index.ts` (per Q3(a); or follow SDD feature review path if Q3(b) is chosen).
   - Update `docs/adr/ADR-005-time-and-flake-policy.md` (`45 s` heartbeat note) and `docs/adr/ADR-002-screenplay-in-house.md` (`NeoCognitus70` link).
   - Update `SPECIFICATION.md` governance table (`ADR-001..011` / `010`), line 103 URL, and Section 11 version-pins reconciliation note.
3. **Toolchain upgrade and offline Kanban pin:**
   - Update `package.json`: `engines.node` (per Q1), exact dev pins (`cypress@16.6.0`, `@badeball/cypress-cucumber-preprocessor@28.0.1`, `esbuild@0.28.2`, `eslint@10.17.0`, `typescript-eslint@8.76.0`, new `portfolio-kanban-generator@1.2.0`), update `lint:kanban`/`kanban:sync` to drop `npx --yes`, and prune obsolete `overrides`.
   - Regenerate `package-lock.json`, run `npm ls` and `npm audit`, evaluate `semver@^7.8.6` override if needed, and verify `cypress.config.ts` compatibility with Cypress 16 + preprocessor 28.
4. **Harden `scripts/run-suite.ts` and migrate `env` -> `expose` (Risk #1):**
   - Refactor `scripts/run-suite.ts` with `runSuite(argv, deps)`, stale report deletion, `isFailedRun` short-circuit, and `expose` merging.
   - Add `test/unit/run-suite.test.ts` (including failing negative controls) and add `scripts/run-suite.ts` to `test:unit:coverage`.
5. **Harden timeout classifiers and ADR-010 wait coverage (Risks #3, #4):**
   - Update `cypress/support/screenplay/streams/classifyChannelStarvation.ts`, `cypress/support/screenplay/trades/classifyTradeStarvation.ts`, `ReceivedUpdates.ts`, `ChecksumVerifications.ts`, `ObserveBookUpdates.ts`, and `HeartbeatsObservedOn.ts` (with new pure heartbeat classifier).
   - Add `test/unit/timeout-classifiers.test.ts` (with failing negative controls) and register the modules in `test:unit:coverage`.
6. **Fix `scripts/diagnose-orderbook-checksum.ts` (Risk #5):**
   - Fix per-shape `seq` parsing, `conf` ack validation (`isConfEvent`), maintenance-code handling, CLI argument validation, and bounded raw-wire ring buffer; update `test/unit/diagnose-checksum.test.ts` and `test:unit:coverage`.
7. **Apply minor transport, schema-layering, and coverage fixes (Risk #7):**
   - Add teardown `'error'` listener + named fallback constant in `node-driver/driver.ts` + test in `test/unit/driver-lifecycle.test.ts`.
   - Extract `candlesRespectOhlcInvariants` to `cypress/support/candles/invariants.ts`, update `cypress/schemas/candlesChannel.ts`, `cypress/schemas/index.ts`, `spec-005.steps.ts`, and `test/unit/invariants.test.ts`.
   - Tighten `isTickerFields` in `cypress/schemas/tickerChannel.ts` + test in `test/unit/schema-guards.test.ts`.
   - Fix stale comment in `tradeStreamDiagnostics.ts` and add `bookFolding.ts` to `test:unit:coverage`.
   - Update `test/unit/_all.test.ts` header comment (removing obsolete Node 20 reference while retaining the portable shim).
8. **Add weekly dependency-audit workflow and harden CI/Pages workflows (Risks #6, #8, D6):**
   - Create `.github/workflows/dependency-audit.yml` (with SHA-pinned Actions and fail-closed JSON evidence check).
   - Update `.github/workflows/ci.yml` (`extended` concurrency + `lint:kanban` + SHA pins) and `.github/workflows/pages.yml` (`timeout-minutes: 15` + count-agnostic header + SHA pins).
   - Add `test/unit/workflow-gates.test.ts` with failing negative controls.
9. **Reconcile governance documents and Kanban board (Risk #2):**
   - Update `docs/dependency-audit-policy.md` (weekly workflow + exact post-upgrade audit snapshot and override list).
   - Update `docs/project-contract.md` (`## Gates` aligned with all 6 CI gates).
   - Update `README.md` (Node floor, Version pins table, audit summary, ADR table rows `ADR-007`..`ADR-011`, `NeoCognitus70` URL, `lint:kanban`, weekly audit link).
   - Update `docs/backlog.md` (v27 -> v28: reconcile `LIVE-01` per Q2, resolve Backlog Risk #1, update `DEP-03`, close Potential Next Step 2, record `BFX-MAINT-01`).
   - Optionally sanitise the 9 `file:///d:/_CLAUDE_COWORK/` links in `docs/walkthroughs/2026-11-07_live-01-diagnostic-harness-and-handover-v10.md` only if Q5(a) is approved.
   - Run `npm run kanban:sync`, `npm run lint:kanban`, and verify `grep -q '"id":"RISK-1"' bfx-ws-screenplay_implementation-kanban_v1.html`.
10. **Verify, open PR, and record post-merge follow-up:** Run full local verification + negative controls, push branch, open single PR on `GBrooks1970/bfx-ws-screenplay` (never merge autonomously), verify PR CI + one dispatched `@extended` run, and after owner merge append `Outcome`, write implementation log, and refresh paired handover v12 in portfolio root (`XPS-01` D2).

## Verification

### Positive checks (all must pass on Node 24)
- `npm ci` (clean install from updated `package-lock.json`, verifying `npm ls` exits `0` with zero invalid/missing packages).
- `npm audit --omit=dev` (exit `0`, zero production vulnerabilities) and `npm run audit:ci` (`npm audit --audit-level=high`, exit `0`, zero HIGH/CRITICAL); capture full `npm audit --package-lock-only` counts honestly.
- `npm run typecheck` (`tsc --noEmit`, exit `0`).
- `npm run lint` (`eslint .` on ESLint `10.17.0` + `typescript-eslint@8.76.0`, exit `0`, zero warnings).
- `npm run lint:kanban` (runs offline via lockfile-pinned `portfolio-kanban-generator@1.2.0` with zero `npx` network fetch; exit `0`, in sync) plus `grep -q '"id":"RISK-1"' bfx-ws-screenplay_implementation-kanban_v1.html`.
- `npm run test:unit:coverage` (all existing 153 + newly added unit tests pass, 0 failures, branch coverage >= 80% across all included modules).
- `npm run test:smoke` (8/8 live `@smoke` scenarios pass under Cypress `16.6.0` + preprocessor `28.0.1` with zero `allowCypressEnv` deprecation warnings; any `environment-blocked` outcome reported separately per ADR-010).
- GitHub Actions PR CI (`ci.yml` `smoke` job and `dependency-audit.yml` PR job) green, plus one manually dispatched `@extended` CI run (`suite=extended`) exercising all 23 scenarios under Cypress 16 + preprocessor 28 (respecting nightly live-API etiquette).

### Mandatory failing negative controls (each must fail / reject as designed)
1. **Stale report + Cypress crash (`test/unit/run-suite.test.ts`):** Seed a stale environment-blocked `reports/cucumber-report.json` on disk, simulate `CypressFailedRunResult` (and separately a Cypress failure that writes no new report) -> `runSuite()` MUST delete the stale report, refuse to open the ADR-010 gate, and return a non-zero exit code (proving the Risk #1 false-green defect is closed).
2. **Missing, empty, and malformed report inputs (`test/unit/run-suite.test.ts`, P-15):** Pass missing file, empty string `""`, truncated JSON `"{bad"`, and non-array JSON `"{}"` when `totalFailed > 0` -> `runSuite()` MUST return non-zero.
3. **Malformed snapshot / lone `cs` frame / malformed `tu` (`test/unit/timeout-classifiers.test.ts`):** Feed a malformed ticker/candle/book/trade snapshot, a lone `cs` frame with no book snapshot, or a malformed `tu` frame into `onChannelObservationTimeout` / `onTradeObservationTimeout` -> MUST throw `AssertionError` (product failure), NOT `EnvironmentBlockedError`.
4. **Silent quiet-symbol heartbeat channel (`test/unit/timeout-classifiers.test.ts`):** Feed a heartbeat timeout on `tZECBTC` with 0 `hb` frames and 0 `te`/`tu` frames -> MUST throw `AssertionError` (whereas live trades > 0 with a valid snapshot throws `EnvironmentBlockedError`).
5. **Unsequenced checksum frame & invalid CLI args (`test/unit/diagnose-checksum.test.ts`):** Pass 3-element `[42, 'cs', -1807767595]` -> `parseSequencedFrame` MUST return `seq: undefined` (never `-1807767595`); pass `--count=0` or `--timeout=abc` -> `parseDiagnosticCliArgs` MUST throw / reject.
6. **16-element funding ticker (`test/unit/schema-guards.test.ts`):** Pass a 16-element numeric array (or 11-element array with non-`null` 11th element) -> `isTickerFields` MUST return `false`.
7. **Workflow-gate & audit-evidence validator (`test/unit/workflow-gates.test.ts`):** Pass a workflow string containing an unpinned `@v6` action tag, `npx --yes`, or missing `timeout-minutes` / `permissions: contents: read`, and pass malformed JSON to the audit-evidence parser -> each negative control MUST fail.
8. **Offline Kanban pin proof:** Tamper with a copy of `docs/backlog.md` (or run `lint:kanban` with a deliberately diverged board) -> `npm run lint:kanban` MUST exit non-zero without invoking `npx`.

## Delivery

- **Repository:** `GBrooks1970/bfx-ws-screenplay` (single consolidated PR under `XPS-01` D1).
- **Branch:** `maint/bfx-maint-01-review-remediation-cypress16-gates` (created from updated `origin/main` at `49ad91f` or later).
- **Commit structure inside PR:**
  1. Approved plan + `_index.md` commit (before any implementation).
  2. SDD / ADR updates (`ADR-009`, `ADR-011` per Q3, `ADR-005`, `ADR-002`, `SPECIFICATION.md`).
  3. Toolchain upgrade (`package.json`, `package-lock.json`, `cypress.config.ts` if needed, `run-suite.ts` `expose` migration).
  4. Fail-closed `run-suite.ts`, timeout classifiers, `diagnose-orderbook-checksum.ts`, and driver/schema/coverage fixes + unit tests.
  5. CI workflows (`.github/workflows/dependency-audit.yml`, `ci.yml`, `pages.yml`, `workflow-gates.test.ts`).
  6. Governance reconciliation (`docs/backlog.md` v28, `docs/dependency-audit-policy.md`, `docs/project-contract.md`, `README.md`, optional Q5 walkthrough repair, regenerated Kanban board).
- **Merge authority:** Owner (`Gary Brooks`) reviews CI and dispatched `@extended` evidence and retains sole merge authority.
- **Post-merge follow-up (separate PRs in portfolio support repos after owner merge):**
  - Append `Outcome` to this plan and `_index.md` and write immutable implementation log `docs/implementation-logs/2026-12-XX_bfx-maint-01-*.md` in `bfx-ws-screenplay`.
  - Write paired handover `v12` (`session-notes/bfx-ws-screenplay_session-notes_v12_*.{md,html}`) and rebuild `session-notes/manifest.json` in `test-automation-portfolio` (`XPS-01` D2).
  - Sync `portfolio-prompts/registry.yml` `bfx-ws-screenplay` `gates` list (`audit:ci`, `lint:kanban`, `test:unit:coverage` alongside `typecheck`, `lint`, `test:smoke`) in a small `portfolio-prompts` follow-up if desired.

## Rollback

- Because all changes land on a dedicated branch via one PR with logically isolated commits:
  - **Full rollback after merge:** Open a revert PR using `git revert -m 1 <merge-sha>` on `main` and re-verify `npm ci && npm run audit:ci && npm run typecheck && npm run lint && npm run lint:kanban && npm run test:unit:coverage && npm run test:smoke`.
  - **Partial toolchain rollback (if Cypress 16 / preprocessor 28 regresses in nightly `@extended`):** Revert only the toolchain commit (restoring `package.json`, `package-lock.json`, `ADR-009`, and `run-suite.ts`'s `env` option) while retaining the fail-closed `run-suite.ts` guards, timeout-classifier fixes, `diagnose-orderbook-checksum.ts` fixes, weekly `dependency-audit.yml`, and governance reconciliations.

## Decisions put to the owner

Already authorised in `XPS-01 v1` (2026-12-14, Gary Brooks) and carried into this plan without re-asking: **D1** (consolidated maintenance child plan + PR, owner merges), **D2** (selective paired handover refresh post-merge), **D5** (retire Node 20, amend `ADR-009`, upgrade Cypress 16 + preprocessor 28), and **D6** (weekly scheduled dependency-audit workflow).

Five bounded residual choices need owner confirmation alongside plan approval:

  - **Q1 (Exact Node floor under D5):** Choose `(a)` `engines.node: ">=24"` (recommended: aligns floor with `.nvmrc` = `24` and CI Node 24, satisfies Cypress 16 / ESLint 10.17 / Mocha 12 / `--test-coverage-*`, and is immediately verifiable on Node 24 without an untested Node 22 promise under `ADR-009`) or `(b)` `engines.node: ">=22.13.0"` (requires running all static/unit gates on a real Node 22.13+ runtime before claiming the promise).
  - **Q2 (`LIVE-01` status in `docs/backlog.md`):** PR #56 (`bca0d11`) fixed sub-`1e-6` amounts (`ADR-007`), both archived captures match 10/10 Bitfinex CRCs, and 14/15 scheduled `@extended` runs since 6 December passed (the 15th timed out at 30 min with zero checksum mismatch). Choose `(a)` move `LIVE-01` to **Resolved Risks** (recommended, retaining a monitoring note for a future live sub-`1e-6` snapshot) or `(b)` keep `LIVE-01` open under Outstanding Risks as **Monitoring**.
  - **Q3 (SDD parity for `SPEC-004` Scenario Outline and dead `SYMBOLS.secondary`):** Choose `(a)` add `docs/adr/ADR-011-spec-004-single-pair-scope.md` per SDD Section 10 rule 3, cross-reference `SPECIFICATION.md`, and prune unused `SYMBOLS.secondary` (`tETHUSD`) (recommended: preserves lean live-API etiquette) or `(b)` implement the parameterised Scenario Outline across `tBTCUSD`/`tETHUSD` with feature review before code and three consecutive live runs.
  - **Q4 (Prettier formatting disposition):** 170 files (84 `.ts`) currently fail `prettier --check` on Windows CRLF because `.prettierrc.json` omits `endOfLine` and no `.gitattributes` exists. Choose `(a)` keep `prettier@3.9.4` editor-only with no CI `format:check` in this PR (recommended: avoids 170-file whitespace churn), `(b)` add `.gitattributes` / `endOfLine: "auto"`, format `.ts` files, and add a TS-only `format:check` CI gate, or `(c)` remove unused `prettier` and `.prettierrc.json` (updating `SPECIFICATION.md` Section 9).
  - **Q5 (Sanitising 9 `file:///d:/_CLAUDE_COWORK/` links in historical walkthrough):** `docs/walkthroughs/2026-11-07_live-01-diagnostic-harness-and-handover-v10.md` (lines 13-21) exposes machine-local Windows paths in a public repo. Because `XPS-01 v1` treats historical walkthroughs as immutable unless explicitly authorised, choose `(a)` authorise a minimal link-only repair replacing those 9 `file:///d:/_CLAUDE_COWORK/` URLs with repository-relative paths plus a one-line repair note (recommended) or `(b)` leave the historical walkthrough untouched.

| Decision | Options | Recommended | Owner's answer |
|---|---|---|---|
| **Q1 - Exact Node floor (D5)** | `(a)` `engines.node: ">=24"` (unified with CI/local Node 24); `(b)` `engines.node: ">=22.13.0"` (with Node 22 verification) | **(a)** `>=24` | **(a)** `>=24` (approved 2026-12-21) |
| **Q2 - `LIVE-01` backlog status** | `(a)` Move to Resolved Risks (with monitoring note); `(b)` Keep open as Monitoring | **(a)** Resolved Risks | **(a)** Resolved Risks (approved 2026-12-21) |
| **Q3 - `SPEC-004` Scenario Outline & `SYMBOLS.secondary`** | `(a)` Record `ADR-011` single-pair scope & prune `SYMBOLS.secondary`; `(b)` Implement Scenario Outline (feature review first + 3 live runs) | **(a)** `ADR-011` + prune | **(a)** `ADR-011` + prune (approved 2026-12-21) |
| **Q4 - Prettier formatting** | `(a)` Keep editor-only (no CI gate); `(b)` Add `.gitattributes` + TS-only `format:check`; `(c)` Remove `prettier` | **(a)** Keep editor-only | **(a)** Keep editor-only (approved 2026-12-21) |
| **Q5 - Walkthrough `file:///d:/_CLAUDE_COWORK/` link repair** | `(a)` Authorise minimal link-only sanitisation in `2026-11-07` walkthrough; `(b)` Leave immutable | **(a)** Minimal link sanitisation | **(a)** Minimal link sanitisation (approved 2026-12-21) |

## Owner authorisation

Owner **Gary Brooks** explicitly approved **`BFX-MAINT-01 v1`** on **2026-12-21** (confirming all residual local choices `Q1`-`Q5` as recommended option `(a)`, carrying forward `XPS-01 v1` Decisions D1, D2, D5, and D6, and retaining sole owner merge authority):

> Plan approved:
> 1 - auth-separation-screenplay-poc
> 2 - bfx-ws-screenplay
> 3 - auth-separation
> 4 - saleor-graphql-automation
> 5 - orangehrm-pim-automation

## Outcome

Implemented on branch `maint/bfx-maint-01-review-remediation-cypress16-gates` (commits `d656439`..`93203e3`; PR awaiting owner review and merge; `status: in-progress` and `delivered: in-progress` retained until owner merge):

  - **Local verification (Node `v24.18.0`, npm `11.16.0`, 2026-12-21):**
    - `npm ls --depth=0`: exit `0` (`cypress@16.6.0`, `@badeball/cypress-cucumber-preprocessor@28.0.1`, `@bahmutov/cypress-esbuild-preprocessor@2.2.8`, `esbuild@0.28.2`, `eslint@10.17.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.76.0`, `portfolio-kanban-generator@1.2.0`).
    - `npm audit --omit=dev`: exit `0` (**0 production vulnerabilities**); `npm run audit:ci`: exit `0` (**0 CRITICAL, 0 HIGH**); full lockfile `npm audit --package-lock-only`: **4 MODERATE** dev-only entries under `mocha@12` (down from 15 MODERATE pre-upgrade; single patch override `"semver": "^7.8.6"`).
    - `npm run typecheck`: exit `0`; `npm run lint`: exit `0` (0 warnings).
    - `npm run lint:kanban` (offline via local `generate-kanban`, zero `npx --yes`): exit `0` (`25 ticket(s), 1 In Progress / 24 Done`, `"id":"RISK-1"` and `id="payload-tickets"` verified).
    - `npm run test:unit:coverage`: **199/199 tests passed across 56 suites**, **97.88% line / 94.28% branch / 93.63% function** coverage (floor >= 80%, 27 covered files).
    - `npm run test:smoke` (live Bitfinex): **8/8 passed** (00:12, 0 blocked, **0 `allowCypressEnv` warnings**).
  - **Mandatory negative controls:** All 8 (NC1-NC8) proved locally (`run-suite.test.ts`, `timeout-classifiers.test.ts`, `diagnose-checksum.test.ts`, `schema-guards.test.ts`, `workflow-gates.test.ts`, and live diverged Kanban CLI proof).
  - **Empirical deviation recorded:** Live `test:smoke` observed Bitfinex's `tBTCUSD` ticker now sending a finite integer timestamp at index 10 (`1358182043000`, whereas July 2026 sent `null`). `isTickerFields` (`93203e3`) accepts length 10 or length 11 with `null` or a finite integer at index 10, while strictly rejecting 16-element funding tickers and invalid 11th elements.
  - **Implementation log:** [`docs/implementation-logs/2026-12-21_bfx-maint-01-review-remediation-cypress16-and-gates.md`](../implementation-logs/2026-12-21_bfx-maint-01-review-remediation-cypress16-and-gates.md).
  - **Merge & exact-head `main` verification (2026-12-23):** Hosted PR CI (`50918701411` `smoke`, `50918701415` `dependency-audit`) and dispatched `extended` (`50917583345`, 23/23 live scenarios) all passed. Owner authorised merge of [PR #62](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/62) into `main` at `0f7d0c8` (`2026-12-23`). Exact-head post-merge `main` runs [`51292165824`](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/51292165824) (`ci`, `58s`) and [`51292165742`](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/51292165742) (`Pages`) both passed, and live GitHub Pages (`https://gbrooks1970.github.io/bfx-ws-screenplay/`) returned HTTP `200` (`22,426` bytes — Kanban v1). Plan closed (`status: implemented`, `delivered: "2026-12-23"`).
