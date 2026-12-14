# Code Review: bfx-ws-screenplay

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:08Z
**Scope:** Full repository code review against `docs/backlog.md` and the normative `SPECIFICATION.md`
**Baseline:** `7a346eb` (`main`, post PR #59)
**Review version:** Antigravity_Gemini_4 v1

## Table of Contents

1. [Executive Summary](01_EXECUTIVE_SUMMARY.md) - Overall design quality, code quality, highlights, pedagogical value, and validation summary.
2. [Risks and Issues](02_RISKS_AND_ISSUES.md) - Prioritised HIGH-to-LOW risk register with file:line evidence, impact analysis, and remediation strategies.
3. [Project Review](03_PROJECT_REVIEWS/PROJECT_001_bfx-ws-screenplay.md) - Single-repository deep review across architecture, Screenplay fidelity, tests, CI, security, and docs.
4. [Cross-Cutting Analysis](04_CROSS_PROJECT_ANALYSIS.md) - Cross-layer analysis within the repository (suite, driver, gate, CI, dependencies, security, licence, and docs).
5. [Recommendations](05_RECOMMENDATIONS.md) - Prioritised refactors, immediate next steps, future project ideas, and recorded owner questions.
6. [Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) - Evaluation against Test Pyramid, SOLID, KISS, YAGNI, API/schema contracts, ISTQB strategies, and pedagogical value.
7. [Migration Plans](07_MIGRATION_PLANS.md) - Structured plans for specification/backlog governance, local testability/Docker rationale, and GitHub Actions/toolchain evolution.
8. [Annex: Metrics, Validation and Audit](ANNEX/METRICS_AND_VALIDATION.md) - Empirical command outputs, branch coverage table, backlog-vs-main contradiction matrix, and full dependency/security/licence pass.

## Structure Summary

This is a single-repository review of `bfx-ws-screenplay`, following the single-repository customisation notes of the portfolio code-review template. `03_PROJECT_REVIEWS/` contains only [PROJECT_001_bfx-ws-screenplay.md](03_PROJECT_REVIEWS/PROJECT_001_bfx-ws-screenplay.md); [04_CROSS_PROJECT_ANALYSIS.md](04_CROSS_PROJECT_ANALYSIS.md) analyses cross-cutting concerns across the repository's internal layers (Gherkin features, step definitions, in-house Screenplay framework, Node WebSocket driver, build gate, diagnostic script, CI workflows, dependency policy, and documentation). Where a template area does not apply (such as REST/OpenAPI or Docker Compose for a live public exchange SUT), the heading is retained with an explicit `N/A` justification.

## Key Findings

- **HIGH (Risk #1) - Stale-report false-green defect in the ADR-010 build gate wrapper:** [run-suite.ts](../../scripts/run-suite.ts) (lines 26-35, 59-71) neither clears `reports/cucumber-report.json` before `cypress.run()` nor short-circuits on `isFailedRun(results)`. If a previous run left an environment-blocked report on disk, a subsequent Cypress crash, missing browser, or spec compilation error reads the stale report and exits `0` (false green), violating ADR-010's core fail-closed guarantee.
- **HIGH (Risk #2) - Severe canonical state drift contradicting `docs/backlog.md` and the published Kanban board:** `main` already includes PR #54 (`55bbd04`, DEP-04 fix: `ws@8.23.1`, `cross-spawn@7.1.2`, `audit:ci` passing) and PR #56 (`bca0d11`, LIVE-01 fix: revised ADR-007 small-amount rule, 10/10 offline CRC replay matches, 6 consecutive green nightly runs). Yet [docs/backlog.md](../../docs/backlog.md) (lines 41-121, 384-385), [README.md](../../README.md) (lines 200-206), [dependency-audit-policy.md](../../docs/dependency-audit-policy.md) (line 27), [implementation-plans/_index.md](../../docs/implementation-plans/_index.md) (lines 14, 20), and the live GitHub Pages Kanban board still present DEP-04 as an open HIGH failure ("main remains red") and LIVE-01 as unresolved since 24 November 2026.
- **MEDIUM (Risk #3) - Quiet-window classifiers claim a schema-valid snapshot without validating the snapshot frame:** [classifyChannelStarvation.ts](../../cypress/support/screenplay/streams/classifyChannelStarvation.ts) (lines 53-72) and [classifyTradeStarvation.ts](../../cypress/support/screenplay/trades/classifyTradeStarvation.ts) (lines 34-54) set `snapshotReceived: dataFrames.length > 0` (and hardcode `malformedFrameSeen: false`) even though `frameType: 'data'` matches any non-`hb` channel array (including `cs`, `tu`, or malformed frames). A corrupt snapshot during a quiet window can therefore be misclassified as `EnvironmentBlockedError` and passed by the ADR-010 gate.
- **MEDIUM (Risk #4) - Undocumented SDD deviation on SPEC-004 parameterisation and incomplete ADR-010 wait coverage:** [SPEC-004-book-channel.feature](../../cypress/e2e/features/SPEC-004-book-channel.feature) omits the parameterised Scenario Outline (`tETHUSD`, precision/frequency/length) specified in [SPECIFICATION.md](../../SPECIFICATION.md) (lines 282, 324), leaving `SYMBOLS.secondary` in [config/index.ts](../../cypress/support/config/index.ts) (line 50) unused without an ADR note; meanwhile [ObserveBookUpdates.ts](../../cypress/support/screenplay/tasks/ObserveBookUpdates.ts) (lines 22-29) and [HeartbeatsObservedOn.ts](../../cypress/support/screenplay/questions/HeartbeatsObservedOn.ts) (lines 14-22) lack ADR-010 timeout classification.
- **MEDIUM (Risk #5) - Bug and contract mismatch in out-of-band checksum diagnostic script:** [diagnose-orderbook-checksum.ts](../../scripts/diagnose-orderbook-checksum.ts) (lines 75-87) treats `frame[2]` (the CRC-32 checksum) as `seq` on 3-element unsequenced `cs` frames, omits `conf` ack validation (`status === 'OK'`), and never actually inspects or logs raw wire tokens despite claiming to do so (line 11).

## Navigation Guide

- **Portfolio reviewers and hiring managers:** Start with [01_EXECUTIVE_SUMMARY.md](01_EXECUTIVE_SUMMARY.md) and [06_ARCHITECTURE_ASSESSMENT.md](06_ARCHITECTURE_ASSESSMENT.md) for architectural judgement, strengths, and live validation posture.
- **Maintainers and triage leads:** Read [02_RISKS_AND_ISSUES.md](02_RISKS_AND_ISSUES.md), [05_RECOMMENDATIONS.md](05_RECOMMENDATIONS.md) (including recorded owner questions), and [ANNEX/METRICS_AND_VALIDATION.md](ANNEX/METRICS_AND_VALIDATION.md) for the exact backlog-vs-main contradiction matrix and audit breakdown.
- **Engineers planning the next sprint:** Review [03_PROJECT_REVIEWS/PROJECT_001_bfx-ws-screenplay.md](03_PROJECT_REVIEWS/PROJECT_001_bfx-ws-screenplay.md), [04_CROSS_PROJECT_ANALYSIS.md](04_CROSS_PROJECT_ANALYSIS.md), and [07_MIGRATION_PLANS.md](07_MIGRATION_PLANS.md) for concrete refactoring and upgrade steps.

---

[Next: Executive Summary ->](01_EXECUTIVE_SUMMARY.md)
