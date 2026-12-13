# Migration Plans

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Annex - Metrics and Validation ->](ANNEX/METRICS_AND_VALIDATION.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:08Z
**Baseline:** `7a346eb` (`main`)

Each plan follows the repository's SDD and implementation-approval workflow (`docs/implementation-plans/`, owner approval before substantive code changes, branch + PR, never direct push to `main`).

## Plan 1: Single Source of Truth for Features, Specification, Backlog, and Published Kanban

Features are already consolidated under `cypress/e2e/features/` (no duplicate feature stores exist). The active single-source-of-truth migration needed is **reconciling the governance chain (`SPECIFICATION.md` -> `docs/adr/` -> `docs/backlog.md` -> `bfx-ws-screenplay_implementation-kanban_v1.html` -> `README.md`)** and closing the `SPEC-004` spec-to-feature gap:

- **Reconcile merged PRs #54, #56, and #57 first:** Obtain owner confirmation on Q1 and Q2 ([05_RECOMMENDATIONS.md](05_RECOMMENDATIONS.md)), merge or supersede open PR #55 (DEP-04) and draft PR #58 (LIFECYCLE-PILOTS), and update `LIVE-01` in [docs/backlog.md](../../docs/backlog.md) with PR #56 (`bca0d11`), the 2026-12-06 capture, revised `ADR-007`, and the six consecutive green nightly runs.
- **Synchronise `README.md`, `SPECIFICATION.md`, `ADR-005`, and `docs/project-contract.md`:** Update `README.md` (`ws@8.23.1`, 12 moderate DEP-03 count, ADR-007/008/009 table entries, `NeoCognitus70/hand-baked-screenplay-pattern` link), update `SPECIFICATION.md` governance table to `ADR-001..010`, update `ADR-005` heartbeat constant from `30 s` to `45 s`, align `docs/project-contract.md` `## Gates` with `ci.yml`, and replace `file:///d:/...` links in [2026-11-07_live-01-diagnostic-harness-and-handover-v10.md](../../docs/walkthroughs/2026-11-07_live-01-diagnostic-harness-and-handover-v10.md).
- **Regenerate and verify the public Kanban board:** Run `npm run kanban:sync` and `npm run lint:kanban` in the same PR so `bfx-ws-screenplay_implementation-kanban_v1.html` (and GitHub Pages after merge) immediately drops the stale HIGH DEP-04 card and reflects current `main`.
- **Resolve the `SPEC-004` Scenario Outline deviation (Q3):** Either add a parameterised Scenario Outline in [SPEC-004-book-channel.feature](../../cypress/e2e/features/SPEC-004-book-channel.feature) exercising `tBTCUSD` and `tETHUSD` (extending `SubscribeToTheOrderBook` with symbol/precision/frequency/length parameters), or author an ADR change note documenting single-pair `P0/F0/25` scope and removing unused `SYMBOLS.secondary`.
- **Add a lightweight documentation/gate parity discipline:** In future feature or dependency PRs, require backlog, README pin table, `dependency-audit-policy.md`, and `kanban:sync` updates in the PR checklist (or a tracked immediate follow-up PR merged before the next unrelated change) so `main` never drifts behind merged code again.

## Plan 2: Docker Compose for Local Development (N/A for Live SUT; Deterministic Local Replay Alternative)

- **Docker Compose for SUT:** `N/A` - The system under test is the live public **Bitfinex WebSocket API v2** (`wss://api-pub.bitfinex.com/ws/2`). Bitfinex is a third-party financial exchange with no container image to host locally, and testing against the real non-deterministic public feed is an explicit portfolio goal ([SPECIFICATION.md](../../SPECIFICATION.md) Section 1.1).
- **Keep local development lightweight and container-free:** Running `npm ci`, `npm run test:unit:coverage`, `npm run typecheck`, `npm run lint`, and `npm run test:smoke` requires only Node 24 (or Node 20 for static + `test:unit`), avoiding Docker overhead and matching `ADR-002`'s "`npm ci` alone" portability principle.
- **Address the real local-reproducibility gap (stale `node_modules` and stale `reports/`):** Document `npm ci` after pulling dependency updates (preventing the `ws@8.21.0` vs `8.23.1` drift observed locally) and fix [scripts/run-suite.ts](../../scripts/run-suite.ts) to delete `reports/cucumber-report.json` before every run (Risk #1).
- **Close the deterministic fault-injection gap without Docker:** Instead of introducing containers, build unit/integration harnesses in `test/unit/` using the existing injectable `DriverDeps` seam ([driver.ts](../../node-driver/driver.ts)) and mocked `CommunicateOverWebSocket` pattern ([checksum-replay.test.ts](../../test/unit/checksum-replay.test.ts)) to deterministically test `run-suite.ts`, `classifyChannelStarvation.ts`, and `classifyTradeStarvation.ts` offline.
- **Optional future local replay harness:** If offline execution of all 23 Cypress scenarios ever becomes desirable (e.g., for testing `EnvironmentBlockedError` flows or running `@extended` on PRs without hitting Bitfinex rate limits), spin up a tiny in-process Node `ws.WebSocketServer` fed by `test/fixtures/frames.fixtures.json` and `test/fixtures/live-01/*.json` rather than Docker Compose.

## Plan 3: GitHub Actions / Workflow Hardening and Toolchain Migration (Node 20 -> Cypress 16)

- **Stage 1 - Harden existing CI and Pages workflows immediately (Risk #8):** Add `concurrency` (`group: ci-extended-${{ github.ref }}`, `cancel-in-progress: false`) and `npm run lint:kanban` to the `extended` job in [.github/workflows/ci.yml](../../.github/workflows/ci.yml) so manual dispatches and nightly runs never collide on the live API; add job-level `timeout-minutes: 15` and update the stale ticket-count comment in [.github/workflows/pages.yml](../../.github/workflows/pages.yml).
- **Stage 2 - Land fail-closed gate and coverage improvements in CI (Risks #1, #3, #5, #7):** After fixing `run-suite.ts`, timeout-classifier snapshot validation, and `diagnose-orderbook-checksum.ts`, expand `--test-coverage-include` in [package.json](../../package.json) (line 32) to include `scripts/run-suite.ts`, `classifyChannelStarvation.ts`, `classifyTradeStarvation.ts`, `bookFolding.ts`, and `diagnose-orderbook-checksum.ts`, keeping the >= 80% branch floor enforced in both CI jobs.
- **Stage 3 - Lockfile-pin Kanban generator and gate formatting (Risks #6, #8):** Evaluate adding `portfolio-kanban-generator@1.2.0` to exact-pinned `devDependencies` (verifying `npm run audit:ci` stays at 0 HIGH) so `lint:kanban` no longer downloads un-lockfiled code via `npx --yes` on every CI run; wire `"format:check": "prettier --check ."` into `ci.yml` (or remove unused `prettier`).
- **Stage 4 - Reduce DEP-03 moderate audit surface without moving Cypress (Risk #6):** Under an approved DEP-03 plan, test bumping exact dev pins for `eslint`, `@eslint/js`, and `typescript-eslint` within their current majors (where `npm audit` already reports `typescript-eslint@8.75.0` as patched) and verify `typecheck`, `lint`, `test:unit:coverage`, and Node 20 compatibility.
- **Stage 5 - Owner-approved Node 20 retirement and Cypress 16 / preprocessor 28 migration (backlog Risk #1):** Once the owner approves retiring EOL Node 20 (Q4), update `ADR-009`, `package.json#engines` (`>=22` or `>=24`), and `README.md`; upgrade `cypress` (15.17.0 -> 16.x), `@badeball/cypress-cucumber-preprocessor` (25.0.0 -> 28.x), and compatible `esbuild` together; migrate `allowCypressEnv` / `env: { tags }` in [cypress.config.ts](../../cypress.config.ts) and [scripts/run-suite.ts](../../scripts/run-suite.ts) to eliminate the Cypress 15.17 deprecation warning; and prove the upgrade with all static/unit/audit gates plus three green `@smoke` runs and a dispatched `@extended` CI run.

---

[<- Previous: Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z.md) | [Next: Annex - Metrics and Validation ->](ANNEX/METRICS_AND_VALIDATION.md)
