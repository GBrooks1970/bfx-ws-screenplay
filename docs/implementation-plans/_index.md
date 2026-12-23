# Implementation plans

<a id="current-documentation-work"></a>

## Standalone documentation workflow

The project owner approved **LIFECYCLE-PILOTS v1** on 8 December 2026. The scope
covers the README workflow, local planning template and this index entry. The
maintainer holds the full decision. Request confirmation of the exact version
and scope before relying on it. Each merge needs owner approval.

The owner merged [PR 57](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/57)
on 8 December 2026 at 16:33:05 UTC. The [main run](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/48107335621)
at [`96fac45`](https://github.com/GBrooks1970/bfx-ws-screenplay/commit/96fac45b61bccafa98719500eb5f446905d80d20)
passed 153 unit tests and all eight live smoke tests. No smoke cases were blocked
or skipped. The extended suite remains nightly. A clean checkout verified the route
from the [README](../../README.md#development-workflow) to the local plan and checks.

## Project plans

| Item | Plan | Status |
|---|---|---|
| LIFECYCLE-PILOTS | [Standalone documentation workflow v1](#standalone-documentation-workflow) | Approved and implemented 2026-12-08 in PR 57 (`96fac45`). |
| DEP-02 | [Restore the HIGH dependency audit gate](2026-11-03_dep-02-high-audit-remediation.md) | Merged PR #45; exact-main CI #41821470848 passed |
| LIVE-01 | [Prove intermittent checksum divergence](2026-11-03_live-01-checksum-investigation.md) | Diagnostics merged PR #46; exact-main CI #41821894699 passed; cause unresolved |
| DEP-03 / status | [Compatible residual fixes and publication reconciliation](2026-11-07_dep-03-compatible-fixes-and-status.md) | Merged PR #48 (`20c0605`); residual findings open |
| LIVE-01 / alignment | [Advance LIVE-01 investigation and reconcile post-merge status](2026-11-07_live-01-investigation-and-backlog-alignment.md) | Approved & delivered 2026-11-07; diagnostic harness & Handover v10 delivered |
| LIVE-01 / replay capture | [Repair the replay capture and record the 23 November recurrence](2026-11-23_live-01-replay-capture-repair.md) | Approved 2026-11-23; delivered 2026-11-24 in PR #50 (`d9d89d8`); exact-main CI #45294517487 passed; cause unresolved |
| DEP-04 | [Clear the ws and cross-spawn HIGH/CRITICAL audit findings](2026-12-05_dep-04-ws-cross-spawn-audit-repair.md) | Approved 2026-12-05; merged PR #54 (`55bbd04`); exact-main CI #47559523751 passed |
| LIVE-01 / envelope v2 | [Replay envelope version 2 with placeholders for non-data frames](2026-11-24_live-01-replay-envelope-v2.md) | Approved 2026-11-24; delivered 2026-11-24 in PR #52 (`641fc6d`); exact-main CI #45395581637 passed; cause unresolved |
| BFX-MAINT-01 | [Review remediation, Node 20 retirement, Cypress 16 migration, and CI hardening v1](2026-12-21_bfx-maint-01-review-remediation-cypress16-and-gates.md) | Implemented 2026-12-23 in [PR #62](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/62) (`0f7d0c8`; approved 2026-12-21 by Gary Brooks `Q1`-`Q5` = `(a)`); `main` `ci` [`51292165824`](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/51292165824) & `Pages` [`51292165742`](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/51292165742) PASS, live HTTP 200 |
