# Project Contract — bfx-ws-screenplay

## Gates

```sh
npm run audit:ci
npm run typecheck
npm run lint
npm run lint:kanban
npm run test:unit:coverage
npm run test:smoke
```

## Working norms

- **SDD is the working method** (`SPECIFICATION.md` Section 10): one SPEC unit at a time, in
  order; verify live Bitfinex docs before each unit; the feature file is reviewed by Gary
  **before** framework code; deviations from the spec require an ADR change note in `docs/adr/`
  before the deviating code is written; ambiguities are raised as questions, never resolved by
  assumption.
- **Unified Node 24 baseline (`ADR-009`):** `package.json#engines` is `>=24` (matching `.nvmrc`
  = `24` and GitHub Actions `node-version: 24`). Every static, audit, Kanban drift, deterministic
  unit + >=80% branch-coverage, and live Cypress gate runs uniformly on Node 24+.
- **Offline Kanban drift gate:** `portfolio-kanban-generator@1.2.0` is pinned in `devDependencies`
  (zero transitive deps); `npm run lint:kanban` and `npm run kanban:sync` invoke local
  `generate-kanban` with zero `npx` network fetch.
- **Weekly scheduled dependency audit:** `.github/workflows/dependency-audit.yml` runs every
  Monday at 06:00 UTC (plus `workflow_dispatch` and PRs touching manifests/policy), capturing
  schema-validated lock-only JSON evidence and enforcing `npm audit --omit=dev` (0 prod) plus
  `npm run audit:ci` (`--audit-level=high`). See `docs/dependency-audit-policy.md`.
- **`npm run test:smoke` hits the live public API** (`wss://api-pub.bitfinex.com/ws/2`). A
  scenario aborted by `EnvironmentBlockedError` (`environment-blocked:` message prefix) means
  platform maintenance or a quiet market, **not** a product failure — do not "fix" the
  framework for it. Both suites run through `scripts/run-suite.ts`, which passes a run whose
  *only* failures carry that marker and keeps anything else red (ADR-010).
- **Live-API etiquette:** `@smoke` on push/PR only; the full `@extended` suite runs nightly in CI;
  one connection per scenario, torn down unconditionally in the `After` hook.
- **Exact version pins** for the `cypress` / `@badeball/cypress-cucumber-preprocessor` /
  `@bahmutov/cypress-esbuild-preprocessor` trio (`16.6.0` / `28.0.1` / `2.2.8`); upgrades are
  deliberate — check the preprocessor's Cypress peer range and Node floor first.
- **No `any`** outside the Node driver's raw-frame ingress point (`node-driver/driver.ts`,
  `bufferFrame`).
- **The predicate DSL is a contract**: any new `kind` or operator requires a note in
  `docs/predicate-dsl.md` before the code that uses it.
- Assertions are protocol/schema/invariant only — never market-value equality (ADR-004).
