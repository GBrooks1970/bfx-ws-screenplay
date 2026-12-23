<!--
  AUDIENCE: Engineers, AI agents, and project leads maintaining work-in-progress tracking.
  PURPOSE:  Single source of truth for outstanding work, risks, and the SPEC roadmap
            for this project.
  LOCATION: docs/backlog.md
  TEMPLATE: portfolio templates/backlog.template.md (adapted for a fresh SDD project)
-->

# bfx-ws-screenplay — Backlog

**Version:** 29. Records post-merge verification of `BFX-MAINT-01` ([PR #62](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/62) merged `2026-12-23` as `0f7d0c8`; exact-head `main` `ci` run [`51292165824`](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/51292165824) and `Pages` run [`51292165742`](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/51292165742) PASS; live Kanban HTTP `200`; pre-merge dispatched `extended` run `50917583345` 23/23 PASS). `DEP-03` remains the sole open item (`IN PROGRESS`, 4 dev-only moderate `mocha@12` entries).
Version 28 recorded `BFX-MAINT-01` remediation (2026-12-21): moves `LIVE-01` to Resolved Risks per owner decision Q2(a) (retaining a monitoring note), resolves Risk #1 (Node 20 retirement + Cypress 16.6.0 / preprocessor 28.0.1 upgrade), updates `DEP-03` (down from 15 to 4 dev-only moderate entries under `mocha@12`; weekly audit workflow added), closes Potential Next Step 2 (`scripts/run-suite.ts` negative controls), and closes all verified remaining findings from Antigravity Gemini 4 v1 code review.
Version 27 recorded the verified DEP-04 repair from 5 December 2026.

**Last Updated:** 2026-12-23
**Based on:** `SPECIFICATION.md` (normative design spec), the SPEC-001..006 review packs (approved
4–5 July 2026), code review v1 (`.review/CODE_REVIEW_CLAUDE_Fable_5_v1_20260706T1039Z/`,
2026-07-06 — no HIGH findings), remediated by BFX-01..07 on
[PR #9](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/9), merged 2026-07-17 (`3247130`),
code review v2 (`.review/CODE_REVIEW_CLAUDE_Fable_5_v2_20260718T0608Z/`, 2026-07-18 — no HIGH
findings), remediated by TRIAGE-01..06 on PRs
[#11](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/11)–[#16](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/16),
merged 2026-07-20, code review v3 (`.review/CODE_REVIEW_CODEX_v1_20260724T0002Z/`, Codex
GPT-5, 2026-07-24 — one HIGH, since resolved), remediated by CODEX-01..10 on PRs
[#19](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/19)–[#28](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/28),
merged 2026-07-28/29; code review v4 (`.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z/`,
Antigravity Gemini 4, 2026-12-13), remediated by `BFX-MAINT-01` (2026-12-21); subsequent
dependency-maintenance PRs #34, #38, #39, #41, #45, #48 and #54; Kanban publication PR #40;
PR #56 (`bca0d11`, LIVE-01 ADR-007 sub-`1e-6` fix); and scheduled nightly `@extended` CI evidence
through 21 December 2026.

This backlog tracks the SPEC-unit roadmap and any risks against it; ordering follows the
specification's mandatory implementation order (SPEC-001 → 006, 007 stretch).

**Priority Scoring System:**
- **Score = Security Impact (0–10) + Breakage Probability (0–10) + Maintenance Burden (0–10)**
- **HIGH (20–30):** Critical — immediate action required
- **MEDIUM (10–19):** Important — schedule within current sprint cycle
- **LOW (0–9):** Desirable — schedule when capacity allows

---

## Outstanding Risks

### HIGH Priority (Score: 20–30)

None. DEP-04 was merged and verified on main; see Resolved Risks.

### MEDIUM Priority (Score: 10–19)

None. `LIVE-01` moved to Resolved Risks on 2026-12-21 per owner decision Q2(a) (retaining a monitoring note for any future live sub-`1e-6` snapshot). Risks #2–#4 (code review v1) resolved 2026-07-17; review v2 Risk #1 resolved 2026-07-20 — see Resolved Risks below.

---

### LOW Priority (Score: 0–9)

One LOW maintenance item remains open (`DEP-03`). Risk #1 (pinned-trio drift) resolved 2026-12-21 under `BFX-MAINT-01` — see Resolved Risks below.

#### Risk DEP-03: Residual moderate dependency findings — Score: 8

**Priority Score:** Security Impact (3) + Breakage Probability (2) + Maintenance Burden (3) = **8 points**
**Status:** IN PROGRESS — reduced from 15 to 4 dev-only moderate entries under `mocha@12`; weekly scheduled audit active.
**Effort:** Upstream wait (Mocha 12 migrating to `glob@15` / `minimatch@11`).
**Update (2026-12-21, `BFX-MAINT-01`):** Upgrading to `eslint@10.17.0`, `typescript-eslint@8.76.0`, `cypress@16.6.0`, `@badeball/cypress-cucumber-preprocessor@28.0.1`, pruning six obsolete overrides, and adding a single same-minor patch override `"semver": "^7.8.6"` cleared 11 of 15 moderate advisories (`eslint`, `typescript-eslint`, `semver`, `@cucumber/cucumber`, `find-cypress-specs`, `qs@6.17.2`, `cross-spawn@7.1.2`, `brace-expansion@5.0.12`). Fresh full lockfile audit (380 packages) reports **4 MODERATE, 0 LOW, 0 HIGH, 0 CRITICAL** (`npm audit --omit=dev` = **0**, `npm run audit:ci` passes). The 4 remaining dev-only entries are `glob@13.0.7` (`GHSA-qxr8-q827-836c`), `minimatch@10.2.6` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`), `mocha@12.0.3`, and `@badeball/cypress-cucumber-preprocessor@28.0.1`. Unverified cross-major `glob`/`minimatch` overrides inside `mocha@12` are deliberately not forced; weekly `.github/workflows/dependency-audit.yml` monitors upstream fixes automatically.
**Update (2026-11-23):** Scheduled run 44282791003 (18 November, `fa7b39e`) failed at `audit:ci` because npm audit then reported 10 HIGH advisories (picomatch ReDoS, GHSA-fc5q-39xc-vjpf). On 23 November the same lockfile reported 13 moderate and 0 HIGH, and the gate passed. Recorded as a transient advisory-severity red; no dependency change.

**Update (2026-11-07):** Within existing manifest ranges, the lockfile now resolves `qs` 6.16.0 → 6.17.1 and `serialize-javascript` 7.0.7 → 7.1.4. Fresh full audit reports **19 MODERATE, zero LOW/HIGH/CRITICAL** affected package entries; the HIGH gate passes. Remaining direct advisory roots are glob and minimatch, with dependent chains. npm's proposed preprocessor fix is a major downgrade to 15.1.4, so it is not applied automatically. Direct pins, overrides and Node >=20 remain unchanged. Typecheck, lint, 130/130 unit tests and coverage pass; Node 20 also passes 130/130 and typecheck. This is partial remediation, not residual-risk acceptance. See the [plan](implementation-plans/2026-11-07_dep-03-compatible-fixes-and-status.md).

**Update (2026-11-04):** After DEP-02, full audit retains 21 MODERATE and one LOW affected package entries (including dependent chains), zero HIGH/CRITICAL. Direct advisory roots include glob, minimatch, serialize-javascript and qs; the policy captures the full affected-package list. These are current findings, not reopening the historical September DEP-01 resolution. Avoid forced framework downgrades or unapproved major upgrades. Coordinate any Cypress/Node migration with Risk #1.
**Acceptance:** monitor upstream `mocha` / `@badeball/cypress-cucumber-preprocessor` releases via the weekly dependency-audit workflow and clear the remaining 4 dev-only moderate entries once upstream updates its `glob`/`minimatch` majors; do not silently accept residual risk.

---

### Resolved Risks

#### Risk BFX-MAINT-01: Antigravity Gemini 4 v1 code review remediation, Node 20 retirement, Cypress 16 migration, and CI hardening — Score: 21

**Status:** COMPLETE — Resolved 2026-12-21
**Problem:** Antigravity Gemini 4 v1 code review (`.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1508Z/`, 2026-12-13) identified 8 findings (Risks #1-#8, net of concurrent PRs #55 and #58): stale-report false-green gate defect in `scripts/run-suite.ts` (HIGH), remaining governance drift (HIGH), unvalidated timeout snapshots / unreachable `malformed` branch in trade classifier, missing ADR-010 handlers on `ObserveBookUpdates` and `HeartbeatsObservedOn`, `diagnose-orderbook-checksum.ts` sequence/conf/maintenance/ring-buffer defects, unpinned `npx --yes` Kanban CLI and obsolete overrides, minor transport/schema-layering/coverage hygiene, and missing `extended` concurrency/Kanban parity + Pages job timeout + SHA pinning + weekly dependency audit (`XPS-01` D6).
**Resolution:** Remediated under owner-approved plan `BFX-MAINT-01 v1` (`Q1`-`Q5` = `(a)`): retired EOL Node 20 via `ADR-009` (`engines.node: ">=24"`), recorded `ADR-011` single-pair scope and pruned dead `SYMBOLS.secondary`, upgraded to Cypress 16.6.0 / preprocessor 28.0.1 / ESLint 10.17.0 / local `portfolio-kanban-generator@1.2.1`, hardened `scripts/run-suite.ts` (`expose` migration, pre-run stale report deletion, `isFailedRun` short-circuit, P-15 negative controls), schema-validated channel/trade/heartbeat timeout classifiers, fixed `scripts/diagnose-orderbook-checksum.ts`, added driver teardown error absorption, layered `candlesRespectOhlcInvariants` into `cypress/support/candles/`, tightened `isTickerFields`, added weekly `.github/workflows/dependency-audit.yml` with fail-closed JSON schema validation and SHA-pinned Actions across all workflows, and reconciled all governance docs and the Kanban board.
**See:** [plan](implementation-plans/2026-12-21_bfx-maint-01-review-remediation-cypress16-and-gates.md); [implementation log](implementation-logs/2026-12-21_bfx-maint-01-review-remediation-cypress16-and-gates.md).

#### Risk #1: Pinned-trio drift (Cypress / cucumber-preprocessor / esbuild-preprocessor) — Score: 5

**Status:** COMPLETE — Resolved 2026-12-21
**Problem:** Exact-pinned compatibility trio sat at Cypress 15.17.0 / `@badeball/cypress-cucumber-preprocessor@25.0.0` / `@bahmutov/cypress-esbuild-preprocessor@2.2.8` while Cypress 16 + preprocessor 28 required retiring EOL Node 20 (`ADR-009`).
**Resolution:** Owner authorised Node 20 retirement (`XPS-01` D5, `BFX-MAINT-01 v1` Q1(a)). `ADR-009` revised to unified `engines.node: ">=24"`; trio upgraded cleanly to `cypress@16.6.0`, `@badeball/cypress-cucumber-preprocessor@28.0.1`, `@bahmutov/cypress-esbuild-preprocessor@2.2.8`, and `esbuild@0.28.2`, with `scripts/run-suite.ts` migrated from removed Cypress `env` to `expose` (zero `allowCypressEnv` warnings) and `README.md` Version pins updated.
**See:** `docs/adr/ADR-009-node-support-baseline.md`; [plan](implementation-plans/2026-12-21_bfx-maint-01-review-remediation-cypress16-and-gates.md).

#### Risk LIVE-01: Intermittent order-book checksum divergence in the nightly extended suite — Score: 10

**Status:** COMPLETE — Resolved 2026-12-21 (monitoring note retained per owner decision Q2(a))
**Problem:** Scheduled default-branch CI runs [#34667985630](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/34667985630) (12 Sep), [#34733362800](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/34733362800) (15 Sep), and [#45159119472](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/45159119472) (23 Nov) failed SPEC-004 when early platform checksum frames diverged from the locally maintained order book before recovering.
**Resolution:** Root cause established and fixed in PR #56 (`bca0d11`, 2026-12-06): Bitfinex serialises non-zero order-book amounts below `1e-6` in compact scientific notation (`ADR-007` revision); both archived recurrence captures now match 10/10 platform CRCs deterministically, and 14 of 15 scheduled `@extended` runs from 7-21 December 2026 passed (the sole non-green run `#49654382069` timed out at 30m20s with zero checksum mismatches). Moved to Resolved Risks per owner decision Q2(a) under `BFX-MAINT-01 v1`. **Monitoring note:** retain the five-consecutive-match contract and version-2 mismatch replay envelope so any future live sub-`1e-6` snapshot anomaly surfaces immediately with full diagnostic evidence.
**See:** `docs/adr/ADR-007-checksum-numeric-token-contract.md`; [recurrence and replay](investigations/2026-11-23_live-01-recurrence-replay.md); [evidence and replay](investigations/2026-11-04_live-01-checksum-evidence.md); commit `bca0d11` (PR #56).

#### Risk DEP-04: New ws and cross-spawn advisories fail the HIGH audit gate ✅ Resolved 2026-12-05

**Problem:** Advisories published on 1 and 4 December 2026 turned `npm run audit:ci` red on the unchanged lockfile at `3e5bcca`, which had passed on 27–30 November; every scheduled `extended` run failed from 1 December ([run 47510737165](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47510737165) on 5 December). `ws` 8.21.0 (direct, exact pin) carried [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) HIGH; `cross-spawn` 7.0.6 (transitive) carried [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) CRITICAL plus [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) and [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) HIGH.
**Resolution:** [PR #54](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/54) merged as `55bbd04765ad730b9d041366dcaea5f1576cb24e`: exact pin `ws` 8.23.1 and `cross-spawn` 7.1.2 resolved within every existing parent range. No override, Cypress-trio pin, Node floor, threshold or exception change. PR CI [#47558780917](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47558780917) (smoke job, including `audit:ci`) and exact-main [CI #47559523751](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47559523751) and [Pages #47559523649](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47559523649) succeeded. Audit is now 12 MODERATE, zero LOW/HIGH/CRITICAL; the residue stays in DEP-03. The first scheduled `extended` run on the fix was still pending when this was recorded.
**See:** [plan](implementation-plans/2026-12-05_dep-04-ws-cross-spawn-audit-repair.md); [audit policy](dependency-audit-policy.md).

#### Risk DEP-02: Restore the HIGH dependency audit gate ✅ Resolved 2026-11-04

**Resolution:** [PR #45](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/45) merged as `ee856a1472d2e588d3a557aa4444bc4a0f9c7071`. Exact-main [CI #41821470848](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/41821470848) and [Pages #41821470842](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/41821470842) succeeded. The compatible brace-expansion, source-map-js, systeminformation and undici repairs cleared HIGH/CRITICAL findings while retaining direct pins and the Node floor. Publication was verified on 7 November; the prior IN PROGRESS label was stale. Residual findings remain in DEP-03.
**See:** [plan](implementation-plans/2026-11-03_dep-02-high-audit-remediation.md); [audit policy](dependency-audit-policy.md).

#### Risk DEP-01: `qs` moderate advisories below the HIGH audit threshold ✅ Resolved 2026-09-15

**Resolution:** The existing supported path `cypress@15.17.0 → @cypress/request@4.0.1 →
qs@^6.15.2` now resolves `qs@6.16.0` through `package-lock.json`; no override, direct dependency or
toolchain change was required. This clears GHSA-x5fp-wj9c-mxmx and GHSA-4mjr-xmp4-gh2g. A fresh
`npm ci` plus `npm ls qs` proved the path; `npm audit` and `npm run audit:ci` both reported zero
vulnerabilities. Typecheck, lint, deterministic unit coverage (124/124) and live smoke (8/8) passed.
**See:** `package-lock.json`; `docs/dependency-audit-policy.md`.

#### `js-yaml` High-severity advisories (GHSA-5p4m-2wfm-xmqj / GHSA-2883-xcg3-v3hh) ✅ Resolved 2026-09-10

**Resolution:** PR #34 (`22c56d7`) introduced root npm override `"js-yaml": "^4.3.1"` for
CVE-2026-59870 / GHSA-5p4m-2wfm-xmqj. When GHSA-2883-xcg3-v3hh later made 4.3.1 vulnerable,
PR #41 (`0080091`) raised the override to `^4.3.2`, the first release outside the affected range.
The pinned Cypress/preprocessor/esbuild trio did not change. Post-merge `main` CI run #34532572264
passed `audit:ci`, typecheck, lint, unit coverage and live smoke.
**See:** commits `22c56d7` and `0080091`; PRs #34 and #41; `docs/dependency-audit-policy.md`.

#### Risk DEP-NA-01: `nanoid` transitive HIGH advisory (GHSA-2v37-7h3g-55p8) ✅ Resolved 2026-08-08

**Resolution:** Root override `"nanoid": "^3.3.18"` and the corresponding lockfile update cleared
the HIGH advisory without changing the pinned toolchain trio. Merged via PR #38 (`941e732`).
**See:** commit `941e732`, PR #38.

#### Risk DEP-BL-01: `browserslist` HIGH advisories (GHSA-c83g-rgw3-j3cx / GHSA-73wf-gq98-2v4g) ✅ Resolved 2026-09-03

**Resolution:** Root override `"browserslist": "^4.28.8"` cleared the unbounded-memory-growth and
prototype-write advisories in the preprocessor dependency path. Merged via PR #39 (`56c27a4`);
post-merge `main` CI run #33747218851 passed.
**See:** commit `56c27a4`, PR #39; `docs/dependency-audit-policy.md`.

**Resolution:** All ten findings from `.review/CODE_REVIEW_CODEX_v1_20260724T0002Z/` remediated on
PRs #19–#28 (details per item in `WORKLIST_bfx-ws-screenplay.md`): **CODEX-01/02** — checksum
numeric-token contract (ADR-007) + deterministic exponent→plain-decimal serialiser; **CODEX-03** —
trade-starvation classified as environment-blocked (ADR-008), malformed/pairing/socket faults stay
loud; **CODEX-04** — two transitive HIGH advisories cleared (`brace-expansion` 5.0.8, `postcss`
8.5.24) + executable `audit:ci` gate (`docs/dependency-audit-policy.md`); **CODEX-05/06/07** —
conventional `node:test` unit suite (97 tests / 29 suites) with an ≥80 % branch-coverage floor over
the pure surface, language-neutral JSON fixtures, and an injected socket/clock seam for
deterministic driver-lifecycle tests; **CODEX-08** — exact `isBookChecksumFrame`/`isHeartbeatFrame`
guards (live SPEC-004/006 confirmed); **CODEX-09** — Node floor (20) vs CI baseline (24)
reconciled (ADR-009). `npm audit` = 0; the one HIGH (audit) and all MEDIUM/LOW findings are closed.
**See:** review v3 pack; PRs [#19](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/19)–[#28](https://github.com/GBrooks1970/bfx-ws-screenplay/pull/28).

#### Risk #2 (review #1): Checksum string can diverge from the wire for exponent-notation magnitudes ✅ Resolved 2026-07-17

**Resolution:** `wireNumber()` guard added in `orderBook.ts`; `checksumString` routed through it;
throws a named `ChecksumSerializationError` on exponent-range magnitudes instead of silently
diverging from the wire. Pure unit check (`scripts/check-checksum-serialization.ts`, 5/5) covers
the exponent-range case (`1e-7`, `1e21`). Gates (typecheck/lint/test:smoke) green.
**See:** commit `db3ed18`, BFX-01, PR #9, merged 2026-07-17 (`3247130`).

#### Risk #3 (review #2): Book-depth invariant relaxed (25 → 30) without an ADR change note ✅ Resolved 2026-07-17

**Resolution:** `docs/adr/ADR-006-book-depth-transient-overshoot-margin.md` added, documenting the
transient-overshoot rationale and the `<= 30` margin; cross-referenced from `SPECIFICATION.md`
SPEC-004.
**See:** commit `07e356f`, BFX-02, PR #9, merged 2026-07-17 (`3247130`).

#### Risk #4 (review #3): `ws:send` reports success unconditionally; no socket-state guard ✅ Resolved 2026-07-17

**Resolution:** `driver.ts` `send()` now checks `readyState`; returns a new `SendResult` on a closed
socket; the ability rescans for blocking codes and throws `EnvironmentBlockedError`/
`ConfigurationError` as appropriate.
**See:** commit `fbdd451`, BFX-03, PR #9, merged 2026-07-17 (`3247130`).

#### Risk #5 (review #4): Non-trivial invariant logic accumulating in the step-definition layer ✅ Resolved 2026-07-17

**Resolution:** Book-side invariants moved into `cypress/support/books/invariants.ts`; OHLC
invariants (`candlesRespectOhlcInvariants`) moved beside the candle schema; steps return to pure
delegation (ADR-003). Verified live via a targeted `@extended` run (SPEC-004/005, 7/7).
**See:** commit `f668a16`, BFX-04, PR #9, merged 2026-07-17 (`3247130`).

#### Risk #6 (review #5): CI workflow lacks `timeout-minutes`, `concurrency`, and `permissions` ✅ Resolved 2026-07-17

**Resolution:** `ci.yml` gained workflow-level `permissions: contents: read`, `timeout-minutes`
(15 smoke / 30 extended), and a `concurrency` group with `cancel-in-progress: true` on the
push-triggered `smoke` job. CI run green.
**See:** commit `ce52585`, BFX-05, PR #9, merged 2026-07-17 (`3247130`).

#### Risk #7 (review #6): `conf` acknowledgement validated inline, bypassing the schema catalogue ✅ Resolved 2026-07-17

**Resolution:** `cypress/schemas/confEvent.ts` added (`isConfEvent` guard, verified against live
Bitfinex docs); `EnableChecksumFrames` now validates the ack via the guard. Verified live via a
targeted `@extended` SPEC-004 run (4/4).
**See:** commit `4777b54`, BFX-06, PR #9, merged 2026-07-17 (`3247130`).

#### Risk #8 (review #7): Assertion failure messages stringify `Map`-based books to `{}` ✅ Resolved 2026-07-17

**Resolution:** Book Questions (`TheChannelSnapshot.ofTheBook`, `TheMaintainedBook.now`) now answer
the serialisable `sortedSides()` projection (plain arrays) instead of the raw `Map`-based
`MaintainedBook`, so a failed invariant's diagnostic prints the actual price levels. Demonstrated by
`scripts/check-book-diagnostics.ts` (2/2 checks: reproduces the historical `{}` defect, then proves
the fix).
**See:** commit `6099f91`, BFX-07, PR #9, merged 2026-07-17 (`3247130`).

#### Review v2 Risk #1: `unsubscribed`-ack shape unvalidated at both call sites ✅ Resolved 2026-07-20

**Resolution:** `cypress/schemas/unsubscribedAck.ts` added (`isUnsubscribedAck` guard, verified
against docs.bitfinex.com/docs/ws-general); wired into `TheUnsubscriptionConfirmation.status()`
(replacing an ad hoc cast) and `Unsubscribe.performAs()` (now fails fast with the raw frame if the
ack doesn't validate). Local `UnsubscribedAck` type and its dead re-export removed. Targeted
`@extended` SPEC-006 run 4/4 (live API).
**See:** commit `486339e`, TRIAGE-01, PR #11, merged 2026-07-20.

#### Review v2 Risk #2: `docs/backlog.md` described PR #9 as open, not yet merged ✅ Resolved 2026-07-20

**Resolution:** All 8 "open, not yet merged" occurrences plus 2 related "(PR #9, open)" mentions
replaced with the merged-commit reference (`3247130`, 2026-07-17).
**See:** commit `cfa4cf0`, TRIAGE-02, PR #12, merged 2026-07-20.

#### Review v2 Risk #3: ADR-006 cited a stale file location for `sidesPureAndOrdered` ✅ Resolved 2026-07-20

**Resolution:** Citation corrected from `cypress/support/step_definitions/spec-004.steps.ts` to
`cypress/support/books/invariants.ts` (the location BFX-04 moved it to).
**See:** commit `c7439f9`, TRIAGE-03, PR #13, merged 2026-07-20.

#### Review v2 Risk #4: `check-book-diagnostics.ts` had no npm script and neither pure-proof script ran in CI ✅ Resolved 2026-07-20

**Resolution:** Added `check:book-diagnostics` and a composite `check:pure` (runs both proof
scripts); wired into CI's `smoke` job between `lint` and `test:smoke`.
**See:** commit `540bdb2`, TRIAGE-04, PR #14, merged 2026-07-20.

#### Review v2 Risk #5: ADR-003 never drew the inline-predicate boundary ✅ Resolved 2026-07-20

**Resolution:** Added a sentence to ADR-003 stating single-expression predicates over
already-answered values may be inline in step files; anything with branching, iteration state, or
reuse moves to the schema/invariant modules.
**See:** commit `fc38de5`, TRIAGE-05, PR #15, merged 2026-07-20.

#### Review v2 Risk #6: `extended` CI job skipped static gates; fork-PR live-API implication undocumented ✅ Resolved 2026-07-20

**Resolution:** `extended` job now runs `typecheck`/`lint` before `test:extended`, matching
`smoke`'s ordering. README's Live-API etiquette section documents that a fork PR's `smoke` run
does exercise the live public Bitfinex API using this repo's Actions minutes pre-review, with no
credential exposure. Decision (user, 2026-07-19): document, don't restrict the `pull_request`
trigger.
**See:** commit `639f53e`, TRIAGE-06, PR #16, merged 2026-07-20.

#### CODEX-04: transitive HIGH audit findings + no executable audit policy ✅ Resolved 2026-07-28

**Resolution:** Two HIGH transitive dev-only DoS advisories remediated with the smallest
narrowly-reviewed override change — `brace-expansion` → `5.0.8` (the only version outside npm's
`<=5.0.7` vulnerable range; dual-package `require` export keeps mocha's CJS `minimatch@9` working)
and `postcss` → `8.5.24`, both leaf packages; the pinned trio is untouched. Added an **executable
audit gate**: `npm run audit:ci` (`npm audit --audit-level=high`) runs after `npm ci` in **both**
the `smoke` and `extended` CI jobs, failing the build on any unexcepted HIGH+. Policy, threshold,
and the owner/expiry exception protocol are documented in `docs/dependency-audit-policy.md`; the
README pin table and audit claim were reconciled and Risk #1's stale peer-range wording refreshed
(latest Cypress 15.19.0 vs the `<=15.17.0` cap). `npm audit` = **0 vulnerabilities**; gates
(typecheck/lint/check:pure/test:smoke) green. The trio did not change, so no live `@extended`
re-validation was required.
**See:** Codex review v1 Risk #2 / Recommendation P1; branch `worklist/codex-04-audit-dependency-policy`.

#### npm audit: mocha transitive vulnerabilities (1 high, 1 moderate, 1 low) ✅ Resolved 2026-07-04

**Resolution:** `overrides` in `package.json` force patched `diff` (^8.0.3) and
`serialize-javascript` (^7.0.5) inside mocha's tree; `npm audit` = 0 vulnerabilities; three
consecutive green runs prove no breakage.
**See:** initial commit (SPEC-001 skeleton).

---

## Operational Delivery Updates

**Update (2026-09-10):** PR #40 (`e2406b0`) published
`bfx-ws-screenplay_implementation-kanban_v1.html`, generated from this backlog with the pinned
`portfolio-kanban-generator@1.2.0`. `npm run lint:kanban` now drift-gates the committed board in CI;
`npm run kanban:sync` regenerates it deliberately. The gate was proved in both directions before
merge. GitHub Pages run #34532908859 succeeded, and the board is live at
<https://gbrooks1970.github.io/bfx-ws-screenplay/>.

**Update (2026-09-12):** This v14 reconciliation adds two open findings and records three subsequent
dependency remediations; the generated board was refreshed in the same change and passed
`npm run lint:kanban` before review.

**Update (2026-09-15):** The retained LIVE-01 artefacts lacked raw-frame diagnostics, so the open
risk now records the bounded evidence added for the next recurrence. The exact five-consecutive-match
contract and product-failure classification are unchanged.

**Update (2026-09-15):** DEP-01 was resolved without an override: the existing
`@cypress/request@4.0.1` range admits patched `qs@6.16.0`, so only the lockfile changed. The audit
is clean and the exact-pinned Cypress toolchain remained untouched in this maintenance phase.

**Update (2026-09-15):** The Cypress 16/preprocessor 28 peer pair is compatible, but Cypress 16 no
longer supports the project's promised Node 20 floor. Risk #1 therefore remains open pending an
explicit runtime-support decision; no incompatible peer install or undeclared floor change was made.

**Update (2026-12-21, `BFX-MAINT-01`):** Remediated all verified remaining findings from Antigravity Gemini 4 v1 code review (Risks #1-#8 net of PRs #55/#58), retired EOL Node 20 (`ADR-009` -> `engines.node: ">=24"`), recorded `ADR-011` single-pair scope and pruned dead `SYMBOLS.secondary`, upgraded to Cypress 16.6.0 / preprocessor 28.0.1 / ESLint 10.17.0 / local `portfolio-kanban-generator@1.2.1` (zero `npx --yes`), hardened `scripts/run-suite.ts` (`expose`, pre-run stale-report cleanup, `isFailedRun` short-circuit), hardened timeout classifiers and `diagnose-orderbook-checksum.ts`, added weekly `.github/workflows/dependency-audit.yml` with SHA-pinned Actions across all workflows, moved `LIVE-01` (with monitoring note) and Risk #1 to Resolved Risks, reduced `DEP-03` to 4 dev-only moderate entries, and regenerated the Kanban board offline.

---

## Risk Summary

| Priority | Count | Total Effort | Status Distribution |
|---|---|---|---|
| HIGH (20–30) | 0 | — | DEP-04 merged and verified |
| MEDIUM (10–19) | 0 | — | LIVE-01 resolved 2026-12-21 (monitoring note retained per Q2(a)) |
| LOW (0–9) | 1 | upstream wait | IN PROGRESS (`DEP-03` — 4 dev-only moderate entries under `mocha@12`; weekly audit active) |
| **Total Outstanding** | **1** | upstream dependency monitoring | |
| Resolved | 34 | | 7 via PR #9 + 6 via PRs #11–#16 + 10 via PRs #19–#28 + 1 prior + 7 post-review dependency remediations + `LIVE-01` + Risk #1 + `BFX-MAINT-01` |

---

## SPEC Roadmap (the project's migration plan)

**Status:** ✅ COMPLETE — SPEC-001 → 006 all done and merged 2026-07-04/06, and hardened through
three code-review cycles (v1, v2, v3 = Codex GPT-5 / CODEX-01..10, all merged by 2026-07-29).
SPEC-007 stretch **remains deferred** — disposition recorded 2026-07-29 (`SPECIFICATION.md`
Section 11): not separately approved, not scheduled.

Every unit follows the SDD gate (`SPECIFICATION.md` Section 10): verify live Bitfinex docs →
feature file → **Gary's review** → implement → three consecutive green runs locally and in CI.

1. **SPEC-001 — Connection lifecycle & framework skeleton** ✅ COMPLETE 2026-07-04
   - 5/5 scenarios; three consecutive green runs local + CI; review pack approved on all four
     questions; catalogue additions (AttemptConnection, TheConnectionOutcome,
     TheSessionRegistration, `ws:sessions`) recorded in the spec.
2. **SPEC-002 — Ticker channel** ✅ COMPLETE 2026-07-05
   - 3 scenarios (`@smoke`); three consecutive green runs local + CI. Field discoveries recorded
     in-code: live payloads carry an undocumented 11th element (guard validates the 10 documented
     fields, tolerates extras); new named `updateWaitMs = 30 s` for at-least-one-update waits
     (ticker pushes are event-driven, 5–8 s apart on tBTCUSD).
3. **SPEC-003 — Trades channel** ✅ COMPLETE 2026-07-05
   - 4 scenarios (`@extended`); live probe matched docs exactly (4-element trades; `tu` follows
     `te` by ~50 ms). Predicate DSL contract extended (`label` + `where` on channel frames, per
     `docs/predicate-dsl.md`); `ObserveAnExecutedTrade` task added to the spec catalogue; CI
     `workflow_dispatch` gained a `suite` input so `@extended` units get their DoD CI runs.
4. **SPEC-004 — Order book & checksum verification (flagship)** ✅ COMPLETE 2026-07-05
   - 4 scenarios (`@extended`), including 5 consecutive CRC-32 checksum matches against the
     locally maintained book. Algorithm proven by live probe before drafting (8/8 checksums,
     623 updates applied). Buffer-index determinism: each `cs` frame is verified against the
     book folded from exactly the frames that preceded it. Pure fold/CRC-32 functions in
     `cypress/support/books/`; zero driver changes. Catalogue additions: `EnableChecksumFrames`,
     `ObserveBookUpdates`.
5. **SPEC-005 — Candles channel** ✅ COMPLETE 2026-07-05
   - 3 scenarios (`@extended`). Field-order trap documented ([MTS, OPEN, CLOSE, HIGH, LOW,
     VOLUME] — close before high/low); candles ack is key-only (no symbol/pair) so it has its
     own ack schema; newest-first snapshot ordering asserted deliberately (observed 240/240,
     undocumented — review Q1); new named `candleUpdateWaitMs = 45 s` (updates tick ~15 s —
     review Q2).
6. **SPEC-006 — Negative paths & unsubscription** ✅ COMPLETE 2026-07-05
   - 4 scenarios (`@extended`). Live-vs-docs delta recorded: both unknown-symbol and
     unknown-channel rejections return generic code 10300 + distinguishing msg (docs imply
     10001/10302) — asserted code + msg substring per review Q1. Quiet pair selected =
     `tZECBTC` (REST survey + 15.0 s heartbeats observed). Post-unsubscribe silence proven
     deterministically via ping/pong sync barrier + buffer-index scan (no fixed waits).
     `heartbeatWaitMs` 30→45 s (review Q3).
7. **SPEC-007 — Sequencing** — STRETCH, **deferred** (disposition recorded 2026-07-29; not approved, not scheduled)

**Success Criteria:**
- [x] SPEC-002 → 006 complete, each with three consecutive green runs local + CI
- [x] Quiet-pair symbol selected against the documented criterion (`tZECBTC`, SPEC-006), recorded
      in `cypress/support/config/index.ts`
- [x] SPEC-007 decision recorded (2026-07-29): remains a deferred stretch item, not separately approved

---

## Potential Next Steps

### LOW Priority

1. **Node engines floor** — ✅ RESOLVED 2026-07-29 (CODEX-09) & **REVISED 2026-12-21** (`BFX-MAINT-01` / `docs/adr/ADR-009-node-support-baseline.md`): EOL Node 20 retired; unified minimum and CI baseline is now Node 24 (`engines.node: ">=24"`), so every static, audit, Kanban drift, unit, and `--test-coverage-*` branch-coverage gate runs uniformly everywhere.
2. **Test the suite wrapper's exit path with a missing or empty report** — ✅ RESOLVED 2026-12-21 (`BFX-MAINT-01` / `scripts/run-suite.ts` + `test/unit/run-suite.test.ts`): extracted injectable `runSuite()`, added pre-run stale report deletion and `isFailedRun()` short-circuit, and proved failing negative controls for missing, empty (`""`), truncated (`"{bad"`), and non-array (`"{}"`) reports plus `CypressFailedRunResult`. Included in `test:unit:coverage`.

---

## Sprint Planning Summary

| Sprint | Priority | Items | Total Effort | Start | End |
|---|---|---|---|---|---|
| Done | HIGH | SPEC-002..006 (full in-scope roadmap) | ~13 hrs actual | 2026-07-04 | 2026-07-06 |
| Done | MEDIUM+LOW | Review v1 findings: Risks #2–#8 (BFX-01..07, PR #9, merged) | ~5.5 hrs | 2026-07-17 | 2026-07-17 |
| Done | MEDIUM+LOW | Review v2 findings: Risks #1–#6 (TRIAGE-01..06, PRs #11–#16, merged) | ~2 hrs | 2026-07-20 | 2026-07-20 |
| Done | HIGH+MEDIUM+LOW | Review v3 (Codex GPT-5): CODEX-01..10 (PRs #19–#28, merged) | ~10 hrs | 2026-07-28 | 2026-07-29 |
| Done | HIGH+MEDIUM+LOW | Review v4 (`BFX-MAINT-01`): Cypress 16, Node 24, gate hardening, weekly audit, LIVE-01/Risk #1 closure | ~3 hrs | 2026-12-21 | 2026-12-21 |
| Later | LOW | `DEP-03` (4 dev-only `mocha@12` moderates, monitored weekly); `SPEC-007` stretch remains deferred | monitoring | TBD | TBD |

---

## Maintenance Notes

- Include links/paths to affected files when adding new items
- Update version number at top when items change status
- Cross-reference code review findings in `.review/` — code review v1
  (`CODE_REVIEW_CLAUDE_Fable_5_v1_20260706T1039Z/`) triaged into Risks #2–#8; code review v2
  (`CODE_REVIEW_CLAUDE_Fable_5_v2_20260718T0608Z/`) triaged into review v2 Risks #1–#6
- Mark completion dates when items move to ✅ Resolved
- Regenerate `bfx-ws-screenplay_implementation-kanban_v1.html` with `npm run kanban:sync` whenever
  risk state changes, then prove parity with `npm run lint:kanban`
- The design spec (`SPECIFICATION.md`) is normative — backlog items never override it; deviations
  need an ADR change note in `docs/adr/` first
