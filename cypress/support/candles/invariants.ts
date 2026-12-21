/**
 * Screenplay OHLC invariant expectations for candles (SPEC-005).
 *
 * Lives in `cypress/support/candles/` (mirroring `cypress/support/books/invariants.ts`)
 * so `cypress/schemas/` remains strictly schema-pure with zero imports from
 * `cypress/support/screenplay/core`.
 */
import { Expectation, satisfies } from '../screenplay/core';
import { ohlcInvariantsHold, type CandleFields } from '../../schemas';

/**
 * Named Expectation over an array of candles (a snapshot or a set of
 * updates) — `subject` only changes the failure-message noun.
 */
export const candlesRespectOhlcInvariants = (
  subject: string = 'candle',
): Expectation<readonly CandleFields[]> =>
  satisfies(`respect low <= open,close <= high and volume >= 0 in every ${subject}`, (candles) =>
    candles.every(ohlcInvariantsHold),
  );
