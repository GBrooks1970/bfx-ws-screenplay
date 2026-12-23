/**
 * Unit tests and mandatory failing negative controls for all ADR-008 / ADR-010
 * timeout classifiers and gatherers (BFX-MAINT-01 Risks #3 and #4):
 * - `onChannelObservationTimeout` + snapshot validators (`ticker`, `candles`, `book`)
 * - `onTradeObservationTimeout` (snapshot + `te`/`tu` schema validation)
 * - `classifyHeartbeatWindow` + `onHeartbeatObservationTimeout` (quiet-symbol trades)
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { frameMatches } from '../../node-driver/predicates';
import type { BufferedFrame, PredicateSpec } from '../../node-driver/protocol';
import type { CommunicateOverWebSocket } from '../../cypress/support/screenplay/abilities/CommunicateOverWebSocket';
import { AssertionError, EnvironmentBlockedError } from '../../cypress/support/screenplay/core';
import {
  classifyHeartbeatWindow,
  isBookSnapshotFrame,
  isCandlesSnapshotFrame,
  isTickerSnapshotFrame,
  onChannelObservationTimeout,
  onHeartbeatObservationTimeout,
  type HeartbeatWindowEvidence,
} from '../../cypress/support/screenplay/streams';
import { onTradeObservationTimeout } from '../../cypress/support/screenplay/trades';
import frames from '../fixtures/frames.fixtures.json' with { type: 'json' };

const CHAN_ID = 42;
const TIMEFRAME_MS = 60_000;

function fakeAbility(rawFrames: unknown[]): CommunicateOverWebSocket {
  const buffered: BufferedFrame[] = rawFrames.map((frame, index) => ({
    index,
    receivedAt: 1_700_000_000_000 + index * 100,
    frame,
  }));
  return {
    peek(spec: PredicateSpec) {
      const matched = buffered.filter((entry) => frameMatches(entry.frame, spec));
      return Promise.resolve(matched) as unknown as Cypress.Chainable<BufferedFrame[]>;
    },
  } as unknown as CommunicateOverWebSocket;
}

function invokeHandler(
  handler: (ability: CommunicateOverWebSocket) => Cypress.Chainable<BufferedFrame[]>,
  rawFrames: unknown[],
): Promise<unknown> {
  return Promise.resolve(handler(fakeAbility(rawFrames)) as unknown);
}

describe('snapshot frame validators', () => {
  test('isTickerSnapshotFrame accepts valid ticker frames and rejects malformed frames', () => {
    assert.equal(isTickerSnapshotFrame([CHAN_ID, frames.payloads.tickerTenField]), true);
    assert.equal(isTickerSnapshotFrame([CHAN_ID, frames.payloads.tickerWithTrailingNull]), true);
    assert.equal(isTickerSnapshotFrame([CHAN_ID, [1, 2, 3]]), false);
    assert.equal(isTickerSnapshotFrame('not-array'), false);
  });

  test('isCandlesSnapshotFrame accepts non-empty valid candle snapshots and rejects empty/malformed/single updates', () => {
    const isValid = isCandlesSnapshotFrame(TIMEFRAME_MS);
    assert.equal(isValid([CHAN_ID, [frames.payloads.candle1m]]), true);
    assert.equal(isValid([CHAN_ID, []]), false);
    assert.equal(isValid([CHAN_ID, frames.payloads.candle1m]), false);
    assert.equal(isValid([CHAN_ID, [[1751731200001, 1, 2, 3, 4, 5]]]), false);
  });

  test('isBookSnapshotFrame accepts non-empty valid book snapshots and rejects lone cs frames, updates, and empty/malformed snapshots', () => {
    assert.equal(
      isBookSnapshotFrame([CHAN_ID, [frames.payloads.bookLevelBid, frames.payloads.bookLevelRemove]]),
      true,
    );
    assert.equal(isBookSnapshotFrame([CHAN_ID, 'cs', -1807767595]), false);
    assert.equal(isBookSnapshotFrame([CHAN_ID, frames.payloads.bookLevelBid]), false);
    assert.equal(isBookSnapshotFrame([CHAN_ID, []]), false);
    assert.equal(isBookSnapshotFrame([CHAN_ID, [[100, 1.5, 2]]]), false);
  });
});

describe('onChannelObservationTimeout (Risk #3 & #4)', () => {
  test('classifies valid ticker snapshot with zero updates as EnvironmentBlockedError', async () => {
    const handler = onChannelObservationTimeout({
      chanId: CHAN_ID,
      channel: 'ticker',
      symbol: 'tBTCUSD',
      awaited: '1 ticker update(s) after the snapshot',
      timeoutMs: 30_000,
      requiredCount: 1,
      quietFloor: 0,
      isValidSnapshot: isTickerSnapshotFrame,
    });
    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, frames.payloads.tickerTenField]]),
      EnvironmentBlockedError,
    );
  });

  test('classifies valid book snapshot with partial checksums as EnvironmentBlockedError and zero checksums as AssertionError', async () => {
    const handler = onChannelObservationTimeout({
      chanId: CHAN_ID,
      channel: 'book',
      symbol: 'tBTCUSD',
      awaited: '5 checksum frame(s)',
      timeoutMs: 30_000,
      requiredCount: 5,
      quietFloor: 1,
      isValidSnapshot: isBookSnapshotFrame,
      countedFrames: { kind: 'channel', chanId: CHAN_ID, label: 'cs' },
    });

    await assert.rejects(
      () =>
        invokeHandler(handler, [
          [CHAN_ID, [frames.payloads.bookLevelBid]],
          [CHAN_ID, 'cs', 123456],
        ]),
      EnvironmentBlockedError,
    );

    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, [frames.payloads.bookLevelBid]]]),
      AssertionError,
    );
  });

  test('classifies ObserveBookUpdates partial updates (>=1) as EnvironmentBlockedError and zero updates as AssertionError', async () => {
    const handler = onChannelObservationTimeout({
      chanId: CHAN_ID,
      channel: 'book',
      symbol: 'tBTCUSD',
      awaited: '3 book update(s) after the snapshot',
      timeoutMs: 30_000,
      requiredCount: 3,
      quietFloor: 1,
      isValidSnapshot: isBookSnapshotFrame,
    });

    await assert.rejects(
      () =>
        invokeHandler(handler, [
          [CHAN_ID, [frames.payloads.bookLevelBid]],
          [CHAN_ID, frames.payloads.bookLevelBid],
        ]),
      EnvironmentBlockedError,
    );

    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, [frames.payloads.bookLevelBid]]]),
      AssertionError,
    );
  });

  test('NC3a: malformed ticker, candle, or book snapshot throws AssertionError, NOT EnvironmentBlockedError', async () => {
    const tickerHandler = onChannelObservationTimeout({
      chanId: CHAN_ID,
      channel: 'ticker',
      symbol: 'tBTCUSD',
      awaited: '1 ticker update(s) after the snapshot',
      timeoutMs: 30_000,
      requiredCount: 1,
      quietFloor: 0,
      isValidSnapshot: isTickerSnapshotFrame,
    });
    await assert.rejects(
      () => invokeHandler(tickerHandler, [[CHAN_ID, [1, 2, 3]]]),
      AssertionError,
    );

    const candlesHandler = onChannelObservationTimeout({
      chanId: CHAN_ID,
      channel: 'candles',
      symbol: 'tBTCUSD',
      awaited: '1 candle update(s) after the snapshot',
      timeoutMs: 45_000,
      requiredCount: 1,
      quietFloor: 0,
      isValidSnapshot: isCandlesSnapshotFrame(TIMEFRAME_MS),
    });
    await assert.rejects(
      () => invokeHandler(candlesHandler, [[CHAN_ID, [['bad-candle']]]]),
      AssertionError,
    );

    const bookHandler = onChannelObservationTimeout({
      chanId: CHAN_ID,
      channel: 'book',
      symbol: 'tBTCUSD',
      awaited: '3 book update(s) after the snapshot',
      timeoutMs: 30_000,
      requiredCount: 3,
      quietFloor: 1,
      isValidSnapshot: isBookSnapshotFrame,
    });
    await assert.rejects(
      () => invokeHandler(bookHandler, [[CHAN_ID, [[100, 1.5, 2]]]]),
      AssertionError,
    );
  });

  test('NC3b: lone cs frame with no book snapshot throws AssertionError, NOT EnvironmentBlockedError', async () => {
    const checksumHandler = onChannelObservationTimeout({
      chanId: CHAN_ID,
      channel: 'book',
      symbol: 'tBTCUSD',
      awaited: '5 checksum frame(s)',
      timeoutMs: 30_000,
      requiredCount: 5,
      quietFloor: 1,
      isValidSnapshot: isBookSnapshotFrame,
      countedFrames: { kind: 'channel', chanId: CHAN_ID, label: 'cs' },
    });

    await assert.rejects(
      () => invokeHandler(checksumHandler, [[CHAN_ID, 'cs', -1807767595]]),
      AssertionError,
    );
  });
});

describe('onTradeObservationTimeout (Risk #3)', () => {
  const handler = onTradeObservationTimeout({
    chanId: CHAN_ID,
    symbol: 'tBTCUSD',
    timeoutMs: 30_000,
  });

  test('classifies valid trade snapshot with zero te/tu frames as EnvironmentBlockedError', async () => {
    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, [frames.payloads.trade]]]),
      EnvironmentBlockedError,
    );
  });

  test('classifies missing snapshot as AssertionError', async () => {
    await assert.rejects(() => invokeHandler(handler, []), AssertionError);
    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, 'te', frames.payloads.trade]]),
      AssertionError,
    );
  });

  test('NC3c: malformed trade snapshot or malformed tu/te frame throws AssertionError (malformed product failure)', async () => {
    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, [[1, 2, 3]]]]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );

    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, 'not-an-array']]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );

    await assert.rejects(
      () =>
        invokeHandler(handler, [
          [CHAN_ID, [frames.payloads.trade]],
          [CHAN_ID, 'tu', [1, 2, 3]],
        ]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );

    await assert.rejects(
      () =>
        invokeHandler(handler, [
          [CHAN_ID, [frames.payloads.trade]],
          [CHAN_ID, 'te', [1, 2, 3, 4, 5]],
        ]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );
  });
});

describe('classifyHeartbeatWindow & onHeartbeatObservationTimeout (Risk #4)', () => {
  const baseEvidence: HeartbeatWindowEvidence = {
    symbol: 'tZECBTC',
    timeoutMs: 45_000,
    subscriptionConfirmed: true,
    snapshotReceived: true,
    observedHeartbeats: 0,
    requiredHeartbeats: 2,
    executedTradeCount: 0,
    tradeUpdateCount: 0,
    malformedFrameSeen: false,
    blockingStatusSeen: false,
    totalDataFrames: 1,
  };

  test('covers all pure precedence branches cleanly', () => {
    assert.equal(
      classifyHeartbeatWindow({ ...baseEvidence, blockingStatusSeen: true, malformedFrameSeen: true }).kind,
      'blocked',
    );
    assert.equal(
      classifyHeartbeatWindow({ ...baseEvidence, malformedFrameSeen: true, subscriptionConfirmed: false }).kind,
      'malformed',
    );
    assert.equal(
      classifyHeartbeatWindow({ ...baseEvidence, subscriptionConfirmed: false }).kind,
      'unconfirmed',
    );
    assert.equal(
      classifyHeartbeatWindow({ ...baseEvidence, snapshotReceived: false }).kind,
      'no-snapshot',
    );
    assert.equal(
      classifyHeartbeatWindow({ ...baseEvidence, observedHeartbeats: 2 }).kind,
      'delivered',
    );
    assert.equal(
      classifyHeartbeatWindow({ ...baseEvidence, executedTradeCount: 1 }).kind,
      'active-channel',
    );
    assert.equal(classifyHeartbeatWindow(baseEvidence).kind, 'silent');
  });

  test('NC4: silent quiet-symbol heartbeat channel (0 hb, 0 te/tu) throws AssertionError; live trades (>0) with valid snapshot throws EnvironmentBlockedError', async () => {
    const handler = onHeartbeatObservationTimeout({
      chanId: CHAN_ID,
      symbol: 'tZECBTC',
      timeoutMs: 45_000,
      requiredHeartbeats: 2,
    });

    // Silent channel: valid snapshot, 0 hb, 0 te, 0 tu -> product failure (AssertionError)
    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, [frames.payloads.trade]]]),
      (err: unknown) => err instanceof AssertionError && /silent-channel/i.test(err.message),
    );

    // Active market: valid snapshot + live te/tu resetting idle timer -> EnvironmentBlockedError
    await assert.rejects(
      () =>
        invokeHandler(handler, [
          [CHAN_ID, [frames.payloads.trade]],
          [CHAN_ID, 'te', frames.payloads.trade],
        ]),
      EnvironmentBlockedError,
    );

    // Malformed heartbeat or snapshot or trade frame -> AssertionError (product failure)
    await assert.rejects(
      () =>
        invokeHandler(handler, [
          [CHAN_ID, [frames.payloads.trade]],
          [CHAN_ID, 'hb', 'extra-token'],
        ]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );
    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, [[1, 2]]]]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );
    await assert.rejects(
      () => invokeHandler(handler, [[CHAN_ID, 'garbage']]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );
    await assert.rejects(
      () =>
        invokeHandler(handler, [
          [CHAN_ID, [frames.payloads.trade]],
          [CHAN_ID, 'tu', [1, 2]],
        ]),
      (err: unknown) => err instanceof AssertionError && /malformed/i.test(err.message),
    );
    await assert.rejects(
      () => invokeHandler(handler, []),
      (err: unknown) => err instanceof AssertionError && /snapshot/i.test(err.message),
    );
  });
});
