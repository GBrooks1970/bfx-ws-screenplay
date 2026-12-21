# ADR-011 - SPEC-004 single-pair scope (tBTCUSD P0/F0/25)

**Status:** Accepted (21 December 2026, authorised by owner under `BFX-MAINT-01 v1` Q3(a);
satisfies `SPECIFICATION.md` Section 10 rule 3).

## Context

`SPECIFICATION.md` Section 8 (`SPEC-004`) originally sketched subscribing to the
order book with parameterised precision, frequency, and length via a Gherkin
`Scenario Outline`, and Section 11 confirmation 1 noted `tETHUSD` as a second
parameterised pair (`SYMBOLS.secondary` in `cypress/support/config/index.ts`).

When `SPEC-004` was implemented and reviewed (5 July 2026), the feature file
(`cypress/e2e/features/SPEC-004-book-channel.feature`) was deliberately scoped
to the single checksum-proven configuration (`tBTCUSD`, `prec: P0`, `freq: F0`,
`len: 25`), leaving `SYMBOLS.secondary` unused. Antigravity Gemini 4 code review
v1 (Risk #2 / SDD parity check) flagged the undocumented divergence between
`SPECIFICATION.md` and the implemented feature plus dead config entry
`SYMBOLS.secondary`.

## Decision

1. **Retain the single-pair `SPEC-004` scope (`tBTCUSD`, `P0`/`F0`/`25`)** as
   the normative live-API verification scope for order-book checksum and depth
   invariants.
2. **Do not expand `SPEC-004` into a live multi-pair / multi-parameter Scenario
   Outline** at this time.
3. **Remove the dead `SYMBOLS.secondary` (`tETHUSD`) constant** from
   `cypress/support/config/index.ts` so configuration contains only actively
   exercised symbols.

## Rationale

- **Live-API etiquette (`SPECIFICATION.md` Section 2.4 & Section 9):** Public
  Bitfinex WebSocket connections are rate-limited and channel-limited. Running
  an extra Scenario Outline matrix multiplies live WebSocket sessions and
  checksum wait windows on every nightly `@extended` run without adding new
  protocol or algorithmic coverage beyond `tBTCUSD` `P0/F0/25`.
- **Algorithmic coverage is already separated cleanly:** Pure folding,
  CRC-32 computation, ADR-007 numeric-token serialisation, and ADR-006
  book-depth invariants are exhaustively covered deterministically in
  `test/unit/` across edge cases without touching the live endpoint.
- **No dead configuration:** Removing `SYMBOLS.secondary` eliminates misleading
  unreferenced config while preserving the single-config-module principle
  (`ADR-005`).

## Consequences

- `SPECIFICATION.md` Sections 8 and 11 cross-reference this ADR so there is no
  unexplained deviation between the specification and `SPEC-004-book-channel.feature`.
- If multi-precision or multi-pair live coverage is explicitly requested later,
  it will follow SDD Section 10 (feature review before code, plus three
  consecutive green live runs) and supersede this ADR.
