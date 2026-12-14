---
version: 1
created: 2026-12-05T19:00Z
updated: 2026-12-14T20:15Z
project: bfx-ws-screenplay
type: implementation-plan
item: DEP-04
status: implemented
approved: "2026-12-05"
approved-by: project owner
merge-authority: owner
delivered: "2026-12-05"
delivered-by: project owner
pull-request: https://github.com/GBrooks1970/bfx-ws-screenplay/pull/54
merge-commit: 55bbd04765ad730b9d041366dcaea5f1576cb24e
language: en-GB
---

# Implementation plan: clear the ws and cross-spawn HIGH/CRITICAL audit findings

**Goal.** Restore the `npm run audit:ci` HIGH gate, red on every scheduled `extended` run since 1 December 2026, by moving `ws` and `cross-spawn` to patched releases without touching the pinned Cypress trio, the Node floor or any assertion.

## Evidence gathered before planning

- `main` is clean at `3e5bcca`. The nightly `ci` run passed on that SHA on 27–30 November and failed on 1, 3, 4 and 5 December ([run 47510737165](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47510737165)); the code did not change, the advisory data did.
- The failing step is `npm run audit:ci` in the `extended` job. Of 14 findings, only two meet the HIGH threshold; the 12 MODERATE entries are DEP-03's existing residual chains.
- **ws** (direct devDependency, exact pin `8.21.0`): [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), HIGH, published 2026-12-01, patched in 8.23.0. The exact pin is why npm reports the fix as outside the stated range.
- **cross-spawn** (transitive, single deduplicated copy at `7.0.6`): [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) CRITICAL (2026-12-01, patched 7.1.0), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) HIGH (2026-12-04, patched 7.1.0) and [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) HIGH (2026-12-04, patched 7.1.1). Parents: `eslint` (`^7.0.6`), `cypress → execa@4.1.0` (`^7.0.0`), `find-cypress-specs → shelljs → execa@5.1.1` (`^7.0.3`) and `mocha → glob → foreground-child` (`^7.0.6`). Every parent range admits 7.1.x.
- Local baseline with Node 24.22.3 / npm 11.19.1 after `npm ci`: `npm audit` reports 1 critical, 1 high, 12 moderate (14 total), matching CI.

## Steps

1. Change the exact `ws` pin from `8.21.0` to `8.23.1` (latest 8.x; same major, so `@types/ws` 8.18.1 remains applicable). Keep the exact-pin style.
2. Refresh only the `cross-spawn` lock resolution with `npm update cross-spawn`, which stays inside the existing parent ranges. Inspect the lockfile diff and reject any unrelated package movement.
3. Record DEP-04 in the backlog as a resolved risk, update the risk summary and the audit policy's current-state snapshot, and regenerate the Kanban board.
4. Gates: `npm run audit:ci`, `npm run typecheck`, `npm run lint`, `npm run lint:kanban`, `npm run test:unit:coverage` and `npm run test:smoke` (live API).

## Verification

`npm audit` must report zero HIGH/CRITICAL, with the MODERATE residue unchanged apart from any entries the cross-spawn refresh incidentally removes. `npm ls ws cross-spawn` must show exactly one patched copy of each. The deterministic unit suite exercises the `ws`-based Node driver; the live smoke run exercises the real Bitfinex socket through `ws`. An `environment-blocked` smoke outcome is platform maintenance, not a product failure (ADR-010).

## Delivery and decisions

Branch `claude/dep-04-audit-high-20261205`, committed locally. Pushing, opening a PR and merging remain the owner's decisions. No Cypress-trio, Node-floor, override, threshold or exception change is authorised; DEP-03 (MODERATE residue), Risk #1 and LIVE-01 stay open and unchanged.

## Outcome

Implemented on 5 December 2026 with Node 24.22.3 / npm 11.19.1. `package.json` changes one pin (`ws` 8.21.0 → 8.23.1); `package-lock.json` changes only the root manifest mirror and the `ws` and `cross-spawn` (7.0.6 → 7.1.2) package objects. `npm ls` shows one copy of each, with all four `cross-spawn` parents deduplicated onto 7.1.2.

Audit moved from 1 critical, 1 high and 12 moderate (14) to 0 critical, 0 high and 12 moderate (12); the remaining entries are DEP-03's unchanged glob/minimatch chains. Gates: `audit:ci` exit 0; typecheck exit 0; lint exit 0; unit coverage 151/151 passing, 94.74% branches (threshold 80%); live `test:smoke` 8/8 passing in 21 s; `kanban:sync` added DEP-04 (24 cards: 2 Backlog, 2 In Progress, 20 Done) and `lint:kanban` reports in sync.

Not run locally: the nightly `@extended` suite (it runs on schedule in CI) and Node 20.

**Delivery (2026-12-05).** The project owner approved the branch repair for the failing `audit:ci` gate and retained the publication and merge decisions. [PR #54](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/54) passed its CI smoke job, including `audit:ci` ([run 47558780917](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47558780917), 1 m 46 s), and the owner squash-merged it at 19:25 UTC as `55bbd04`. Exact-main [CI #47559523751](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47559523751) and [Pages #47559523649](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47559523649) succeeded. The first scheduled `extended` run on `55bbd04` had not yet run when this was recorded.

**Record reconciled on 14 December 2026.** [Backlog v27](../backlog.md#resolved-risks)
records DEP-04 as resolved and retains the P-15 candidate added in v26.
The candidate remains outside this repair.
