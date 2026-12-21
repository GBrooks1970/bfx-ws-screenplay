/**
 * Unit tests for `extractBookFrames` in
 * `cypress/support/screenplay/questions/bookFolding.ts` (BFX-MAINT-01 Risk #7).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { AssertionError } from '../../cypress/support/screenplay/core';
import { extractBookFrames } from '../../cypress/support/screenplay/questions/bookFolding';

describe('extractBookFrames', () => {
  test('extracts snapshot levels and indexed updates while ignoring cs and non-array frames', () => {
    const log = extractBookFrames([
      { index: 1, frame: [42, 'cs', 111111] },
      { index: 2, frame: [42, [[100, 1, 2], [101, 1, -2]]] },
      { index: 3, frame: [42, 'cs', 222222] },
      { index: 4, frame: [42, [100, 2, 3]] },
      { index: 5, frame: 'raw-unparsed' },
    ]);

    assert.equal(log.snapshotIndex, 2);
    assert.deepEqual(log.snapshotLevels, [
      [100, 1, 2],
      [101, 1, -2],
    ]);
    assert.deepEqual(log.updates, [{ level: [100, 2, 3], index: 4 }]);
  });

  test('throws AssertionError when no book snapshot frame is present', () => {
    assert.throws(
      () => extractBookFrames([{ index: 1, frame: [42, 'cs', 111111] }]),
      (err: unknown) => err instanceof AssertionError && /No book snapshot/.test(err.message),
    );
  });

  test('throws AssertionError when a snapshot entry fails isBookLevel', () => {
    assert.throws(
      () => extractBookFrames([{ index: 2, frame: [42, [[100, 1.5, 2]]] }]),
      (err: unknown) => err instanceof AssertionError && /snapshot entry/.test(err.message),
    );
  });

  test('throws AssertionError when a book update fails isBookLevel', () => {
    assert.throws(
      () =>
        extractBookFrames([
          { index: 2, frame: [42, [[100, 1, 2]]] },
          { index: 4, frame: [42, [100, 1.5, 2]] },
        ]),
      (err: unknown) => err instanceof AssertionError && /book update/.test(err.message),
    );
  });
});
