# Implementation plans

## Current documentation work

The project owner approved **LIFECYCLE-PILOTS v1** on 8 December 2026. The scope
covers the README workflow, local planning template and this index entry. The
maintainer holds the full decision. Request confirmation of the exact version
and scope before relying on it. Delivery is in progress. Each merge needs owner approval.

## Project plans

| Item | Plan | Status |
|---|---|---|
| LIFECYCLE-PILOTS | [Standalone documentation workflow v1](#current-documentation-work) | Approved 2026-12-08. Delivery in progress. |
| DEP-02 | [Restore the HIGH dependency audit gate](2026-11-03_dep-02-high-audit-remediation.md) | Merged PR #45; exact-main CI #41821470848 passed |
| LIVE-01 | [Prove intermittent checksum divergence](2026-11-03_live-01-checksum-investigation.md) | Diagnostics merged PR #46; exact-main CI #41821894699 passed; cause unresolved |
| DEP-03 / status | [Compatible residual fixes and publication reconciliation](2026-11-07_dep-03-compatible-fixes-and-status.md) | Merged PR #48 (`20c0605`); residual findings open |
| LIVE-01 / alignment | [Advance LIVE-01 investigation and reconcile post-merge status](2026-11-07_live-01-investigation-and-backlog-alignment.md) | Approved & delivered 2026-11-07; diagnostic harness & Handover v10 delivered |
| LIVE-01 / replay capture | [Repair the replay capture and record the 23 November recurrence](2026-11-23_live-01-replay-capture-repair.md) | Approved 2026-11-23; delivered 2026-11-24 in PR #50 (`d9d89d8`); exact-main CI #45294517487 passed; cause unresolved |
| DEP-04 | [Clear the ws and cross-spawn HIGH/CRITICAL audit findings](2026-12-05_dep-04-ws-cross-spawn-audit-repair.md) | Approved 2026-12-05; committed on branch `claude/dep-04-audit-high-20261205`; awaiting push, PR and merge |
| LIVE-01 / envelope v2 | [Replay envelope version 2 with placeholders for non-data frames](2026-11-24_live-01-replay-envelope-v2.md) | Approved 2026-11-24; delivered 2026-11-24 in PR #52 (`641fc6d`); exact-main CI #45395581637 passed; cause unresolved |
