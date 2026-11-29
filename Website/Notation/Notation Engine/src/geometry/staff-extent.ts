/**
 * A staff's own vertical extent, in staff spaces, for any line count.
 *
 * Every number here comes from one convention, stated once: the BOTTOM
 * line is y = 0 and higher lines are increasingly negative. That single
 * convention is what lets a note glyph be placed "on line N" with no
 * offset to reconcile against the staff (see `computeStaffGeometry`), and
 * it is why all three of the numbers below are simple multiples of
 * `numLines - 1` rather than separately-tuned constants.
 *
 * They used to be computed in three files, each with its own copy of the
 * same negative-zero workaround and the same paragraph explaining it.
 */

/**
 * `0 - value`, never `-0`.
 *
 * JavaScript's unary negation of zero yields `-0`, which prints as `0`,
 * compares equal to `0` under `==`, and fails `Object.is` and
 * `assert.deepStrictEqual`. Every staff Y here is a negation of a
 * non-negative multiple, so at the bottom line every one of them would be
 * `-0` without this. `0 - value` produces `+0` instead, which is the
 * whole reason this function exists rather than a bare `-`.
 */
export function negate(value: number): number {
  return 0 - value;
}

/** The gap between the bottom line and the top line: 0 for a 1-line staff, 4 for a standard one. */
export function staffHeight(numLines: number): number {
  return numLines - 1;
}

/** The TOP line's Y -- the most negative line position on the staff. */
export function staffTopLineY(numLines: number): number {
  return negate(staffHeight(numLines));
}

/** The middle line's Y -- -2 for a standard 5-line staff, 0 for a 1-line one. */
export function middleLineY(numLines: number): number {
  return negate(staffHeight(numLines) / 2);
}

/**
 * A count that must be a whole number of at least one, or a clear reason
 * it is not.
 *
 * `numLines` in three files, a time signature's numerator, a tremolo's
 * stroke count: all the same rule with the same wording, so a caller that
 * gets it wrong is told which value it was and what was wrong with it --
 * not handed a bare assertion.
 */
export function requirePositiveInteger(value: number, what: string): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${what} must be a positive integer, got ${value}`);
  }
  return value;
}
