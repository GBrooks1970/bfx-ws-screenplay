/**
 * Cypress-side evidence gatherer for a timed-out channel window (ADR-010), the
 * ticker/candles/book counterpart of `../trades/classifyTradeStarvation.ts`.
 * The pure decision lives in `channelWindowDiagnostics.ts`; this file reads
 * the driver's buffer, validates that a schema-valid snapshot actually arrived
 * (never accepting a malformed frame or lone `cs` frame as a snapshot), and
 * maps the returned outcome onto `AssertionError` vs `EnvironmentBlockedError`.
 *
 * Reached only from `messagesWhere`'s `onTimeout` hook, which fires *after* the
 * blocking-code rescan — so by construction the platform is operative here.
 * `blocked` is modelled in the pure classifier for completeness but cannot
 * originate on this path.
 */
import type { CommunicateOverWebSocket } from '../abilities/CommunicateOverWebSocket';
import { AssertionError, EnvironmentBlockedError } from '../core';
import type { BufferedFrame, PredicateSpec } from '../../../../node-driver/protocol';
import { isBookLevel, isCandleFields, isTickerFields } from '../../../schemas';
import { classifyChannelWindow, type ChannelWindowEvidence } from './channelWindowDiagnostics';

/** Validates a buffered ticker snapshot frame `[chanId, TickerFields]`. */
export function isTickerSnapshotFrame(frame: unknown): boolean {
  return Array.isArray(frame) && frame.length >= 2 && isTickerFields(frame[1]);
}

/** Validates a buffered candles snapshot frame `[chanId, CandleFields[]]` (non-empty). */
export function isCandlesSnapshotFrame(timeframeMs: number): (frame: unknown) => boolean {
  return (frame: unknown): boolean =>
    Array.isArray(frame) &&
    frame.length >= 2 &&
    Array.isArray(frame[1]) &&
    frame[1].length > 0 &&
    frame[1].every((candle) => isCandleFields(candle, timeframeMs));
}

/**
 * Validates a buffered order-book snapshot frame `[chanId, BookLevel[]]`
 * (non-empty). Rejects lone checksum frames (`[chanId, 'cs', crc]`), single
 * update frames (`[chanId, BookLevel]`), and malformed snapshot payloads.
 */
export function isBookSnapshotFrame(frame: unknown): boolean {
  return (
    Array.isArray(frame) &&
    frame.length >= 2 &&
    Array.isArray(frame[1]) &&
    frame[1].length > 0 &&
    frame[1].every(isBookLevel)
  );
}

export type ChannelTimeoutContext = {
  chanId: number;
  /** The channel name for diagnostics, e.g. `ticker`. */
  channel: string;
  symbol: string;
  /** What the wait was for, e.g. `1 ticker update(s) after the snapshot`. */
  awaited: string;
  timeoutMs: number;
  /** Frames the wait needed; compared against what the buffer actually holds. */
  requiredCount: number;
  /** See `ChannelWindowEvidence.quietFloor` — 0 unless zero frames is a defect. */
  quietFloor: number;
  /** Schema guard proving a valid snapshot frame actually arrived on the channel. */
  isValidSnapshot: (frame: unknown) => boolean;
  /**
   * Selects the frames the wait was counting. Omit when the wait counted plain
   * channel data frames (the ticker/candles/book update cases), in which case
   * the snapshot itself is excluded from `observedCount` — it is not an update.
   */
  countedFrames?: PredicateSpec;
};

/**
 * Builds an `onTimeout` handler for a bounded channel wait: on a bare timeout it
 * peeks the buffer for snapshot and matching-frame evidence, classifies it, and
 * throws an `EnvironmentBlockedError` (quiet market — distinguishable, not a
 * product defect) or an `AssertionError` (a genuine channel/protocol failure).
 * The channel ID is already recalled by the caller, so the subscription is
 * confirmed by construction.
 */
export function onChannelObservationTimeout(
  context: ChannelTimeoutContext,
): (ability: CommunicateOverWebSocket) => Cypress.Chainable<BufferedFrame[]> {
  const {
    chanId,
    channel,
    symbol,
    awaited,
    timeoutMs,
    requiredCount,
    quietFloor,
    isValidSnapshot,
    countedFrames,
  } = context;
  return (ability) =>
    ability.peek({ kind: 'channel', chanId, frameType: 'data' }).then((dataFrames) =>
      ability
        .peek(countedFrames ?? { kind: 'channel', chanId, frameType: 'data' })
        .then((matched): BufferedFrame[] => {
          const snapshotReceived = dataFrames.some((buffered) => isValidSnapshot(buffered.frame));
          // With no explicit selector the wait counted post-snapshot data frames,
          // so the snapshot (the channel's first data frame) is not an update.
          const observedCount = countedFrames ? matched.length : Math.max(0, matched.length - 1);
          const evidence: ChannelWindowEvidence = {
            channel,
            symbol,
            awaited,
            timeoutMs,
            subscriptionConfirmed: true,
            snapshotReceived,
            observedCount,
            requiredCount,
            quietFloor,
            blockingStatusSeen: false,
            totalDataFrames: dataFrames.length,
          };
          const outcome = classifyChannelWindow(evidence);
          if (outcome.severity === 'product') {
            throw new AssertionError(outcome.message);
          }
          // Both 'quiet' and the benign post-window 'delivered' race are reported
          // as environment-blocked — neither is a product defect, and the marker
          // keeps them out of failure counts (see scripts/environmentBlockedGate.ts).
          throw new EnvironmentBlockedError(outcome.message);
        }),
    );
}
