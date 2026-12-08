# bfx-ws-screenplay

[![ci](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/workflows/ci.yml/badge.svg)](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/workflows/ci.yml)

WebSocket test automation against the **Bitfinex public WebSocket API v2**
(`wss://api-pub.bitfinex.com/ws/2`) — Cypress, TypeScript, Cucumber BDD and an
in-house Screenplay pattern, built under Specification Driven Development.

Public channels only: no trading, no authentication, no API keys.

## Development Workflow

Start with the [specification](SPECIFICATION.md), [project contract](docs/project-contract.md)
and [architecture decisions](docs/adr/). Work on one specification unit at a time.
Check current protocol documentation, prepare the feature and obtain its owner review
before writing framework code. Record deviations in an ADR first. Raise ambiguities.

Use these questions when starting, resuming or delegating an item.

  - **What is current?** Reconcile the [backlog](docs/backlog.md), [plan index](docs/implementation-plans/_index.md),
    branch, open PRs and latest test evidence. Resolve disagreements before editing.
  - **Is a plan needed?** Save a proportionate design for substantive changes, including
    policy, dependencies and documentation. Record why an exemption applies for read-only
    investigation, planning, spelling fixes that preserve meaning, factual status updates
    and routine logs or handovers. Existing permissions and checks still apply.
  - **Who approved this version?** Use the [plan template](docs/templates/implementation-plan.template.md).
    Save and index the design, present it in full and stop. After explicit owner approval,
    record the decision and commit the plan and index before implementation.
  - **Can work continue?** Verify the project, item, version, approved scope and decision
    commit each time. A selected backlog item or batch instruction is insufficient.
    If evidence is missing, ask the maintainer for the exact decision. Stop on conflicts,
    superseded plans or material changes. Present revisions for fresh approval.
    An unattended worker must report the blocker and skip dependent work.

Follow [How to run](#how-to-run). Run `npm run typecheck` and `npm run lint`.
Inspect the CI `npm run test:smoke` result for the exact revision. Smoke uses the live
public feed on PRs and main pushes. Report `environment-blocked` scenarios separately.
Leave extended live runs to the nightly schedule. Apply the specification's acceptance
requirements for new units.

Request a separate owner decision for each merge. Check the resulting commit and CI.
Append the actual outcome, differences and evidence to the plan. Reconcile the index,
backlog and generated board where affected. Keep outstanding acceptance checks visible.
For handover, link the [implementation log](docs/implementation-logs/) and
[walkthrough evidence](docs/walkthroughs/) where available. Give the revision, checks,
blockers, next permitted action and outstanding owner decisions. Keep private evidence
with the maintainer.

## What this demonstrates

- **WebSocket API testing against a live financial exchange** — protocol
  conformance, schema validity and invariants over a non-deterministic feed
  (never market-value assertions; see ADR-004).
- **Tool adaptation** — Cypress's browser-hosted command queue cannot own a raw
  socket, so the WebSocket client lives in the Cypress Node process behind a
  `cy.task()` bridge with a serialisable predicate DSL (ADR-001,
  `docs/predicate-dsl.md`). Message streams become a queryable buffer: Questions
  poll a synchronously assertable log instead of listening to events.
- **The Screenplay pattern, implemented rather than imported** — a
  Cypress-adapted derivative of my
  [hand-baked-screenplay-pattern](https://github.com/GBrooks1970/hand-baked-screenplay-pattern)
  library (promise-native there; chainable-native here — see ADR-002).
- **BDD as the executable specification** — Gherkin feature files are the
  source of behavioural truth; step definitions delegate only (ADR-003), with
  assertions expressed as `Ensure.that(question, expectation)`.
- **Specification Driven Development** — the project is implemented unit by
  unit from a written design specification, with live-docs verification before
  each unit and review gates before code.

## Architecture

```
Layer 1  Gherkin feature files          (WHAT — business/behaviour language)
Layer 2  Step definitions               (glue only — no logic)
Layer 3  Screenplay: Tasks & Questions  (HOW, in domain terms)
Layer 4  Screenplay: Abilities          (capability wrappers over the bridge)
Layer 5  cy.task bridge                 (named task contracts)
Layer 6  Node WebSocket driver          (ws client, session registry, buffers)
Layer 7  System under test              (wss://api-pub.bitfinex.com/ws/2)
```

Downward dependencies only. Layers 1–3 speak domain vocabulary (subscribe,
ticker, order book); layers 5–6 speak transport vocabulary (frame, socket,
buffer); layer 4 translates.

## Architecture decision records

| ADR | Decision |
|---|---|
| [ADR-001](docs/adr/ADR-001-cypress-node-side-websocket-driver.md) | WebSocket client in the Cypress Node process, bridged exclusively via `cy.task()` |
| [ADR-002](docs/adr/ADR-002-screenplay-in-house.md) | Screenplay implemented in-house (derived from hand-baked-screenplay-pattern), not Serenity/JS |
| [ADR-003](docs/adr/ADR-003-cucumber-preprocessor.md) | `@badeball/cypress-cucumber-preprocessor`; step definitions delegate only |
| [ADR-004](docs/adr/ADR-004-assertion-strategy-live-data.md) | Protocol/schema/invariant assertions only — market-value equality prohibited |
| [ADR-005](docs/adr/ADR-005-time-and-flake-policy.md) | Bounded condition-waits with named timeout constants; no fixed sleeps; distinct environment-blocked outcome |
| [ADR-006](docs/adr/ADR-006-book-depth-transient-overshoot-margin.md) | Book-depth purity check allows a documented one-frame transient overshoot (25 subscribed / 30 allowed) |
| [ADR-010](docs/adr/ADR-010-quiet-window-classification-and-gating.md) | Quiet-window classification on every channel, and the build gate that passes a run whose only failures are environment-blocked |

## Specification progress

| Unit | Behaviour | Status |
|---|---|---|
| SPEC-001 | Connection lifecycle & framework skeleton | ✅ Done |
| SPEC-002 | Ticker channel | ✅ Done |
| SPEC-003 | Trades channel | ✅ Done |
| SPEC-004 | Order book channel & checksum verification (flagship) | ✅ Done |
| SPEC-005 | Candles channel | ✅ Done |
| SPEC-006 | Negative paths & unsubscription | ✅ Done |
| SPEC-007 | Sequencing | Stretch (out of initial scope) |

## How to run

Requires **Node 20+** (the supported minimum, `package.json#engines`); the
development and CI baseline is **Node 24** (`.nvmrc`, `setup-node`). The static
and unit gates run on the Node 20 floor; the branch-coverage gate needs
Node ≥ 22.8 and runs on the CI baseline. See
[ADR-009](docs/adr/ADR-009-node-support-baseline.md).

```sh
npm ci
npm run test:unit       # deterministic TypeScript unit suite (node:test, no network)
npm run test:smoke      # @smoke scenarios (SPEC-001, SPEC-002)
npm run test:extended   # full tagged suite — nightly in CI, or dispatched with suite=extended
npm run lint
npm run typecheck
npm run audit:ci        # dependency-audit gate (see docs/dependency-audit-policy.md)
```

### Deterministic unit tests

`npm run test:unit` runs the pure-logic suite in [`test/unit/`](test/unit) on
Node's built-in `node:test` runner via `tsx` — **no new dependencies, no
network, no browser**. It covers the checksum serialiser (SPEC-004 / ADR-007),
the book diagnostic projection, the trade-starvation classifier (ADR-008), the
generalised quiet-window classifier and the environment-blocked build gate
(ADR-010); these tests were migrated from the earlier `scripts/check-*.ts` proof
scripts, and `npm run check:pure` is retained as a thin alias. A small discovery
shim ([`test/unit/_all.test.ts`](test/unit/_all.test.ts)) loads every sibling
`*.test.ts`, so the suite needs no glob support and runs identically on the Node
20 floor and CI's Node 24.

`npm run test:unit:coverage` additionally enforces a **≥80 % branch-coverage
floor** over the critical pure surface — the predicate matcher, every message
schema guard, the book maintenance/checksum/invariant modules, the error
taxonomy, the trade-stream classifier, and the WebSocket driver lifecycle
(exercised through an injected socket/clock seam, no real socket) — and is the
gate CI runs before every Cypress suite. It uses Node's `--test-coverage-*` flags, which require the
**Node 24 CI baseline** (Node ≥ 22.8); on the Node 20 floor use `npm run
test:unit`, which reports and runs everywhere.

Representative protocol frames and the checksum contract are pinned as
**language-neutral JSON fixtures** in [`test/fixtures/`](test/fixtures) — traceable
to the Bitfinex docs and dated live probes, no secrets — so a future
implementation in any language can reproduce the same expected results.

The flagship assertion (SPEC-004): a locally maintained order-book replica must match the
platform's own CRC-32 checksum frames five times consecutively — folded with buffer-index
determinism, so each checksum is compared against exactly the updates that preceded it. A
mismatch stays a product failure and reports bounded replay evidence: the snapshot index/size,
the five preceding mutations, and the exact local checksum input at that buffer index.

Cucumber HTML/JSON reports are written to `reports/` (published as CI
artefacts). Scenarios blocked by platform maintenance — or by a quiet market
that delivered no frame inside a bounded window — abort as
**environment-blocked** (`EnvironmentBlockedError`), distinguishable in the
report from product failures.

Both suites run through [`scripts/run-suite.ts`](scripts/run-suite.ts), which
applies that distinction to the **build**: a run whose only failures are
environment-blocked passes, while a single product failure alongside them keeps
it red (ADR-010). Every excused scenario is printed with its diagnostic before
the build passes, so a permanently quiet channel stays visible rather than
silently green.

### Live-API etiquette

`@smoke` runs on push; the full `@extended` suite runs nightly only. One
connection per scenario, torn down unconditionally in an `After` hook.

The `smoke` job also runs on every `pull_request`, including PRs opened from a
fork — the trigger is left unrestricted (code review v2, Risk #6) rather than
scoped to trusted branches only, so a fork PR's `smoke` run does exercise the
live public Bitfinex API using this repository's Actions minutes before a
maintainer reviews the diff. No secrets or write credentials are exposed to
it (the endpoint is public, unauthenticated, and `permissions: contents:
read` at workflow level), so the exposure is Actions-quota usage, not
credential leakage.

## Version pins

Dependencies are pinned **exactly** (no caret): the
Cypress / cucumber-preprocessor / esbuild-preprocessor trio breaks when allowed
to drift independently, so upgrades are deliberate.

| Package | Version | Why this version |
|---|---|---|
| `cypress` | 15.17.0 | Newest Cypress supported by the preprocessor (its peer range caps at 15.17.0) |
| `@badeball/cypress-cucumber-preprocessor` | 25.0.0 | Latest at implementation start (4 July 2026) |
| `@bahmutov/cypress-esbuild-preprocessor` | 2.2.8 | Latest; the preprocessor's documented bundler companion |
| `typescript` | 5.9.3 | Strict mode throughout |
| `ws` | 8.21.0 | The Node-side WebSocket client (ADR-001) |

`overrides` in `package.json` force patched transitive dev-only dependencies —
`diff`/`serialize-javascript` inside mocha's tree, plus `brace-expansion` (5.0.12)
and `postcss` (8.5.24) to clear two HIGH DoS/path-traversal advisories. The trio
above is untouched. The lockfile resolves transitive `@cypress/request` dependency
`qs` to patched 6.17.1 through its supported range; the existing mocha override resolves `serialize-javascript` to 7.1.4. As of 7 November 2026, the HIGH gate passes with **zero HIGH/CRITICAL**; full audit retains **19 MODERATE and zero LOW** affected packages (DEP-03). DEP-02 also refreshes source-map-js, systeminformation and undici within supported ranges.

A dependency-audit gate — `npm run audit:ci` (`npm audit --audit-level=high`) —
runs in both CI jobs and fails the build on any unexcepted HIGH+ finding. The
threshold, and the owner/expiry protocol for any temporary exception, are in
[docs/dependency-audit-policy.md](docs/dependency-audit-policy.md).

## Licence

[MIT](LICENSE) — © 2026 Gary Brooks
