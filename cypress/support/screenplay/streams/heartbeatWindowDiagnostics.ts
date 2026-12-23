/**
 * Pure classification and Cypress-side evidence gatherer for timed-out
 * heartbeat observation windows (SPEC-006 / ADR-010).
 *
 * Bitfinex emits `[chanId, 'hb']` every ~15 s on *idle* channels. On a quiet
 * trades symbol (`tZECBTC`), a live trade (`te`/`tu`) legitimately resets the
 * platform's idle timer and delays heartbeats beyond the 45 s window — an
 * environment condition (`EnvironmentBlockedError`), not a product defect.
 * Conversely, a channel that delivered neither heartbeats nor live trades (or
 * no schema-valid snapshot, or malformed frames) is a loud product failure
 * (`AssertionError`).
 */
import type { CommunicateOverWebSocket } from '../abilities/CommunicateOverWebSocket';
import { AssertionError, EnvironmentBlockedError } from '../core';
import type { BufferedFrame } from '../../../../node-driver/protocol';
import { isHeartbeatFrame, isTradeFields } from '../../../schemas';

export type HeartbeatWindowEvidence = {
  symbol: string;
  timeoutMs: number;
  subscriptionConfirmed: boolean;
  snapshotReceived: boolean;
  observedHeartbeats: number;
  requiredHeartbeats: number;
  executedTradeCount: number;
  tradeUpdateCount: number;
  malformedFrameSeen: boolean;
  blockingStatusSeen: boolean;
  totalDataFrames: number;
};

export type HeartbeatWindowOutcome = {
  kind:
    | 'delivered'
    | 'active-channel'
    | 'silent'
    | 'malformed'
    | 'unconfirmed'
    | 'no-snapshot'
    | 'blocked';
  severity: 'pass' | 'environment' | 'product';
  message: string;
};

function evidenceTail(evidence: HeartbeatWindowEvidence): string {
  return (
    `symbol=${evidence.symbol} timeout=${evidence.timeoutMs}ms ` +
    `subscribed=${evidence.subscriptionConfirmed} snapshot=${evidence.snapshotReceived} ` +
    `hb=${evidence.observedHeartbeats}/${evidence.requiredHeartbeats} ` +
    `te=${evidence.executedTradeCount} tu=${evidence.tradeUpdateCount} ` +
    `dataFrames=${evidence.totalDataFrames}`
  );
}

/**
 * Precedence matches ADR-008 / ADR-010 so real regressions can never be masked:
 *
 *   blocked -> malformed -> unconfirmed -> no-snapshot -> delivered -> active-channel -> silent
 */
export function classifyHeartbeatWindow(evidence: HeartbeatWindowEvidence): HeartbeatWindowOutcome {
  const tail = evidenceTail(evidence);

  if (evidence.blockingStatusSeen) {
    return {
      kind: 'blocked',
      severity: 'environment',
      message: `the platform reported a blocking status while waiting for heartbeats (${tail})`,
    };
  }

  if (evidence.malformedFrameSeen) {
    return {
      kind: 'malformed',
      severity: 'product',
      message: `a malformed frame was received on the quiet trades channel while waiting for heartbeats (${tail})`,
    };
  }

  if (!evidence.subscriptionConfirmed) {
    return {
      kind: 'unconfirmed',
      severity: 'product',
      message: `the trades subscription was never acknowledged with a channel ID (${tail})`,
    };
  }

  if (!evidence.snapshotReceived) {
    return {
      kind: 'no-snapshot',
      severity: 'product',
      message: `the trades channel never delivered a schema-valid snapshot while waiting for heartbeats (${tail})`,
    };
  }

  if (evidence.observedHeartbeats >= evidence.requiredHeartbeats) {
    return {
      kind: 'delivered',
      severity: 'pass',
      message: `${evidence.observedHeartbeats} heartbeat(s) arrived on the trades channel (${tail})`,
    };
  }

  const liveTradeCount = evidence.executedTradeCount + evidence.tradeUpdateCount;
  if (liveTradeCount > 0) {
    return {
      kind: 'active-channel',
      severity: 'environment',
      message:
        `only ${evidence.observedHeartbeats} of ${evidence.requiredHeartbeats} heartbeat(s) arrived ` +
        `because ${liveTradeCount} live trade frame(s) reset the idle heartbeat timer; connection, ` +
        `subscription and a schema-valid snapshot are present, so this is market activity rather ` +
        `than a product failure (${tail})`,
    };
  }

  return {
    kind: 'silent',
    severity: 'product',
    message:
      `only ${evidence.observedHeartbeats} of ${evidence.requiredHeartbeats} heartbeat(s) arrived ` +
      'with zero live trades to reset the idle timer — a silent-channel product failure, not ' +
      `environment noise (${tail})`,
  };
}

export type HeartbeatTimeoutContext = {
  chanId: number;
  symbol: string;
  timeoutMs: number;
  requiredHeartbeats: number;
};

/**
 * Builds an `onTimeout` handler for `HeartbeatsObservedOn.theTradesChannel()`.
 */
export function onHeartbeatObservationTimeout(
  context: HeartbeatTimeoutContext,
): (ability: CommunicateOverWebSocket) => Cypress.Chainable<BufferedFrame[]> {
  const { chanId, symbol, timeoutMs, requiredHeartbeats } = context;
  return (ability) =>
    ability.peek({ kind: 'channel', chanId, frameType: 'data' }).then((dataFrames) =>
      ability.peek({ kind: 'channel', chanId, frameType: 'hb' }).then((hbFrames) =>
        ability.peek({ kind: 'channel', chanId, label: 'te' }).then((teFrames) =>
          ability
            .peek({ kind: 'channel', chanId, label: 'tu' })
            .then((tuFrames): BufferedFrame[] => {
              const snapshot = dataFrames[0];
              const snapshotPayload = Array.isArray(snapshot?.frame)
                ? (snapshot.frame as unknown[])[1]
                : undefined;

              let snapshotReceived = false;
              let malformedFrameSeen = false;

              if (snapshot !== undefined) {
                if (Array.isArray(snapshotPayload)) {
                  if (snapshotPayload.every(isTradeFields)) {
                    snapshotReceived = true;
                  } else {
                    malformedFrameSeen = true;
                  }
                } else if (snapshotPayload !== 'te' && snapshotPayload !== 'tu') {
                  malformedFrameSeen = true;
                }
              }

              for (const buffered of hbFrames) {
                if (!isHeartbeatFrame(buffered.frame, chanId)) {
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

              const evidence: HeartbeatWindowEvidence = {
                symbol,
                timeoutMs,
                subscriptionConfirmed: true,
                snapshotReceived,
                observedHeartbeats: hbFrames.length,
                requiredHeartbeats,
                executedTradeCount: teFrames.length,
                tradeUpdateCount: tuFrames.length,
                malformedFrameSeen,
                blockingStatusSeen: false,
                totalDataFrames: dataFrames.length,
              };
              const outcome = classifyHeartbeatWindow(evidence);
              if (outcome.severity === 'product') {
                throw new AssertionError(outcome.message);
              }
              throw new EnvironmentBlockedError(outcome.message);
            }),
        ),
      ),
    );
}
