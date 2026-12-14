# Cross-Cutting Analysis

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:08Z
**Baseline:** `7a346eb` (`main`)

Because `bfx-ws-screenplay` is a single-repository project, this section evaluates cross-cutting alignment across the repository's internal subsystems: Gherkin specifications, step glue, in-house Screenplay framework, Node WebSocket driver, pure domain/gate modules, CI/Pages workflows, dependency/security posture, and governance documentation.

## 1. Tool-Agnostic Tests

- **Gherkin feature layer is completely runner-agnostic:** All 23 scenarios across [SPEC-001](../../cypress/e2e/features/SPEC-001-connection-lifecycle.feature) through [SPEC-006](../../cypress/e2e/features/SPEC-006-negative-paths.feature) express pure market-data behaviour from Marketa's viewpoint with zero Cypress, `cy.task`, or `ws` references.
- **Step definitions and Screenplay core are deliberately Cypress-adapted:** Per [ADR-002](../../docs/adr/ADR-002-screenplay-in-house.md), `Activity.performAs` and `Question.answeredBy` return `Cypress.Chainable`, and [CommunicateOverWebSocket.ts](../../cypress/support/screenplay/abilities/CommunicateOverWebSocket.ts) binds directly to `cy.task()`. Porting to Playwright or Cucumber-js would swap Layer 4 and change `Chainable` to `Promise`, leaving Layers 1 and 6 plus all pure domain modules intact.
- **Pure logic and Node driver are fully tool-agnostic:** [node-driver/driver.ts](../../node-driver/driver.ts), [node-driver/predicates.ts](../../node-driver/predicates.ts), [cypress/support/books/](../../cypress/support/books), [cypress/schemas/](../../cypress/schemas) (except `candlesChannel.ts` line 18, Risk #7), [checksumReplay.ts](../../cypress/support/screenplay/questions/checksumReplay.ts), [channelWindowDiagnostics.ts](../../cypress/support/screenplay/streams/channelWindowDiagnostics.ts), [tradeStreamDiagnostics.ts](../../cypress/support/screenplay/trades/tradeStreamDiagnostics.ts), and [environmentBlockedGate.ts](../../scripts/environmentBlockedGate.ts) all run directly under Node's built-in `node:test` with zero Cypress runtime dependency.

## 2. Code-Agnostic Tests

- **Executable specifications are language-neutral:** Gherkin scenarios carry no TypeScript types, JSON keys, or Bitfinex field indices (the sole minor detail is referencing error code `10300` in SPEC-006, which is part of the Bitfinex protocol contract).
- **Shared JSON contract fixtures enable polyglot verification:** [test/fixtures/checksum.fixtures.json](../../test/fixtures/checksum.fixtures.json), [test/fixtures/frames.fixtures.json](../../test/fixtures/frames.fixtures.json), and the two archived LIVE-01 captures in [test/fixtures/live-01/](../../test/fixtures/live-01) allow any implementation in Python, C#, or Java to verify schema guards and CRC-32 checksum parity identically.
- **Exception in `candlesChannel.ts`:** [candlesChannel.ts](../../cypress/schemas/candlesChannel.ts) (line 18) couples TypeScript schema validation to the in-repo Screenplay `Expectation` class (`../support/screenplay/core`), unlike all other schema modules.

## 3. Single Source of Truth

- **Configuration and timeouts are cleanly centralised, with one minor leak:** [cypress/support/config/index.ts](../../cypress/support/config/index.ts) is the single home for endpoints, symbols, timeouts, book settings, candle settings, `CHECKSUM_CONF_FLAG`, and platform blocking codes. Only [node-driver/driver.ts](../../node-driver/driver.ts) (line 208) repeats a fallback `10_000` ms default, and `SYMBOLS.secondary` (`tETHUSD`, line 50) is currently dead config (Risk #4).
- **Schema catalogue is the single structural truth for wire payloads:** All 12 modules in [cypress/schemas/](../../cypress/schemas) own message validation (including `isBookChecksumFrame` and `isHeartbeatFrame` added in CODEX-08). One minor comment-vs-code mismatch exists in [tickerChannel.ts](../../cypress/schemas/tickerChannel.ts) (lines 9-10 vs line 43, Risk #7).
- **Predicate DSL is a documented single contract:** [docs/predicate-dsl.md](../../docs/predicate-dsl.md), [node-driver/protocol.ts](../../node-driver/protocol.ts), and [node-driver/predicates.ts](../../node-driver/predicates.ts) are fully aligned (all three kinds `event`/`channel`/`any` and operators `eq`/`exists`/`in`).
- **Governance single source of truth has drifted badly across `docs/backlog.md`, `README.md`, and Kanban:** Although `lint:kanban` passes (proving the generated HTML matches `docs/backlog.md`), `docs/backlog.md` itself lags behind merged commits `55bbd04` (DEP-04) and `bca0d11` (LIVE-01), causing both the backlog and the published Kanban board to misreport `main` (Risk #2).

## 4. API Contract Compliance (WebSocket API v2; REST/OpenAPI N/A)

- **REST/OpenAPI:** `N/A` - This repository tests a public WebSocket API v2 (`wss://api-pub.bitfinex.com/ws/2`) with no REST/OpenAPI endpoints under test (REST was used only once during initial quiet-pair selection, documented in [config/index.ts](../../cypress/support/config/index.ts) lines 52-55).
- **Protocol schema enforcement:** Every inbound event and channel frame (`info`, `pong`, `conf`, `subscribed` for ticker/trades/book/candles, `unsubscribed`, `error`, `hb`, `cs`, and all four channel payload shapes) is validated through dedicated TypeScript type guards in [cypress/schemas/](../../cypress/schemas).
- **Documented live-vs-docs deltas:** Real discrepancies between Bitfinex documentation and live wire frames are explicitly captured in code comments and ADRs: the 11th `null` ticker field ([tickerChannel.ts](../../cypress/schemas/tickerChannel.ts) lines 32-38), generic error code `10300` with distinguishing `msg` ([errorEvent.ts](../../cypress/schemas/errorEvent.ts) lines 4-13), `[MTS, OPEN, CLOSE, HIGH, LOW, VOLUME]` order ([candlesChannel.ts](../../cypress/schemas/candlesChannel.ts) lines 6-8), and compact scientific notation for sub-`1e-6` amounts ([ADR-007](../../docs/adr/ADR-007-checksum-numeric-token-contract.md)).
- **Contract gaps found:** Quiet-window timeout classifiers ([classifyChannelStarvation.ts](../../cypress/support/screenplay/streams/classifyChannelStarvation.ts), [classifyTradeStarvation.ts](../../cypress/support/screenplay/trades/classifyTradeStarvation.ts)) skip schema validation on the buffered snapshot before declaring a quiet market (Risk #3), and [diagnose-orderbook-checksum.ts](../../scripts/diagnose-orderbook-checksum.ts) skips validating `conf` ack `status`/`flags` and misparses unsequenced `cs` frames (Risk #5).

## 5. Screenplay Parity

- **Consistent vocabulary across all 6 SPEC units:** All Tasks use verb phrases (`EstablishConnection`, `SubscribeToTicker`, `EnableChecksumFrames`, `ObserveAnExecutedTrade`, `ObserveBookUpdates`, `Unsubscribe`, `SendPing`, `AttemptConnection`, `AttemptSubscription`), the single single-call action is modelled as an `Interaction` (`CloseTheConnection`), and all Questions use noun phrases (`ThePlatformInfo`, `TheSubscriptionConfirmation`, `TheChannelSnapshot`, `ReceivedUpdates`, `ChecksumVerifications`, etc.).
- **Consistent notepad key convention:** Actor memory keys follow `channel:field` naming (`ticker:chanId`, `trades:symbol`, `book:chanId`, `candles:key`, `unsubscribed:ackIndex`, `subscription:error`), except SPEC-001's older camelCase keys (`connectionId`, `lastPingCid`, `lastConnectionOutcome`) -- minor stylistic inconsistency, zero functional impact.
- **Asymmetric timeout-classification wiring across Tasks/Questions:** `ReceivedUpdates.fromTheTicker`, `ReceivedUpdates.candles`, `ReceivedUpdates.executedTrades`, `ObserveAnExecutedTrade`, and `ChecksumVerifications.firstConsecutive` all wire ADR-008/ADR-010 timeout classifiers, whereas `ObserveBookUpdates` and `HeartbeatsObservedOn` do not (Risk #4).

## 6. Batch File Design (Scripts and Automation Entrypoints)

- **Batch / PowerShell files:** `N/A` - This single-stack Node/TypeScript repository ships no `.bat` or `.ps1` batch scripts; automation entrypoints are npm scripts in [package.json](../../package.json) backed by TypeScript utilities in [scripts/](../../scripts).
- **Suite runner ([scripts/run-suite.ts](../../scripts/run-suite.ts)):** Cleanly uses Cypress's portable Node module API (avoiding Windows/Linux `.bin` shim differences), but contains the Review's Risk #1 defect (fails to delete stale `reports/cucumber-report.json` before execution, fails to bypass the gate on `CypressFailedRunResult`, and overwrites forwarded `--env` options).
- **Pure build gate ([scripts/environmentBlockedGate.ts](../../scripts/environmentBlockedGate.ts)):** Well-engineered, pure, anchored to line-start error markers so product assertions quoting `"environment-blocked:"` cannot spoof the gate, and thoroughly unit-tested (15 tests, 91.67% branch coverage).
- **Out-of-band checksum probe ([scripts/diagnose-orderbook-checksum.ts](../../scripts/diagnose-orderbook-checksum.ts)):** Useful standalone tool using `CHECKSUM | SEQ_ALL` (`196608`), but contains the unsequenced-`cs` parsing bug, lacks `conf` ack and CLI arg validation, and does not implement its documented raw-wire-token inspection (Risk #5).

## 7. Documentation Alignment

- **Major contradictions against `docs/backlog.md` (Risk #2):** The full file-by-file contradiction matrix is in [ANNEX/METRICS_AND_VALIDATION.md](ANNEX/METRICS_AND_VALIDATION.md). In summary, `docs/backlog.md`, `README.md`, `docs/dependency-audit-policy.md`, `docs/implementation-plans/_index.md`, and `bfx-ws-screenplay_implementation-kanban_v1.html` still claim DEP-04 is an open HIGH risk ("main remains red") and LIVE-01 is unresolved since 24 November 2026, contradicting merged commits `55bbd04` (PR #54) and `bca0d11` (PR #56) plus 6 consecutive green nightly CI runs.
- **ADR and specification alignment:** `README.md` omits ADR-007, ADR-008, and ADR-009 from its ADR table; `SPECIFICATION.md` governance table omits ADR-010; `ADR-005` cites `30 s` for heartbeats while `config/index.ts` uses `45_000 ms`; and `SPEC-004` omits the Scenario Outline specified in `SPECIFICATION.md` without an ADR change note (Risk #4).
- **Project contract vs CI gate drift:** `docs/project-contract.md` lists 3 gates (`typecheck`, `lint`, `test:smoke`), whereas `.github/workflows/ci.yml` enforces 6 gates (adding `audit:ci`, `lint:kanban`, and `test:unit:coverage`) (Risk #8).
- **Public repo link hygiene:** `docs/walkthroughs/2026-11-07_live-01-diagnostic-harness-and-handover-v10.md` commits 9 machine-local `file:///d:/...` links, and `README.md`/`ADR-002` link `GBrooks1970/hand-baked-screenplay-pattern` instead of `NeoCognitus70/hand-baked-screenplay-pattern` (Risk #2).

## 8. Logging Alignment

- **Structured Cucumber + Screenplay logging:** [Actor.ts](../../cypress/support/screenplay/core/Actor.ts) (line 47) logs every activity through `Cypress.log({ name: 'screenplay', ... })`, while low-level `cy.task()` calls pass `{ log: false }` to keep reports readable.
- **Bounded, compact diagnostic payloads:** Successful checksum verifications stay compact; mismatches attach bounded diagnostics (`PRECEDING_MUTATION_LIMIT = 5`, `MAX_FRAMES = 5_000`, `MAX_BYTES = 1_048_576`, `GAP_DETAIL_LIMIT = 256`) in [checksumDiagnostics.ts](../../cypress/support/screenplay/questions/checksumDiagnostics.ts) and [checksumReplay.ts](../../cypress/support/screenplay/questions/checksumReplay.ts).
- **Clear build-gate console reporting:** [environmentBlockedGate.ts](../../scripts/environmentBlockedGate.ts) (`formatDecision`, lines 165-177) prints every excused `[environment]` and failing `[FAILURE]` scenario clearly so quiet markets never pass invisibly. Note: [formatDecision](../../scripts/environmentBlockedGate.ts) uses the Unicode right-pointing angle quote character in console output (lines 168, 172), which is harmless in UTF-8 logs and unit-tested indirectly (lines 89-101/104 uncovered in coverage table -- minor gap: `formatDecision` itself has no direct unit test).

## 9. Test Coverage Metrics

- **Executable BDD suite:** **23 scenarios** across 6 feature files: `@smoke` = 8 scenarios (SPEC-001: 5 incl. 2 `@negative @offline`; SPEC-002: 3), `@extended` = 15 scenarios (SPEC-003: 4; SPEC-004: 4; SPEC-005: 3; SPEC-006: 4). Live `@smoke` ran 8/8 passing in 9 s during this review; nightly `@extended` passed 6/6 consecutive runs on `main` (7-12 Dec 2026).
- **Deterministic unit suite:** **153 unit tests across 40 suites** in 16 `*.test.ts` files (`npm run test:unit:coverage`, duration 2.67 s, 0 failures).
- **Branch coverage on configured pure surface:** **97.28% lines / 94.62% branches / 92.97% functions** (against the 80% CI branch floor). Lowest branch percentages among included files are [checksumDiagnostics.ts](../../cypress/support/screenplay/questions/checksumDiagnostics.ts) (85.71%) and [tickerChannel.ts](../../cypress/schemas/tickerChannel.ts) (86.67%).
- **Untested / uncovered modules:** `scripts/run-suite.ts` (0% automated test coverage -- Risk #1), `classifyChannelStarvation.ts` and `classifyTradeStarvation.ts` (0% -- Risk #3), `bookFolding.ts` (indirectly exercised by `checksum-replay.test.ts` but omitted from `--test-coverage-include` -- Risk #7), and `scripts/diagnose-orderbook-checksum.ts` (11 unit tests exist, but file is omitted from `--test-coverage-include` and lacks unsequenced-`cs` and `runDiagnostic` error-path tests -- Risk #5).

## Cross-Cutting Operational Assessments

### Runtime Lifecycle, Test Isolation, Waits, and Suite Stability

- **Lifecycle and isolation:** Fresh `Actor` + `CommunicateOverWebSocket` in `Before`, unconditional `cy.task('ws:reset')` in `After` ([hooks.ts](../../cypress/support/step_definitions/hooks.ts)). Driver sessions are keyed by UUID in an isolated `Map<string, Session>` ([driver.ts](../../node-driver/driver.ts) line 86), proven isolated by [driver-lifecycle.test.ts](../../test/unit/driver-lifecycle.test.ts) (lines 167-184).
- **Waits and synchronisation:** Zero fixed sleeps. Bounded polling at `POLL_INTERVAL_MS = 100` ms (`driver.ts` line 88) with `BRIDGE_MARGIN_MS = 5_000` ms added to `cy.task` timeout (`CommunicateOverWebSocket.ts` line 34) so the driver's own timeout always fires before Cypress's task timeout.
- **Residual stability risks:** Stale-report fail-open in `run-suite.ts` (Risk #1), missing snapshot validation in timeout classifiers (Risk #3), unclassified `ObserveBookUpdates` / `HeartbeatsObservedOn` waits (Risk #4), and listener-stripped socket close/terminate without a no-op `'error'` listener (Risk #7).

### Data Setup and API / Token / Auth Assumptions

- **Zero authentication and zero mutation:** Only Bitfinex public market-data channels (`ticker`, `trades`, `book`, `candles`) are used; no API keys, bearer tokens, private accounts, or order placement exist anywhere in the codebase.
- **Configuration assumptions:** Market activity relies on `tBTCUSD` as high-liquidity primary and `tZECBTC` as empirically chosen quiet pair ([config/index.ts](../../cypress/support/config/index.ts) lines 48-57). If Bitfinex delists `tZECBTC` or trading surges on it, SPEC-006's heartbeat scenario fails until `SYMBOLS.quiet` is rotated (documented and intentionally config-driven).

### CI/CD Assessment

- **Workflow correctness and caching:** [ci.yml](../../.github/workflows/ci.yml) pins `actions/checkout@v5`, `actions/setup-node@v5` (`node-version: 24`, `cache: npm`), `npm ci`, and `actions/upload-artifact@v6` (`if: always()`). Least-privilege `permissions: contents: read` is set at workflow level.
- **Artefacts and reproducibility:** Cucumber JSON, HTML, and NDJSON messages are written to `reports/` and uploaded on both passing and failing runs. Local reproducibility matches CI on Node 24; on Node 20, `test:unit` runs while `test:unit:coverage` requires Node >= 22.8 (documented cleanly in `ADR-009`).
- **CI gaps:** `extended` omits `concurrency` and `lint:kanban`; `pages.yml` omits `lint:kanban` and job-level `timeout-minutes`; `lint:kanban` uses un-lockfiled `npx --yes`; and `docs/project-contract.md` lists only 3 of CI's 6 gates (Risks #6, #8).

### Dependency, Security, and Licence Pass

- **Lockfile and audit:** `package-lock.json` is present and up to date with `package.json` (`ws@8.23.1`, `cross-spawn@7.1.2`). `npm run audit:ci` passes (`0 CRITICAL`, `0 HIGH`). Full `npm audit` reports **12 moderate** vulnerabilities rooted in `glob <=14.0.5` and `minimatch 7.0.0 - 11.0.7` (DEP-03; full package chain and GHSA IDs recorded verbatim in [ANNEX/METRICS_AND_VALIDATION.md](ANNEX/METRICS_AND_VALIDATION.md)). Six targeted `overrides` in `package.json` (lines 11-21) are documented with rationale in [dependency-audit-policy.md](../../docs/dependency-audit-policy.md).
- **Outdated/pinned dependencies:** The Cypress trio (`cypress@15.17.0`, `@badeball/cypress-cucumber-preprocessor@25.0.0`, `@bahmutov/cypress-esbuild-preprocessor@2.2.8`) is deliberately pinned behind Cypress 16 / preprocessor 28 pending a Node 20 retirement decision (Risk #6 / backlog Risk #1). Non-trio dev pins (`eslint@10.6.0`, `typescript-eslint@8.62.1`) lag behind newer compatible releases (`typescript-eslint@8.75.0` cited by `npm audit`).
- **Secrets and unsafe-input surfaces:** Zero secrets, tokens, or credentials committed in tracked files. No shell execution (`child_process`/`exec`) exists in runtime or test code; inbound WebSocket payloads are parsed defensively via `JSON.parse` with fallback to raw string ([driver.ts](../../node-driver/driver.ts) lines 93-97) and checked with runtime type guards. `predicates.ts` traverses plain object properties with `Object` guards and no `eval`/`Function`.
- **Licence:** Declared **MIT** in both [LICENSE](../../LICENSE) (Copyright (c) 2026 Gary Brooks) and [package.json](../../package.json) (line 7), linked from [README.md](../../README.md) (line 215). Fully consistent.

---

[<- Previous: Project Review](03_PROJECT_REVIEWS/PROJECT_001_bfx-ws-screenplay.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)
