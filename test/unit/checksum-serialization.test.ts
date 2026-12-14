/** Deterministic price and amount checksum tokens (SPEC-004 / ADR-007). */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLevel,
  bookChecksum,
  checksumString,
  ChecksumSerializationError,
  emptyBook,
  wireNumber,
} from '../../cypress/support/books';
import type { BookLevel } from '../../cypress/schemas';

describe('wireNumber', () => {
  test('in-range magnitude serialises as a plain decimal token', () => {
    assert.equal(wireNumber(123.45), '123.45');
    assert.equal(wireNumber(-0.5), '-0.5');
    assert.equal(wireNumber(1), '1');
  });

  test('small price magnitudes serialise to plain decimal (ADR-007)', () => {
    assert.equal(wireNumber(1e-7), '0.0000001');
    assert.equal(wireNumber(1e-8), '0.00000001');
    assert.equal(wireNumber(-1e-8), '-0.00000001');
    assert.equal(wireNumber(1.5e-7), '0.00000015');
  });

  test('large prices, ordinary decimals and signed zero serialise per contract', () => {
    assert.equal(wireNumber(1e21), '1000000000000000000000');
    assert.equal(wireNumber(0.10783801), '0.10783801');
    assert.equal(wireNumber(0), '0');
    assert.equal(wireNumber(-0), '0');
  });

  test('a non-finite value is still rejected loudly', () => {
    assert.throws(
      () => wireNumber(Number.NaN),
      (error: unknown) =>
        error instanceof ChecksumSerializationError && /finite/.test(error.message),
    );
    assert.throws(
      () => wireNumber(Number.POSITIVE_INFINITY),
      ChecksumSerializationError,
    );
  });
});

describe('checksumString / bookChecksum', () => {
  test('an in-range book serialises without throwing', () => {
    const book = emptyBook();
    applyLevel(book, [64000.5, 1, 0.75] satisfies BookLevel);
    applyLevel(book, [64010.25, 1, -0.5] satisfies BookLevel);
    const result = checksumString(book);
    assert.match(result, /64000\.5/);
    assert.match(result, /64010\.25/);
  });

  test('sub-tick prices stay decimal while small signed amounts use compact exponents', () => {
    const book = emptyBook();
    applyLevel(book, [0.00000015, 1, 0.00000001] satisfies BookLevel);
    applyLevel(book, [0.0000002, 1, -0.00000001] satisfies BookLevel);
    assert.equal(checksumString(book), '0.00000015:1e-8:0.0000002:-1e-8');
    // Independently pinned with Python zlib.crc32, as a signed int32.
    assert.equal(bookChecksum(book), -853293627);
  });

  test('amounts at the 1e-6 boundary and large magnitudes remain plain decimal', () => {
    const book = emptyBook();
    applyLevel(book, [100, 1, 1e-6]);
    applyLevel(book, [101, 1, -1e-6]);
    applyLevel(book, [99, 1, 1e21]);
    assert.equal(checksumString(book), '100:0.000001:101:-0.000001:99:1000000000000000000000');
  });
});
