/**
 * Schemas (type guards) for the public ticker channel, trading pairs only.
 * Verified against https://docs.bitfinex.com/reference/ws-public-ticker,
 * 4 July 2026.
 *
 * Ack:      see subscribedAck.ts (shared shape across trading-pair channels).
 * Payload:  [BID, BID_SIZE, ASK, ASK_SIZE, DAILY_CHANGE, DAILY_CHANGE_RELATIVE,
 *            LAST_PRICE, VOLUME, HIGH, LOW] — ten finite numbers, identical shape
 *           for snapshot and update. Funding (f-prefixed) tickers use a longer
 *           array and are rejected by the length check by design.
 */

export type TickerFields = readonly [
  number, // BID
  number, // BID_SIZE
  number, // ASK
  number, // ASK_SIZE
  number, // DAILY_CHANGE
  number, // DAILY_CHANGE_RELATIVE
  number, // LAST_PRICE
  number, // VOLUME
  number, // HIGH
  number, // LOW
];

export const TICKER_BID_INDEX = 0;
export const TICKER_ASK_INDEX = 2;

/**
 * Finiteness is part of the schema (SPEC-002 review pack, Section 2).
 *
 * LIVE-vs-DOCS DELTA:
 * - Observed 5 July 2026: the documentation lists ten fields, while the live
 *   feed appended an eleventh element (`null` at index 10).
 * - Observed 21 December 2026: the live `tBTCUSD` feed sends an eleventh
 *   element carrying a finite integer (e.g. `1358182043000`) at index 10.
 *
 * The guard therefore accepts either the 10 documented finite numbers OR 11
 * elements whose 11th element is `null` or a finite integer, while strictly
 * rejecting 16-element funding tickers and invalid trailing elements.
 */
export function isTickerFields(payload: unknown): payload is TickerFields {
  return (
    Array.isArray(payload) &&
    (payload.length === 10 ||
      (payload.length === 11 &&
        (payload[10] === null ||
          (typeof payload[10] === 'number' && Number.isInteger(payload[10]))))) &&
    payload.slice(0, 10).every((value) => typeof value === 'number' && Number.isFinite(value))
  );
}
