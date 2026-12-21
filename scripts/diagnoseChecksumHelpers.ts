/**
 * Pure parsing, validation, and bounded raw-wire history helpers for the
 * out-of-band order-book checksum diagnostic probe
 * (`scripts/diagnose-orderbook-checksum.ts`).
 *
 * Kept pure (no sockets, no process exit) so every parsing, CLI, conf-ack,
 * maintenance-detection, and ring-buffer branch is unit-tested deterministically
 * and covered by `npm run test:unit:coverage`.
 */
import {
  CHECKSUM_CONF_FLAG,
  ENVIRONMENT_BLOCKED_INFO_CODES,
  SYMBOLS,
} from '../cypress/support/config';
import { isConfEvent, isPlatformInfoEvent } from '../cypress/schemas';

export const SEQ_ALL_FLAG = 65536;
export const COMBINED_DIAGNOSTIC_CONF = CHECKSUM_CONF_FLAG | SEQ_ALL_FLAG; // 196608
export const MAX_RAW_HISTORY = 10;

export type SequencedFrameType = 'snapshot' | 'update' | 'checksum' | 'heartbeat' | 'unknown';

export interface SequencedFrame {
  chanId: number;
  type: SequencedFrameType;
  payload?: unknown;
  seq?: number;
  expectedChecksum?: number;
}

export interface SequenceCheckResult {
  ok: boolean;
  expectedSeq?: number;
  actualSeq?: number;
  gap?: number;
}

export interface DiagnosticCliArgs {
  symbol: string;
  targetCount: number;
  timeoutMs: number;
}

export type ConfAckValidation =
  | { ok: true }
  | { ok: false; reason: string };

/**
 * Checks sequence number monotonicity for sequenced channel messages.
 */
export function checkSequenceMonotonicity(
  currentSeq: number,
  previousSeq: number | null,
): SequenceCheckResult {
  if (previousSeq === null) {
    return { ok: true, actualSeq: currentSeq };
  }
  const expectedSeq = previousSeq + 1;
  if (currentSeq === expectedSeq) {
    return { ok: true, expectedSeq, actualSeq: currentSeq };
  }
  return {
    ok: false,
    expectedSeq,
    actualSeq: currentSeq,
    gap: currentSeq - expectedSeq,
  };
}

function optionalIntegerAt(frame: readonly unknown[], index: number): number | undefined {
  if (frame.length <= index) {
    return undefined;
  }
  const candidate = frame[index];
  return typeof candidate === 'number' && Number.isInteger(candidate) ? candidate : undefined;
}

/**
 * Parses a channel array frame and extracts `seq` strictly by frame shape:
 * - Checksum frame `[chanId, 'cs', crc, seq?]`: `seq` is at index 3 (never index 2).
 * - Heartbeat frame `[chanId, 'hb', seq?]`: `seq` is at index 2.
 * - Snapshot / update / unknown data frames `[chanId, payload, seq?]`: `seq` is at index 2.
 */
export function parseSequencedFrame(frame: unknown, chanId: number): SequencedFrame | null {
  if (!Array.isArray(frame) || frame[0] !== chanId || frame.length < 2) {
    return null;
  }

  // Checksum frame: [chanId, "cs", checksum, seq?]
  if (frame[1] === 'cs' && typeof frame[2] === 'number') {
    return {
      chanId,
      type: 'checksum',
      expectedChecksum: frame[2],
      seq: optionalIntegerAt(frame, 3),
    };
  }

  // Heartbeat frame: [chanId, "hb", seq?]
  if (frame[1] === 'hb') {
    return {
      chanId,
      type: 'heartbeat',
      seq: optionalIntegerAt(frame, 2),
    };
  }

  // Data frame: [chanId, payload, seq?]
  const payload = frame[1];
  const seq = optionalIntegerAt(frame, 2);
  if (Array.isArray(payload)) {
    if (payload.length > 0 && Array.isArray(payload[0])) {
      return {
        chanId,
        type: 'snapshot',
        payload,
        seq,
      };
    }
    if (payload.length === 3 && typeof payload[0] === 'number') {
      return {
        chanId,
        type: 'update',
        payload,
        seq,
      };
    }
  }

  return {
    chanId,
    type: 'unknown',
    payload,
    seq,
  };
}

function parsePositiveIntegerFlag(flagName: string, rawValue: string): number {
  if (!/^\d+$/.test(rawValue)) {
    throw new Error(`Invalid ${flagName} value '${rawValue}': expected a positive integer`);
  }
  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid ${flagName} value '${rawValue}': expected a positive integer`);
  }
  return parsed;
}

/**
 * Parses and validates CLI arguments for `scripts/diagnose-orderbook-checksum.ts`.
 * Rejects `NaN`, non-integer, zero, negative, empty-symbol, and unknown flags.
 */
export function parseDiagnosticCliArgs(argv: readonly string[]): DiagnosticCliArgs {
  let targetCount = 5;
  let symbol: string = SYMBOLS.primary;
  let timeoutMs = 30_000;

  for (const arg of argv) {
    if (arg.startsWith('--count=')) {
      targetCount = parsePositiveIntegerFlag('--count', arg.slice(8));
    } else if (arg.startsWith('--timeout=')) {
      timeoutMs = parsePositiveIntegerFlag('--timeout', arg.slice(10));
    } else if (arg.startsWith('--symbol=')) {
      const value = arg.slice(9).trim();
      if (!value) {
        throw new Error("Invalid --symbol value '': expected a non-empty symbol");
      }
      symbol = value;
    } else {
      throw new Error(`Unknown argument '${arg}'`);
    }
  }

  return { symbol, targetCount, timeoutMs };
}

/**
 * Validates the `conf` acknowledgement via the shared `isConfEvent` schema
 * guard, requiring `status === 'OK'` and `flags === expectedFlags`.
 */
export function validateDiagnosticConfAck(
  frame: unknown,
  expectedFlags: number = COMBINED_DIAGNOSTIC_CONF,
): ConfAckValidation {
  if (!isConfEvent(frame)) {
    return { ok: false, reason: `Malformed conf acknowledgement: ${JSON.stringify(frame)}` };
  }
  if (frame.status !== 'OK') {
    return {
      ok: false,
      reason: `Conf acknowledgement rejected with status='${frame.status}' (expected 'OK')`,
    };
  }
  if (frame.flags !== expectedFlags) {
    return {
      ok: false,
      reason: `Conf acknowledgement returned flags=${String(frame.flags)} (expected ${expectedFlags})`,
    };
  }
  return { ok: true };
}

/**
 * Detects Bitfinex platform maintenance / restart info events (`20051`, `20060`,
 * or `platform.status === 0`) so the diagnostic probe terminates cleanly with
 * an environment-blocked notice instead of hanging until timeout.
 */
export function detectMaintenanceInfo(frame: unknown): string | null {
  if (typeof frame !== 'object' || frame === null || Array.isArray(frame)) {
    return null;
  }
  const candidate = frame as Record<string, unknown>;
  if (candidate.event !== 'info') {
    return null;
  }
  if (
    typeof candidate.code === 'number' &&
    (ENVIRONMENT_BLOCKED_INFO_CODES as readonly number[]).includes(candidate.code)
  ) {
    const msg = typeof candidate.msg === 'string' ? ` (${candidate.msg})` : '';
    return `Platform info code ${candidate.code}${msg}`;
  }
  if (isPlatformInfoEvent(frame) && frame.platform.status === 0) {
    return 'Platform info reported platform.status=0 (maintenance)';
  }
  return null;
}

/**
 * Appends a raw wire frame string into a bounded ring buffer retaining at most
 * `maxEntries` most recent frames (default `MAX_RAW_HISTORY = 10`).
 */
export function pushRawWireHistory(
  history: readonly string[],
  rawText: string,
  maxEntries: number = MAX_RAW_HISTORY,
): string[] {
  if (maxEntries <= 0) {
    return [];
  }
  const next = [...history, rawText];
  return next.length > maxEntries ? next.slice(next.length - maxEntries) : next;
}
