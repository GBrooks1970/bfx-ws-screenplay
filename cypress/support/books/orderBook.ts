/**
 * Pure order-book maintenance and checksum derivation (SPEC-004).
 *
 * Book-maintenance rules (docs + live probe, 5 July 2026):
 * - count > 0: add/update the level; AMOUNT sign picks the side (bids > 0)
 * - count = 0: remove the level; amount = 1 from bids, amount = -1 from asks
 *
 * Checksum recipe (proven live, 8/8): top 25 bids (price desc) and top 25
 * asks (price asc), interleaved per index bid,ask,bid,ask..., each level as
 * `wireNumber(price):wireAmount(amount)`, joined with ':', CRC-32, signed
 * 32-bit. See ADR-007 for the distinction between prices and amounts.
 */
import {
  LEVEL_AMOUNT_INDEX,
  LEVEL_COUNT_INDEX,
  LEVEL_PRICE_INDEX,
  type BookLevel,
} from '../../schemas';
import { crc32Signed } from './crc32';

/**
 * Thrown when a non-finite price or amount cannot form a checksum token.
 */
export class ChecksumSerializationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ChecksumSerializationError';
  }
}

export type BookSideEntry = { price: number; count: number; amount: number };

export type MaintainedBook = {
  bids: Map<number, BookSideEntry>;
  asks: Map<number, BookSideEntry>;
};

export function emptyBook(): MaintainedBook {
  return { bids: new Map(), asks: new Map() };
}

export function applyLevel(book: MaintainedBook, level: BookLevel): void {
  const price = level[LEVEL_PRICE_INDEX];
  const count = level[LEVEL_COUNT_INDEX];
  const amount = level[LEVEL_AMOUNT_INDEX];
  if (count > 0) {
    const side = amount > 0 ? book.bids : book.asks;
    side.set(price, { price, count, amount });
  } else {
    (amount === 1 ? book.bids : book.asks).delete(price);
  }
}

export function foldBook(snapshot: readonly BookLevel[], updates: readonly BookLevel[]): MaintainedBook {
  const book = emptyBook();
  snapshot.forEach((level) => applyLevel(book, level));
  updates.forEach((level) => applyLevel(book, level));
  return book;
}

/**
 * A serialisable projection of a book's sides — plain arrays, not `Map`s
 * (review Risk #7 / backlog Risk #8: a `MaintainedBook` stringifies to
 * `{"bids":{},"asks":{}}`, hiding the state a failed diagnostic needs).
 * Bids price-descending, asks price-ascending — the checksum ordering.
 */
export type SortedBookSides = { bids: BookSideEntry[]; asks: BookSideEntry[] };

export function sortedSides(book: MaintainedBook): SortedBookSides {
  return {
    bids: [...book.bids.values()].sort((a, b) => b.price - a.price),
    asks: [...book.asks.values()].sort((a, b) => a.price - b.price),
  };
}

/**
 * Serialises a price (or the decimal fallback for an amount) as plain decimal.
 * Non-finite input remains a schema violation. See ADR-007 for the evidence
 * and scope of the amount-specific exception.
 */
export function wireNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new ChecksumSerializationError(
      `checksum serialisation gap: ${value} is not a finite number; the book schema admits only ` +
        'finite prices and amounts, so this is malformed input, not a serialisable value',
    );
  }
  return toPlainDecimal(value);
}

/**
 * The captured P0 checksum and Bitfinex's Node client agree on compact
 * exponent notation for non-zero, sub-1e-6 amounts. Do not apply that rule
 * to prices or change the existing large-number treatment without evidence.
 */
function wireAmount(value: number): string {
  return value !== 0 && Math.abs(value) < 1e-6 ? String(value) : wireNumber(value);
}

/** Expands finite numbers to plain decimal, collapsing negative zero to "0". */
function toPlainDecimal(value: number): string {
  // `-0 === 0` is true, so this single guard collapses negative zero to "0" too.
  if (value === 0) {
    return '0';
  }

  const token = String(value);
  if (!token.includes('e') && !token.includes('E')) {
    return token; // already plain decimal
  }

  const negative = token.startsWith('-');
  const unsigned = negative ? token.slice(1) : token;
  // `unsigned` is known to contain an exponent marker (guarded above), so these
  // slices are always defined — avoids the possibly-undefined array destructure.
  const eIndex = unsigned.search(/[eE]/);
  const coefficient = unsigned.slice(0, eIndex);
  const exponent = Number(unsigned.slice(eIndex + 1));
  const pointIndex = coefficient.indexOf('.');
  const digits = coefficient.replace('.', '');
  // Where the decimal point sits, counted from the left of `digits`.
  const pointPosition = (pointIndex === -1 ? coefficient.length : pointIndex) + exponent;

  let magnitude: string;
  if (pointPosition <= 0) {
    magnitude = `0.${'0'.repeat(-pointPosition)}${digits}`;
  } else if (pointPosition >= digits.length) {
    magnitude = digits + '0'.repeat(pointPosition - digits.length);
  } else {
    magnitude = `${digits.slice(0, pointPosition)}.${digits.slice(pointPosition)}`;
  }

  return negative ? `-${magnitude}` : magnitude;
}

export function checksumString(book: MaintainedBook): string {
  const { bids, asks } = sortedSides(book);
  const parts: string[] = [];
  for (let i = 0; i < 25; i += 1) {
    const bid = bids[i];
    const ask = asks[i];
    if (bid) {
      parts.push(wireNumber(bid.price), wireAmount(bid.amount));
    }
    if (ask) {
      parts.push(wireNumber(ask.price), wireAmount(ask.amount));
    }
  }
  return parts.join(':');
}

export function bookChecksum(book: MaintainedBook): number {
  return crc32Signed(checksumString(book));
}
