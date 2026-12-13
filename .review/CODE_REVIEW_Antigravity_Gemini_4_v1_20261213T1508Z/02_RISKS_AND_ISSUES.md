# Risks and Issues

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_bfx-ws-screenplay.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:08Z
**Baseline:** `7a346eb` (`main`)

Findings are numbered from highest to lowest priority. Every significant finding cites repository-relative paths, exact line numbers, impact, and concrete remediation steps. Contradictions against [docs/backlog.md](../../docs/backlog.md) are called out explicitly.

---

## Risk #1 (HIGH) - `scripts/run-suite.ts` can fail open to exit `0` when a stale environment-blocked report remains on disk

**Risk Description / Explanation:**
`scripts/run-suite.ts` drives Cypress through its Node module API and passes the Cucumber JSON report to `decideExitCode()` so a run whose only failures are `EnvironmentBlockedError` exits `0` (ADR-010). However, the wrapper neither deletes any pre-existing `reports/cucumber-report.json` before invoking `cypress.run()` nor short-circuits when `isFailedRun(results)` returns `true` (`CypressFailedRunResult`, e.g., bad config, missing browser, or spec compilation failure). In addition, `cypress.run({ ...forwardedOptions, env: { tags } })` overwrites any `--env` key/value pairs passed through `forwardedOptions`.

**Evidence Outline:**

- [run-suite.ts](../../scripts/run-suite.ts) (lines 25-35, 54-72):

```typescript
// scripts/run-suite.ts (lines 59-67)
const results = await cypress.run({ ...forwardedOptions, env: { tags } });

// A CypressFailedRunResult means Cypress could not complete the run at all
// (bad config, missing browser). It carries no scenario results, so the gate
// will keep it red -- which is exactly right: an unrun suite is not a pass.
const cypressExitCode = isFailedRun(results) ? results.failures || 1 : results.totalFailed;

const decision = decideExitCode(readReport(), cypressExitCode);
```

- [environmentBlockedGate.ts](../../scripts/environmentBlockedGate.ts) (lines 123-161): `decideExitCode()` evaluates `report` purely by content and returns `exitCode: 0` whenever `collectFailedScenarios(report)` finds at least one failed scenario and all carry `EnvironmentBlockedError`. It has no run ID or timestamp check to detect whether `reports/cucumber-report.json` came from an earlier run.
- [docs/backlog.md](../../docs/backlog.md) (lines 454-466, Potential Next Step 2): Correctly notes that `scripts/run-suite.ts` has no automated tests for missing, empty, or malformed reports, but does not identify the stale-report false-green defect or the `isFailedRun()` gate-bypass bug (scored only LOW 7 as a test-coverage candidate rather than a correctness defect).

**Impact Analysis:**

- Directly breaks ADR-010's primary safety invariant ("an unrun suite is not a pass"; the gate must never mask a crash or product failure).
- On any developer workstation or persistent runner where run N left an environment-blocked `reports/cucumber-report.json` in `reports/`, run N+1 crashing in Cypress startup, missing its browser binary, or failing to bundle specs (`CypressFailedRunResult`, or failing before Cucumber writes JSON) reads run N's report and returns **exit code `0` (false green)**.
- Passing `--env` flags via `npm run test:smoke -- --env key=val` silently drops the caller's `env` keys.

**Refactor Recommendation and Strategy:**

1. Remove any stale JSON report (`rmSync(REPORT_PATH, { force: true })`) immediately before calling `cypress.run(...)`.
2. When `isFailedRun(results)` is `true`, print `results.message` and exit non-zero immediately without calling `readReport()` or `decideExitCode()`.
3. Merge forwarded `env` options safely (`env: { ...(forwardedOptions.env as Record<string, unknown> | undefined), tags }`).
4. Extract the orchestration function (`runSuite(args, deps)`) with injectable `cypressRun`, `readFile`, and `removeFile` dependencies, add deterministic unit tests in `test/unit/` covering stale-report cleanup, `CypressFailedRunResult`, missing/empty/malformed JSON reports, and `--env` forwarding, and include `scripts/run-suite.ts` in `test:unit:coverage`.

---

## Risk #2 (HIGH) - Severe canonical state drift: `docs/backlog.md`, `README.md`, audit policy, plan index, and the published Kanban board contradict `main`

**Risk Description / Explanation:**
`docs/backlog.md` is the canonical project status source of truth and feeds `bfx-ws-screenplay_implementation-kanban_v1.html` (published to GitHub Pages). Currently `main` has diverged sharply from its own governance documents across three merged PRs (`#54` DEP-04, `#56` LIVE-01, `#57` LIFECYCLE-PILOTS), plus several secondary documentation contradictions.

**Evidence Outline:**

- **DEP-04 contradiction (HIGH open risk claimed on a fixed `main`):**
  - [package.json](../../package.json) (line 49) pins `"ws": "8.23.1"`, [package-lock.json](../../package-lock.json) resolves `ws@8.23.1` and `cross-spawn@7.1.2`, commit `55bbd04` (PR #54) merged to `main` on 2026-12-05, and `npm run audit:ci` passes with 0 CRITICAL / 0 HIGH / 12 MODERATE locally and on 9 subsequent `main` CI runs (through run `#49120011782` on 2026-12-13).
  - Yet [docs/backlog.md](../../docs/backlog.md) (lines 41-50, 384) still lists DEP-04 as **HIGH Priority (Score 20), Status: IN PROGRESS -- fix committed on branch `claude/dep-04-audit-high-20261205`; awaiting owner review, push and merge**.
  - [dependency-audit-policy.md](../../docs/dependency-audit-policy.md) (line 27) still states `"Until that branch merges, main remains red."`
  - [implementation-plans/_index.md](../../docs/implementation-plans/_index.md) (line 20) still states `"awaiting push, PR and merge"`.
  - [README.md](../../README.md) (lines 200, 206) still declares `ws` at `8.21.0` and `"As of 7 November 2026 ... 19 MODERATE"` instead of `8.23.1` and `12 MODERATE`.
  - [bfx-ws-screenplay_implementation-kanban_v1.html](../../bfx-ws-screenplay_implementation-kanban_v1.html) (generated from the stale backlog) publishes `DEP-04` as `In Progress (HIGH)` on GitHub Pages. Open unmerged PR #55 (`claude/dep-04-resolved-20261205`, opened 2026-12-05) holds the pending DEP-04 reconciliation.
- **LIVE-01 contradiction (root-cause fix merged on `main`, absent from backlog):**
  - Commit `bca0d11` (PR #56, merged 2026-12-06) updated [orderBook.ts](../../cypress/support/books/orderBook.ts) (lines 91-98, `wireAmount`), revised [ADR-007-checksum-numeric-token-contract.md](../../docs/adr/ADR-007-checksum-numeric-token-contract.md) (lines 3, 15-48), updated [SPECIFICATION.md](../../SPECIFICATION.md) (line 283), pinned [2026-12-06_run-47638187253.json](../../test/fixtures/live-01/2026-12-06_run-47638187253.json), updated [2026-11-23_live-01-recurrence-replay.md](../../docs/investigations/2026-11-23_live-01-recurrence-replay.md) (lines 91-97), and proved 10/10 Bitfinex CRC matches across both archived captures in [checksum-replay.test.ts](../../test/unit/checksum-replay.test.ts) (lines 409-437). Six consecutive scheduled nightly `@extended` runs on `main` (`47811274276` through `49000417774`, 7-12 December 2026) have passed since `bca0d11`.
  - Yet [docs/backlog.md](../../docs/backlog.md) (lines 57-121, 385) still describes LIVE-01 as `NEEDS INVESTIGATION (bounded replay/diagnostics merged; root cause unresolved)` with its newest update dated `2026-11-24`, with zero mention of PR #56 or the December capture, and no open PR exists to reconcile LIVE-01.
- **LIFECYCLE-PILOTS and secondary doc contradictions:**
  - PR #57 (`96fac45`) merged 2026-12-08, yet [implementation-plans/_index.md](../../docs/implementation-plans/_index.md) (lines 8, 14) still reports `Delivery in progress` (awaiting draft PR #58).
  - [README.md](../../README.md) (lines 88-96) ADR summary table omits `ADR-007`, `ADR-008`, and `ADR-009` even though lines 116 and 132-133 link/cite them; [SPECIFICATION.md](../../SPECIFICATION.md) (line 14) governance table lists `docs/adr/ADR-001..009`, omitting `ADR-010`.
  - [ADR-005-time-and-flake-policy.md](../../docs/adr/ADR-005-time-and-flake-policy.md) (line 10) still states a 30-second heartbeat constant, contradicting [config/index.ts](../../cypress/support/config/index.ts) (line 28, `heartbeatWaitMs: 45_000`) and [docs/backlog.md](../../docs/backlog.md) (line 435).
  - [pages.yml](../../.github/workflows/pages.yml) (lines 4-5) comment claims `"17 tickets, 16 of them Done"` when the published board holds 24 tickets.
  - [README.md](../../README.md) (line 61) and [ADR-002-screenplay-in-house.md](../../docs/adr/ADR-002-screenplay-in-house.md) (line 12) link `github.com/GBrooks1970/hand-baked-screenplay-pattern`, whereas the portfolio registry records `NeoCognitus70/hand-baked-screenplay-pattern`.
  - [2026-11-07_live-01-diagnostic-harness-and-handover-v10.md](../../docs/walkthroughs/2026-11-07_live-01-diagnostic-harness-and-handover-v10.md) (lines 13-21) contains 9 machine-local Windows `file:///d:/_CLAUDE_COWORK/...` links in a public repository.

**Impact Analysis:**

- Severely undercuts portfolio credibility: hiring managers and reviewers inspecting `README.md`, `docs/backlog.md`, or the live GitHub Pages board see an active HIGH security failure and an unresolved flagship bug on a repository whose `main` branch is actually green and patched.
- Breaks single-source-of-truth governance for future human or AI sessions, which are instructed to trust `docs/backlog.md` as authoritative.

**Refactor Recommendation and Strategy:**

1. Finalise and merge PR #55 (DEP-04 resolved) and PR #58 (LIFECYCLE-PILOTS delivery), or consolidate all pending post-merge reconciliations into one clean documentation PR after owner confirmation.
2. Reconcile LIVE-01 in `docs/backlog.md` with PR #56 (`bca0d11`), the 2026-12-06 fixture, revised `ADR-007`, and the six consecutive green nightly runs; obtain owner decision on Resolved vs Monitoring status.
3. Reconcile `README.md` (pin table `ws@8.23.1`, 12-moderate audit snapshot, ADR-007..009 rows, repo link), `SPECIFICATION.md` (`ADR-001..010`), `ADR-005` (`45 s`), `pages.yml` header comment, and replace `file:///d:/...` walkthrough links with repository-relative paths.
4. Run `npm run kanban:sync` and `npm run lint:kanban` so the GitHub Pages board matches the reconciled backlog.

---

## Risk #3 (MEDIUM) - Quiet-window timeout classifiers assert a "schema-valid snapshot" without validating the snapshot payload or filtering non-snapshot frames

**Risk Description / Explanation:**
When a bounded wait times out on ticker, candles, book checksums, or trades, the Cypress-side timeout handlers peek `{ kind: 'channel', chanId, frameType: 'data' }` and treat `dataFrames.length > 0` as proof that a schema-valid snapshot arrived. However, `frameType: 'data'` in `node-driver/predicates.ts` matches *any* array frame on `chanId` where `frame[1] !== 'hb'` -- including `cs`, `tu`, or malformed frames. In addition, `classifyTradeStarvation.ts` hardcodes `malformedFrameSeen: false`.

**Evidence Outline:**

- [classifyChannelStarvation.ts](../../cypress/support/screenplay/streams/classifyChannelStarvation.ts) (lines 53-72):

```typescript
// cypress/support/screenplay/streams/classifyChannelStarvation.ts (lines 53-72)
ability.peek({ kind: 'channel', chanId, frameType: 'data' }).then((dataFrames) =>
  ability
    .peek(countedFrames ?? { kind: 'channel', chanId, frameType: 'data' })
    .then((matched): BufferedFrame[] => {
      const observedCount = countedFrames ? matched.length : Math.max(0, matched.length - 1);
      const evidence: ChannelWindowEvidence = {
        ...
        snapshotReceived: dataFrames.length > 0,
```

- [classifyTradeStarvation.ts](../../cypress/support/screenplay/trades/classifyTradeStarvation.ts) (lines 34-54): sets `snapshotReceived: dataFrames.length > 0` and `malformedFrameSeen: false` unconditionally, without validating `dataFrames[0]` against `isTradeFields` or checking buffered `tu` frames.
- [predicates.ts](../../node-driver/predicates.ts) (lines 49-55): `frameType === 'data'` excludes only `frame[1] === 'hb'`.
- [channelWindowDiagnostics.ts](../../cypress/support/screenplay/streams/channelWindowDiagnostics.ts) (lines 141-143) and [tradeStreamDiagnostics.ts](../../cypress/support/screenplay/trades/tradeStreamDiagnostics.ts) (lines 134-135): both emit `EnvironmentBlockedError` stating `"connection, subscription and a schema-valid snapshot are all present, so this is a quiet market, not a product failure"`.
- [package.json](../../package.json) (line 32): neither `classifyChannelStarvation.ts` nor `classifyTradeStarvation.ts` is unit-tested or included in `test:unit:coverage`.

**Impact Analysis:**

- If an upstream schema break causes the exchange to send a malformed snapshot (or a `cs`/`tu` frame with no valid snapshot) and subsequent updates fail to satisfy the wait, the classifier converts a **product/schema regression** into an `EnvironmentBlockedError`, which `scripts/run-suite.ts` (ADR-010) then passes with exit code `0`.
- The `malformed` branch in `classifyTradeStream()` -- which ADR-008 explicitly ranked above `starved` so malformed frames stay loud -- is unreachable from production Cypress execution because `classifyTradeStarvation.ts` always passes `malformedFrameSeen: false`.

**Refactor Recommendation and Strategy:**

1. Pass a channel-specific snapshot validator callback (reusing `isTickerFields`, `isTradeFields`, `isBookLevel`, and `isCandleFields`) into `onChannelObservationTimeout` and `onTradeObservationTimeout`.
2. In `classifyTradeStarvation.ts`, validate `snapshotPayload` elements and any buffered `tu` frames with `isTradeFields`, setting `malformedFrameSeen: true` on schema violations and `snapshotReceived: true` only when a schema-valid snapshot array arrived.
3. In `classifyChannelStarvation.ts`, set `snapshotReceived: true` only when `dataFrames[0]` passes the channel's snapshot guard (and for book checksums, ensure `dataFrames[0]` is a book snapshot array rather than a `cs` frame).
4. Add unit tests for both Cypress-side gatherers using the mocked `CommunicateOverWebSocket` pattern from [checksum-replay.test.ts](../../test/unit/checksum-replay.test.ts) and add both files to `test:unit:coverage`.

---

## Risk #4 (MEDIUM) - Undocumented SDD deviation on SPEC-004 parameterisation and incomplete ADR-010 quiet-window coverage

**Risk Description / Explanation:**
Two behavioural gaps sit between the normative specification/ADRs and the implemented feature/task layer: (1) SPEC-004 omits the parameterised Scenario Outline (`tETHUSD` and precision/frequency/length combinations) specified in `SPECIFICATION.md`, leaving `SYMBOLS.secondary` dead in config with no ADR change note; (2) two bounded multi-frame waits (`ObserveBookUpdates` and `HeartbeatsObservedOn`) remain outside ADR-010's timeout classification.

**Evidence Outline:**

- [SPECIFICATION.md](../../SPECIFICATION.md) (lines 282, 324): requires `"Subscribing to the book (parameterised precision/frequency/length via Scenario Outline) yields an ack echoing the parameters"` and records owner confirmation of `"tETHUSD as the second parameterised pair for the SPEC-004 Scenario Outline"`.
- [config/index.ts](../../cypress/support/config/index.ts) (line 50): defines `secondary: 'tETHUSD'`, which has zero references elsewhere in `cypress/`, `node-driver/`, `scripts/`, or `test/`.
- [SPEC-004-book-channel.feature](../../cypress/e2e/features/SPEC-004-book-channel.feature) (lines 1-30) and [SubscribeToTheOrderBook.ts](../../cypress/support/screenplay/tasks/SubscribeToTheOrderBook.ts) (lines 11-33): hardcode `SYMBOLS.primary` (`tBTCUSD`) and `BOOK_SETTINGS` (`P0/F0/25`) with no Scenario Outline and no ADR change note (contravening `SPECIFICATION.md` Section 10 rule 3).
- [ADR-010-quiet-window-classification-and-gating.md](../../docs/adr/ADR-010-quiet-window-classification-and-gating.md) (line 57): states `"Classify every bounded 'at least N frames' window"`.
- [ObserveBookUpdates.ts](../../cypress/support/screenplay/tasks/ObserveBookUpdates.ts) (lines 22-29): waits 30 s for `minCount: 51` (snapshot + 50 updates) with no `onTimeout` handler.
- [HeartbeatsObservedOn.ts](../../cypress/support/screenplay/questions/HeartbeatsObservedOn.ts) (lines 14-22): waits 45 s for 2 `hb` frames on `tZECBTC` with no `onTimeout` handler to distinguish active trading on the "quiet" pair (which legitimately suppresses heartbeats) from genuine channel silence.

**Impact Analysis:**

- Weakens the repository's flagship SDD claim that deviations from `SPECIFICATION.md` always carry an ADR change note.
- Leaves two live `@extended` waits exposed to unclassified nightly red runs whenever `tBTCUSD` emits fewer than 50 book updates in 30 s or `tZECBTC` experiences a brief burst of trades during the 45 s heartbeat window.

**Refactor Recommendation and Strategy:**

1. Decide with the owner (see Recorded Questions in [05_RECOMMENDATIONS.md](05_RECOMMENDATIONS.md)) whether to add the SPEC-004 subscription-echo Scenario Outline (covering `tBTCUSD`/`tETHUSD` and `P0`/`P1` or `len: 25`/`100`) or record an ADR explaining why `P0/F0/25` on `tBTCUSD` is sufficient and prune unused `SYMBOLS.secondary`.
2. Attach `onChannelObservationTimeout` (`quietFloor: 1`) to `ObserveBookUpdates.atLeast()` so a slow book (e.g., 35/50 updates in 30 s) classifies as quiet while 0 updates stays a loud product failure.
3. Add a timeout classifier to `HeartbeatsObservedOn.theTradesChannel()` that peeks `te`/`tu` frames: if live trades arrived on the quiet symbol and reset Bitfinex's 15 s idle timer, classify as `EnvironmentBlockedError`; if neither heartbeats nor trades arrived, keep it a loud `AssertionError`.

---

## Risk #5 (MEDIUM) - Defects and unfulfilled contract in `scripts/diagnose-orderbook-checksum.ts`

**Risk Description / Explanation:**
The out-of-band diagnostic probe added for LIVE-01 (`npm run diagnose:checksum`) has a parsing bug on unsequenced checksum frames, skips validation of the `conf` acknowledgement and CLI integer arguments, and does not implement its documented raw-wire-token inspection capability.

**Evidence Outline:**

- [diagnose-orderbook-checksum.ts](../../scripts/diagnose-orderbook-checksum.ts) (lines 74-87):

```typescript
// scripts/diagnose-orderbook-checksum.ts (lines 75-87)
const lastElement = frame[frame.length - 1];
const hasSeq = typeof lastElement === 'number' && Number.isInteger(lastElement) && frame.length >= 3;
const seq = hasSeq ? (lastElement as number) : undefined;

// Checksum frame: [chanId, "cs", checksum, seq?]
if (frame[1] === 'cs' && typeof frame[2] === 'number') {
  return {
    chanId,
    type: 'checksum',
    expectedChecksum: frame[2],
    seq,
  };
}
```

  On a 3-element checksum frame `[42, 'cs', -1807767595]` (without `SEQ_ALL`), `frame.length >= 3` is `true` and `lastElement` is `frame[2]`, so `parseSequencedFrame` sets `seq = -1807767595` (misreading the CRC-32 checksum as a sequence number).
- [diagnose-orderbook-checksum.ts](../../scripts/diagnose-orderbook-checksum.ts) (line 11 vs lines 197-283): header comment (and [docs/backlog.md](../../docs/backlog.md) line 78) claims the tool inspects `"1. Raw wire tokens before JSON parsing"`, yet `rawText` is discarded immediately after `JSON.parse(rawText)` (line 201) and is never logged or retained on checksum mismatch.
- [diagnose-orderbook-checksum.ts](../../scripts/diagnose-orderbook-checksum.ts) (lines 212-225, 331-339): proceeds to subscribe on `evt.event === 'conf'` without checking `evt.status === 'OK'` or `evt.flags === COMBINED_DIAGNOSTIC_CONF`; parses `--count=` and `--timeout=` via `parseInt` without rejecting `NaN` or non-positive numbers; does not check platform maintenance codes (`20051`/`20060`/`platform.status === 0`).
- [package.json](../../package.json) (line 32): `scripts/diagnose-orderbook-checksum.ts` is excluded from `test:unit:coverage`.

**Impact Analysis:**

- If Bitfinex declines `SEQ_ALL` or emits an unsequenced `cs` frame, the probe silently reports bogus sequence gaps using signed CRC values as sequence numbers.
- Operators running `npm run diagnose:checksum` expecting raw wire token logs will not obtain raw pre-JSON tokens during a mismatch.

**Refactor Recommendation and Strategy:**

1. Compute `seq` per frame shape: for `'cs'` frames require `frame.length >= 4` (`frame[3]`); for `'hb'` and data frames require `frame.length >= 3` (`frame[2]`). Add unit tests in [diagnose-checksum.test.ts](../../test/unit/diagnose-checksum.test.ts) covering unsequenced `[chanId, 'cs', checksum]` frames.
2. Either retain a bounded ring buffer of raw wire text strings and print the last N raw frames on mismatch, or correct the script header and docs so they do not promise raw-wire inspection.
3. Assert `evt.status === 'OK'` and `evt.flags === COMBINED_DIAGNOSTIC_CONF` before subscribing, validate positive integer CLI args, and add the pure parsing functions to `test:unit:coverage`.

---

## Risk #6 (MEDIUM) - Residual moderate audit findings (DEP-03), Node 20 vs Cypress 16 deadlock (Risk #1), and un-lockfiled `npx --yes` CI gate

**Risk Description / Explanation:**
While `npm run audit:ci` passes (`0 CRITICAL`, `0 HIGH`), full `npm audit` reports 12 moderate findings across `glob` and `minimatch` chains (DEP-03), the Cypress/cucumber-preprocessor trio remains blocked on a Node 20 retirement decision (backlog Risk #1), live Cypress runs emit an `allowCypressEnv` deprecation warning ahead of Cypress 16, and `lint:kanban` runs via `npx --yes` outside `package-lock.json`.

**Evidence Outline:**

- `npm audit` (executed 2026-12-13): 12 moderate vulnerabilities rooted in `glob <=14.0.5` (`GHSA-3g3m-2fjr-6pw4`, `GHSA-qxr8-q827-836c`, `GHSA-c6wh-w8c3-cv3g`) and `minimatch 7.0.0 - 11.0.7` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) affecting `mocha`, `eslint@10.6.0`, `@eslint/config-array`, `typescript-eslint@8.62.1`, and `find-cypress-specs`. `npm audit` now identifies `typescript-eslint@8.75.0` as an upstream fix candidate within the same `8.x` major (pinned exactly at `8.62.1` in [package.json](../../package.json) line 48).
- [docs/backlog.md](../../docs/backlog.md) (lines 142-178) and [ADR-009-node-support-baseline.md](../../docs/adr/ADR-009-node-support-baseline.md): Cypress 16 / preprocessor 28 drops Node 20 (`^22 || ^24 || >=26`), while [package.json](../../package.json) (line 9) pins `"node": ">=20"`. Note that upstream Node 20 reached Maintenance EOL in April 2026, so as of December 2026 the repository is defending an EOL floor.
- Live `npm run test:smoke` output (2026-12-13): Cypress 15.17.0 prints `"Warning: The allowCypressEnv configuration option is enabled. This allows any browser code to read values from Cypress.env(). This is insecure and will be removed in a future major version."`, affecting [run-suite.ts](../../scripts/run-suite.ts) (line 59, `env: { tags }`) and preprocessor tag handling on future Cypress upgrades.
- [package.json](../../package.json) (lines 27-28) and [ci.yml](../../.github/workflows/ci.yml) (lines 50-52): `lint:kanban` invokes `npx --yes portfolio-kanban-generator@1.2.0` despite the workflow comment calling it `"offline-ish"` -- because it is absent from `devDependencies`/`package-lock.json`, `npx` fetches it over the network with no lockfile integrity pin.
- Local workspace observation: `npm ls` reported `ws@8.21.0 invalid: "8.23.1"` in `node_modules/` because `npm ci` had not been re-run locally after pulling PR #54.

**Impact Analysis:**

- Moderate dev-toolchain vulnerabilities persist longer than necessary where non-trio ESLint/typescript-eslint updates may already resolve part of DEP-03 without touching Cypress or Node 20.
- Continuing to support an EOL Node 20 floor indefinitely blocks Cypress 16 / cucumber-preprocessor 28 adoption and traps the repo on a deprecated `Cypress.env()` configuration path.
- `npx --yes` in CI introduces a transient registry dependency and bypasses `package-lock.json` integrity verification and `npm audit`.

**Refactor Recommendation and Strategy:**

1. Under DEP-03, evaluate updating `eslint`, `@eslint/js`, and `typescript-eslint` within their current majors (`10.x` / `8.x`) to determine how many of the 12 moderate findings clear while keeping the Cypress trio and Node 20 untouched.
2. Put a formal Node 20 retirement decision to the owner (`package.json#engines` `>=22` or `>=24`, `ADR-009` update), then plan a coordinated Cypress 16 + preprocessor 28 + `allowCypressEnv` migration.
3. Move `portfolio-kanban-generator@1.2.0` into exact-pinned `devDependencies` (or document a deliberate exception if transitive deps affect `npm audit`) so `lint:kanban` is lockfile-pinned and genuinely offline after `npm ci`.

---

## Risk #7 (LOW) - Minor transport teardown, layering boundary, and schema-guard inconsistencies

**Risk Description / Explanation:**
Several small, localised engineering rough edges exist across the Node driver, schema catalogue, and Screenplay support modules.

**Evidence Outline:**

- **Unhandled socket `error` hazard during teardown ([driver.ts](../../node-driver/driver.ts) lines 138-139, 229-230):** `settle()` (on open timeout/failure) and `close()` call `socket.removeAllListeners()` right before `socket.terminate()` / `socket.close()`. In `ws`, terminating or closing a `CONNECTING` socket can emit an asynchronous `'error'` event; with all listeners removed, Node's `EventEmitter` can throw an unhandled error event. (Inferred from standard `ws` behaviour; unit tests use a fake socket double that does not emit `'error'` on `terminate()`/`close()`.)
- **Layering inversion in [candlesChannel.ts](../../cypress/schemas/candlesChannel.ts) (line 18):** Imports `Expectation, satisfies` from `../support/screenplay/core`, coupling the pure schema layer to Screenplay core, whereas [bookChannel.ts](../../cypress/schemas/bookChannel.ts) remains pure and places its Screenplay `Expectation` in [invariants.ts](../../cypress/support/books/invariants.ts).
- **Comment vs code contradiction in [tickerChannel.ts](../../cypress/schemas/tickerChannel.ts) (lines 9-10 vs line 43):** Lines 9-10 state `"Funding (f-prefixed) tickers use a longer array and are rejected by the length check by design"`, yet line 43 uses `payload.length >= 10` (to tolerate the undocumented 11th `null`), which accepts 16-element funding tickers as well.
- **Error taxonomy mismatch on mid-scenario disconnect ([CommunicateOverWebSocket.ts](../../cypress/support/screenplay/abilities/CommunicateOverWebSocket.ts) lines 90-92 vs [errors.ts](../../cypress/support/screenplay/core/errors.ts) line 9):** A mid-scenario remote socket drop without a `20051`/`20060` code throws `ConfigurationError` (documented as framework misuse rather than a transport/SUT fault).
- **Unbounded frame buffer & duplicated fallback timeout ([driver.ts](../../node-driver/driver.ts) lines 82, 98, 208, 213-216):** `session.frames` grows without bound and `poll()` scans `O(N)` every 100 ms; line 208 hardcodes fallback `10_000` outside `config/index.ts`.
- **Stale source comment ([tradeStreamDiagnostics.ts](../../cypress/support/screenplay/trades/tradeStreamDiagnostics.ts) line 16):** References removed script `scripts/check-trade-starvation-classification.ts` instead of `test/unit/trade-stream-classification.test.ts`.
- **Pure modules omitted from branch-coverage include list ([package.json](../../package.json) line 32):** `cypress/support/screenplay/questions/bookFolding.ts` is omitted from `--test-coverage-include` despite being pure and critical to book folding.

**Impact Analysis:**

- Low immediate breakage probability in the current 23-scenario suite, but increases maintenance friction and weakens the pedagogical clarity of strict layer boundaries and schema contracts.

**Refactor Recommendation and Strategy:**

1. Attach a no-op `socket.on('error', () => {})` immediately after `socket.removeAllListeners()` before `terminate()`/`close()` in `node-driver/driver.ts`, and add a lifecycle test proving an error emitted during close/terminate does not throw unhandled.
2. Move `candlesRespectOhlcInvariants` out of `cypress/schemas/candlesChannel.ts` into a `cypress/support/candles/invariants.ts` module (mirroring `books/invariants.ts`), keeping `cypress/schemas/` 100% dependency-free.
3. Tighten `isTickerFields` to accept length 10 or length 11 with a trailing `null` (or update lines 9-10 so the comment accurately reflects the open-tail rule).
4. Add `bookFolding.ts` to `test:unit:coverage` and fix the stale comment in `tradeStreamDiagnostics.ts`.

---

## Risk #8 (LOW) - CI workflow parity gaps, unverified Prettier formatting, and project-contract gate drift

**Risk Description / Explanation:**
The `smoke`, `extended`, and `pages` workflows do not enforce a consistent set of static gates or concurrency protections, `prettier` is installed without any check script, and `docs/project-contract.md` omits three gates that CI actually enforces.

**Evidence Outline:**

- [ci.yml](../../.github/workflows/ci.yml) (lines 30-32, 52 vs lines 64-89): `smoke` configures `concurrency: group: ci-smoke-${{ github.ref }}, cancel-in-progress: true` and runs `npm run lint:kanban`, whereas `extended` has **no `concurrency` block** (allowing a manual `workflow_dispatch` and the `02:17 UTC` nightly schedule to run two full 23-scenario live-API suites simultaneously) and skips `npm run lint:kanban`.
- [pages.yml](../../.github/workflows/pages.yml) (lines 34-68): deploys `bfx-ws-screenplay_implementation-kanban_v1.html` with only two `grep` checks (`payload-tickets`, `"id":"RISK-1"`), without running `npm run lint:kanban` and without a job-level `timeout-minutes` (only step-level `timeout-minutes: 30` on `deploy-pages` at line 68).
- [package.json](../../package.json) (line 45) and [.prettierrc.json](../../.prettierrc.json): `prettier@3.9.4` is installed as an exact devDependency, yet `package.json` defines no `format` or `format:check` script, Prettier is never executed in CI, and [eslint.config.mjs](../../eslint.config.mjs) does not integrate Prettier.
- [docs/project-contract.md](../../docs/project-contract.md) (lines 5-7) vs [ci.yml](../../.github/workflows/ci.yml) (lines 43-57): the project contract lists only `npm run typecheck`, `npm run lint`, and `npm run test:smoke`, omitting `npm run audit:ci`, `npm run lint:kanban`, and `npm run test:unit:coverage` which CI enforces as mandatory gates on every push and PR.

**Impact Analysis:**

- Local/agent runs following `docs/project-contract.md` alone can pass locally and still fail CI on `audit:ci`, `lint:kanban`, or `test:unit:coverage`.
- Concurrent scheduled + dispatched `extended` runs violate live-API etiquette and can trigger Bitfinex public rate limits.
- Unchecked Prettier config creates silent formatting drift between human and agent commits.

**Refactor Recommendation and Strategy:**

1. Add a `concurrency` group (`ci-extended-${{ github.ref }}`, `cancel-in-progress: false` so scheduled runs finish cleanly without overlapping) and `npm run lint:kanban` to the `extended` job in `.github/workflows/ci.yml`.
2. Add job-level `timeout-minutes: 15` to `.github/workflows/pages.yml` and align its header comment with the live board.
3. Add `"format:check": "prettier --check ."` to `package.json` (and wire it into `ci.yml` after formatting any pre-existing drift) or remove unused `prettier` if formatting is intentionally editor-only.
4. Reconcile `docs/project-contract.md` `## Gates` (and the portfolio registry row) so local contract gates include `npm run audit:ci`, `npm run lint:kanban`, and `npm run test:unit:coverage` (noting the Node >= 22.8 coverage caveat from ADR-009).

---

[<- Previous: Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_bfx-ws-screenplay.md)
