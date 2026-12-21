import { describe, it } from 'node:test';
import { deepEqual, equal, match, throws } from 'node:assert/strict';
import {
  COMBINED_DIAGNOSTIC_CONF,
  MAX_RAW_HISTORY,
  checkSequenceMonotonicity,
  detectMaintenanceInfo,
  parseDiagnosticCliArgs,
  parseSequencedFrame,
  pushRawWireHistory,
  validateDiagnosticConfAck,
} from '../../scripts/diagnose-orderbook-checksum';
import { applyLevel, bookChecksum, emptyBook } from '../../cypress/support/books';
import type { BookLevel } from '../../cypress/schemas';

describe('diagnose-orderbook-checksum', () => {
  it('combines CHECKSUM (131072) and SEQ_ALL (65536) flags into 196608', () => {
    equal(COMBINED_DIAGNOSTIC_CONF, 196608);
  });

  describe('checkSequenceMonotonicity', () => {
    it('accepts initial sequence number', () => {
      const res = checkSequenceMonotonicity(1, null);
      equal(res.ok, true);
      equal(res.actualSeq, 1);
    });

    it('accepts strictly monotonic sequence (n + 1)', () => {
      const res = checkSequenceMonotonicity(2, 1);
      equal(res.ok, true);
      equal(res.expectedSeq, 2);
      equal(res.actualSeq, 2);
    });

    it('detects a positive sequence gap (dropped frame)', () => {
      const res = checkSequenceMonotonicity(5, 2);
      equal(res.ok, false);
      equal(res.expectedSeq, 3);
      equal(res.actualSeq, 5);
      equal(res.gap, 2);
    });

    it('detects duplicate or out-of-order sequence numbers', () => {
      const duplicate = checkSequenceMonotonicity(3, 3);
      equal(duplicate.ok, false);
      equal(duplicate.gap, -1);

      const backwards = checkSequenceMonotonicity(2, 4);
      equal(backwards.ok, false);
      equal(backwards.gap, -3);
    });
  });

  describe('parseSequencedFrame', () => {
    const chanId = 42;

    it('parses a sequenced snapshot frame', () => {
      const raw = [
        chanId,
        [
          [100, 2, 1],
          [101, 3, -1],
        ],
        1,
      ];
      const parsed = parseSequencedFrame(raw, chanId);
      equal(parsed?.type, 'snapshot');
      equal(parsed?.seq, 1);
      equal(Array.isArray(parsed?.payload), true);
    });

    it('parses an unsequenced snapshot and update frame without misreading payload as seq', () => {
      const snapshot = parseSequencedFrame([chanId, [[100, 2, 1]]], chanId);
      equal(snapshot?.type, 'snapshot');
      equal(snapshot?.seq, undefined);

      const update = parseSequencedFrame([chanId, [100, 0, 1]], chanId);
      equal(update?.type, 'update');
      equal(update?.seq, undefined);
    });

    it('parses a sequenced update frame', () => {
      const raw = [chanId, [100, 0, 1], 2];
      const parsed = parseSequencedFrame(raw, chanId);
      equal(parsed?.type, 'update');
      equal(parsed?.seq, 2);
      equal(Array.isArray(parsed?.payload), true);
    });

    it('parses a sequenced checksum frame with seq at index 3', () => {
      const raw = [chanId, 'cs', 12345678, 3];
      const parsed = parseSequencedFrame(raw, chanId);
      equal(parsed?.type, 'checksum');
      equal(parsed?.expectedChecksum, 12345678);
      equal(parsed?.seq, 3);
    });

    it('NC5a: unsequenced 3-element checksum frame returns seq: undefined (never CRC as seq)', () => {
      const parsed = parseSequencedFrame([chanId, 'cs', -1807767595], chanId);
      equal(parsed?.type, 'checksum');
      equal(parsed?.expectedChecksum, -1807767595);
      equal(parsed?.seq, undefined);
    });

    it('parses sequenced and unsequenced heartbeat and unknown frames', () => {
      const sequencedHb = parseSequencedFrame([chanId, 'hb', 4], chanId);
      equal(sequencedHb?.type, 'heartbeat');
      equal(sequencedHb?.seq, 4);

      const unsequencedHb = parseSequencedFrame([chanId, 'hb'], chanId);
      equal(unsequencedHb?.type, 'heartbeat');
      equal(unsequencedHb?.seq, undefined);

      const unknown = parseSequencedFrame([chanId, 'weird', 9], chanId);
      equal(unknown?.type, 'unknown');
      equal(unknown?.seq, 9);
    });

    it('rejects wrong channel ID or non-array', () => {
      equal(parseSequencedFrame([999, 'cs', 123, 1], chanId), null);
      equal(parseSequencedFrame('not-an-array', chanId), null);
      equal(parseSequencedFrame([chanId], chanId), null);
    });

    it('correctly folds book state from sequenced frames and verifies checksum', () => {
      const book = emptyBook();
      const snapshot: BookLevel[] = [
        [100, 1, 2],
        [101, 1, -2],
      ];
      snapshot.forEach((lvl) => applyLevel(book, lvl));
      equal(bookChecksum(book), 599066899);

      const update: BookLevel = [100, 1, 3];
      applyLevel(book, update);
      equal(bookChecksum(book), -283178611);
    });
  });

  describe('parseDiagnosticCliArgs (NC5b)', () => {
    it('parses defaults and valid positive integer flags', () => {
      deepEqual(parseDiagnosticCliArgs([]), {
        symbol: 'tBTCUSD',
        targetCount: 5,
        timeoutMs: 30_000,
      });
      deepEqual(parseDiagnosticCliArgs(['--count=10', '--timeout=15000', '--symbol=tETHUSD']), {
        symbol: 'tETHUSD',
        targetCount: 10,
        timeoutMs: 15_000,
      });
    });

    it('NC5b: rejects zero, negative, non-numeric, float, empty-symbol, and unknown flags', () => {
      throws(() => parseDiagnosticCliArgs(['--count=0']), /positive integer/);
      throws(() => parseDiagnosticCliArgs(['--count=-3']), /positive integer/);
      throws(() => parseDiagnosticCliArgs(['--count=1.5']), /positive integer/);
      throws(() => parseDiagnosticCliArgs(['--timeout=abc']), /positive integer/);
      throws(() => parseDiagnosticCliArgs(['--timeout=99999999999999999999']), /positive integer/);
      throws(() => parseDiagnosticCliArgs(['--symbol=   ']), /non-empty symbol/);
      throws(() => parseDiagnosticCliArgs(['--bogus=1']), /Unknown argument/);
    });
  });

  describe('validateDiagnosticConfAck', () => {
    it('accepts OK conf ack with matching flags and rejects malformed, error-status, or flag-mismatched acks', () => {
      deepEqual(
        validateDiagnosticConfAck({ event: 'conf', status: 'OK', flags: COMBINED_DIAGNOSTIC_CONF }),
        { ok: true },
      );

      const malformed = validateDiagnosticConfAck({ event: 'conf', status: 1 });
      equal(malformed.ok, false);
      if (!malformed.ok) {
        match(malformed.reason, /Malformed conf/);
      }

      const failedStatus = validateDiagnosticConfAck({
        event: 'conf',
        status: 'ERROR',
        flags: COMBINED_DIAGNOSTIC_CONF,
      });
      equal(failedStatus.ok, false);
      if (!failedStatus.ok) {
        match(failedStatus.reason, /status='ERROR'/);
      }

      const wrongFlags = validateDiagnosticConfAck({ event: 'conf', status: 'OK', flags: 131072 });
      equal(wrongFlags.ok, false);
      if (!wrongFlags.ok) {
        match(wrongFlags.reason, /flags=131072/);
      }
    });
  });

  describe('detectMaintenanceInfo', () => {
    it('detects 20051, 20060, and platform.status=0 while ignoring operative info and non-info frames', () => {
      match(detectMaintenanceInfo({ event: 'info', code: 20051, msg: 'Reconnect' }) ?? '', /20051/);
      match(detectMaintenanceInfo({ event: 'info', code: 20060 }) ?? '', /20060/);
      match(
        detectMaintenanceInfo({ event: 'info', version: 2, platform: { status: 0 } }) ?? '',
        /platform\.status=0/,
      );

      equal(detectMaintenanceInfo({ event: 'info', version: 2, platform: { status: 1 } }), null);
      equal(detectMaintenanceInfo({ event: 'info', code: 20061 }), null);
      equal(detectMaintenanceInfo({ event: 'conf', status: 'OK' }), null);
      equal(detectMaintenanceInfo([42, 'hb']), null);
    });
  });

  describe('pushRawWireHistory', () => {
    it('retains a bounded ring buffer of raw wire frames up to MAX_RAW_HISTORY', () => {
      let history: string[] = [];
      for (let i = 1; i <= MAX_RAW_HISTORY + 3; i += 1) {
        history = pushRawWireHistory(history, `frame-${i}`);
      }
      equal(history.length, MAX_RAW_HISTORY);
      equal(history[0], 'frame-4');
      equal(history[history.length - 1], `frame-${MAX_RAW_HISTORY + 3}`);
      deepEqual(pushRawWireHistory(history, 'ignored', 0), []);
    });
  });
});
