/**
 * Cypress-side evidence gatherer for a timed-out trades observation window
 * (CODEX-03 / ADR-008). The pure decision lives in `tradeStreamDiagnostics.ts`;
 * this file reads the driver's buffer, validates the snapshot array and every
 * buffered `te`/`tu` payload against `isTradeFields` so ADR-008's `malformed`
 * product-failure branch is reachable in production, and maps the returned
 * outcome onto `AssertionError` vs `EnvironmentBlockedError`.
 *
 * Reached only from `messagesWhere`'s `onTimeout` hook, which fires *after* the
 * blocking-code rescan — so by construction the platform is operative here.
 * `blocked` is modelled in the pure classifier for completeness but cannot
 * originate on this path.
 */
import type { CommunicateOverWebSocket } from '../abilities/CommunicateOverWebSocket';
import { AssertionError, EnvironmentBlockedError } from '../core';
import type { BufferedFrame } from '../../../../node-driver/protocol';
import { isTradeFields } from '../../../schemas';
import { classifyTradeStream, type TradeStreamEvidence } from './tradeStreamDiagnostics';

export type TradeTimeoutContext = { chanId: number; symbol: string; timeoutMs: number };

/**
 * Builds an `onTimeout` handler for the trades `te` wait: on a bare timeout it
 * peeks the buffer for snapshot / `te` / `tu` evidence, schema-validates both
 * the snapshot and any buffered `te`/`tu` frames, classifies the outcome, and
 * throws an `EnvironmentBlockedError` (quiet market — distinguishable, not a
 * product defect) or an `AssertionError` (a genuine channel/protocol failure).
 * The channel ID is already recalled by the caller, so the subscription is
 * confirmed by construction.
 */
export function onTradeObservationTimeout(
  context: TradeTimeoutContext,
): (ability: CommunicateOverWebSocket) => Cypress.Chainable<BufferedFrame[]> {
  const { chanId, symbol, timeoutMs } = context;
  return (ability) =>
    ability.peek({ kind: 'channel', chanId, frameType: 'data' }).then((dataFrames) =>
      ability.peek({ kind: 'channel', chanId, label: 'te' }).then((teFrames) =>
        ability
          .peek({ kind: 'channel', chanId, label: 'tu' })
          .then((tuFrames): BufferedFrame[] => {
            const snapshot = dataFrames[0];
            const snapshotPayload = Array.isArray(snapshot?.frame)
              ? (snapshot.frame as unknown[])[1]
              : undefined;

            let snapshotReceived = false;
            let snapshotSize = 0;
            let malformedFrameSeen = false;

            if (snapshot !== undefined) {
              if (Array.isArray(snapshotPayload)) {
                if (snapshotPayload.every(isTradeFields)) {
                  snapshotReceived = true;
                  snapshotSize = snapshotPayload.length;
                } else {
                  malformedFrameSeen = true;
                }
              } else if (snapshotPayload !== 'te' && snapshotPayload !== 'tu') {
                malformedFrameSeen = true;
              }
            }

            for (const buffered of [...teFrames, ...tuFrames]) {
              const payload = Array.isArray(buffered.frame)
                ? (buffered.frame as unknown[])[2]
                : undefined;
              if (!isTradeFields(payload)) {
                malformedFrameSeen = true;
              }
            }

            const evidence: TradeStreamEvidence = {
              symbol,
              timeoutMs,
              subscriptionConfirmed: true,
              snapshotReceived,
              snapshotSize,
              executedTradeCount: teFrames.length,
              tradeUpdateCount: tuFrames.length,
              malformedFrameSeen,
              blockingStatusSeen: false,
              totalDataFrames: dataFrames.length,
            };
            const outcome = classifyTradeStream(evidence);
            if (outcome.severity === 'product') {
              throw new AssertionError(outcome.message);
            }
            // Both 'environment' (starved/blocked) and the benign post-window
            // 'pass' race are reported as environment-blocked — neither is a
            // product defect, and the marker keeps them out of failure counts.
            throw new EnvironmentBlockedError(outcome.message);
          }),
      ),
    );
}
