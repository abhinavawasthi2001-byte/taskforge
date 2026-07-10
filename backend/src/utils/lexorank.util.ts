/**
 * Fractional-indexing rank strings (LexoRank-style) for drag-and-drop
 * ordering — `BoardColumn.order` (small, fixed-size lists) can afford a
 * plain integer reindex, but `BoardIssuePosition.rank` backs potentially
 * hundreds of cards per column: reordering one card must never rewrite
 * its neighbors' rows. A rank is just a string over a base-62 alphabet;
 * since every character in the alphabet sorts in the same order as its
 * ASCII code point, `.sort({ rank: 1 })` in MongoDB and a plain JS
 * string comparison agree — no custom collation needed.
 */
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const BASE = DIGITS.length;
const MID_DIGIT = DIGITS[Math.floor(BASE / 2)];

function digitValue(char: string): number {
  return DIGITS.indexOf(char);
}

/** Strictly-between string over `DIGITS`, extending precision one character at a time only where `a`/`b` don't already leave a gap. */
function midpoint(a: string, b: string | null): string {
  let result = '';
  let i = 0;

  // Bounded so a pathological input (e.g. two ranks that are somehow
  // identical) can't loop forever — 100 characters of precision is far
  // more than any real reordering session will ever need.
  while (i < 100) {
    const digitA = i < a.length ? digitValue(a[i]!) : 0;
    const digitB = b !== null && i < b.length ? digitValue(b[i]!) : BASE;

    if (digitB - digitA > 1) {
      const mid = digitA + Math.floor((digitB - digitA) / 2);
      return result + DIGITS[mid];
    }

    result += DIGITS[digitA];
    i += 1;
  }

  return result + MID_DIGIT;
}

/**
 * Generates a rank that sorts strictly between `prev` and `next`. Pass
 * `null` for `prev` to rank before everything currently in the bucket
 * (column or backlog), `null` for `next` to rank after everything, or
 * both `null` for the first card ever placed in an empty bucket.
 */
export function rankBetween(prev: string | null, next: string | null): string {
  if (prev === null && next === null) {
    return MID_DIGIT;
  }
  return midpoint(prev ?? '', next);
}
