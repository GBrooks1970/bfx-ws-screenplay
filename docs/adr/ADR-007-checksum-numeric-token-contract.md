# ADR-007: Checksum numeric-token contract

**Status:** Accepted in July 2026; revised for LIVE-01 on 6 December 2026.

## Context and evidence

[Bitfinex's checksum documentation](https://docs.bitfinex.com/docs/ws-websocket-checksum)
specifies the signed CRC-32 of colon-separated price and amount tokens for the
25 best bids and asks, interleaved in price order. Its example uses ordinary
decimals; it does not specify a universal plain-decimal format.

The [28 July nightly](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/29982495691)
threw on a valid `1e-8` amount before it could compare a CRC. We replaced that
guard with plain-decimal expansion for all values. The later
[6 December nightly](https://github.com/GBrooks1970/bfx-ws-screenplay/actions/runs/47638187253)
shows why that rule was too broad: at checksum index 1078, replacing only the
bid amount at price `45167` from `0.00000001` to `1e-8` changes the signed CRC
from `783579003` to the exact server value, `-1807767595`. The preceding four
matches are unchanged. The same rule also fixes the two mismatches at indices
27 and 77 in the [23 November capture](../investigations/2026-11-23_live-01-recurrence-replay.md).

The [Bitfinex Node client's order-book model](https://github.com/bitfinexcom/bfx-api-node-models/blob/master/lib/order_book.js)
puts amounts into the colon-joined input without the price-specific formatting.
The [Bitfinex Python example](https://github.com/bitfinexcom/bitfinex-api-py/blob/master/examples/websocket/public/order_book.py)
also demonstrates compact scientific notation below `1e-6` in magnitude.
The replay captures contain parsed JSON, not the original lexical tokens.
Matching the CRCs establishes the checksum behaviour for the captured cases,
not the exact raw syntax of their historical WebSocket frames. A separate bounded
live probe on 6 December observed a raw `tBTCUSD` P0 bid amount of `1e-8` at
price `45889`. All 29 sampled `tBTCUSD`/`tETHUSD` checksums matched in that probe,
but none of those checksum snapshots included a sub-`1e-6` amount. The archived
replays, not that live probe, verify the change against affected checksums.

## Decision

- **Prices:** Keep the existing deterministic plain-decimal formatting. The
  captured regression only exercises amounts; it does not establish a new rule
  for tiny prices.
- **Amounts:** For non-zero finite values with absolute magnitude below
  `1e-6`, use the JavaScript number's compact exponent token, e.g. `1e-8`,
  `-1e-8` or `1.5e-7`. At `1e-6` and above retain ordinary plain decimals,
  including the existing treatment of very large values.
- **Zero and validation:** Both signs of zero serialise to `0`. Non-finite
  prices or amounts remain errors, not checksum tokens.
- **Scope:** Keep ordering, folding and CRC unchanged. This is a canonical
  representation of parsed numbers, not an attempt to recover arbitrary
  original tokens or precision discarded by JSON parsing. Wider instrument,
  price and large-number cases remain outside the new evidence.

## Verification

The offline `npm run test:unit` suite replays both captured runs and compares
every recalculated checksum with the saved server value. The focused tests and
language-neutral fixtures pin signs, boundary behaviour and unchanged price
formatting. An offline match does not make a claim about future nightly runs.
