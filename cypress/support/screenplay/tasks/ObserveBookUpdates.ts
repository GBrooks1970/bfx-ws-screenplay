import { CommunicateOverWebSocket } from '../abilities/CommunicateOverWebSocket';
import { SYMBOLS, TIMEOUTS } from '../../config';
import { type Actor, Task } from '../core';
import { isBookSnapshotFrame, onChannelObservationTimeout } from '../streams';

/**
 * Catalogue addition, 5 July 2026 (SPEC-004 implementation, mirrors
 * ObserveAnExecutedTrade): bounded wait until the book channel has delivered
 * the snapshot plus at least `atLeast` updates. The frames stay in the
 * buffer; the maintained-book questions fold them from there.
 */
export class ObserveBookUpdates extends Task {
  static atLeast(updates: number): ObserveBookUpdates {
    return new ObserveBookUpdates(updates);
  }

  private constructor(private readonly updates: number) {
    super(`let the book evolve through at least ${updates} updates`);
  }

  performAs(actor: Actor): Cypress.Chainable {
    const chanId = actor.recalled<number>('book:chanId');
    return CommunicateOverWebSocket.as(actor).messagesWhere(
      { kind: 'channel', chanId, frameType: 'data' },
      {
        minCount: this.updates + 1, // + the snapshot frame
        timeoutMs: TIMEOUTS.updateWaitMs,
        description: `the book snapshot plus ${this.updates} update(s)`,
        // ADR-010: quietFloor 1 — partial book updates on a valid snapshot are
        // classified as a quiet market, while zero updates or a missing/malformed
        // snapshot remains a loud product failure.
        onTimeout: onChannelObservationTimeout({
          chanId,
          channel: 'book',
          symbol: SYMBOLS.primary,
          awaited: `${this.updates} book update(s) after the snapshot`,
          timeoutMs: TIMEOUTS.updateWaitMs,
          requiredCount: this.updates,
          quietFloor: 1,
          isValidSnapshot: isBookSnapshotFrame,
        }),
      },
    );
  }
}
