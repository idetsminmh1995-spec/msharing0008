/** One ledger line, at a given staff-space Y (Phase 9's bottom-line-at-0 convention). */

import { requirePositiveInteger, staffTopLineY } from './staff-extent.js';
export interface LedgerLine {
  readonly y: number;
}

/**
 * Computes which ledger lines a note at `position` needs, for a staff with
 * `numLines` lines (occupying y = 0 … −(numLines−1)).
 *
 * A note exactly ON an integer y beyond the staff needs a ledger line AT
 * that y. A note in the space just beyond the staff (the first half-step
 * past the last real line) needs none — there's nothing to mark yet. A note
 * further out, in a space beyond the first ledger position, still needs
 * every ledger line between the staff and itself, inclusive of the nearest
 * one to the staff, even though the note itself isn't sitting on that line
 * (e.g. a note in the second space above the staff needs the first ledger
 * line drawn below it, for the same reason the staff's own space notes
 * don't need lines redrawn under them).
 */
export function computeLedgerLines(position: number, numLines: number): readonly LedgerLine[] {
  requirePositiveInteger(numLines, 'numLines');
  const topLine = staffTopLineY(numLines);
  const lines: LedgerLine[] = [];

  if (position > 0) {
    const last = Math.floor(position);
    for (let y = 1; y <= last; y++) {
      lines.push({ y });
    }
  } else if (position < topLine) {
    const last = Math.ceil(position);
    for (let y = topLine - 1; y >= last; y--) {
      lines.push({ y });
    }
  }

  return lines;
}
