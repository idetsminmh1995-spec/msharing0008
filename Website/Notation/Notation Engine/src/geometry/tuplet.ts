import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';
import type { StemDirection } from './stem.js';
import type { HorizontalSpan } from './span.js';

/**
 * §9.17's rule, confirmed against published engraving practice's
 * "Automatic" bracket behaviour: a bracket is redundant when the beam already shows
 * the group's extent. Needed whenever the group contains any unbeamed
 * note or a rest (nothing there for a beam to visually join).
 */
export function tupletBracketNeeded(allMembersBeamed: boolean): boolean {
  return !allMembersBeamed;
}

/**
 * §9.17's side rule, confirmed against Dorico's published conventions:
 * the bracket/number sits on the SAME side as the stem direction --
 * notably the OPPOSITE relationship from a tie (§9.15) or slur (§9.16),
 * which both sit opposite the stem. Getting this backwards would be a
 * real, easy-to-make mistake given how consistently ties/slurs go the
 * other way.
 */
export function tupletSide(stemDirection: StemDirection): 'above' | 'below' {
  return stemDirection === 'up' ? 'above' : 'below';
}

/**
 * The real SMuFL digit glyph for a tuplet number -- confirmed to be a
 * SEPARATE glyph set from time-signature digits (`tuplet0`..`tuplet9`,
 * not `timeSig0`..`timeSig9`) before writing this, not assumed shared.
 * Single digit only (0-9) -- see §9.17's stated multi-digit limitation.
 */
export function tupletDigitGlyphName(digit: number): string {
  if (!Number.isInteger(digit) || digit < 0 || digit > 9) {
    throw new Error(`tupletDigitGlyphName only supports a single digit 0-9, got ${digit}.`);
  }
  return `tuplet${digit}`;
}

export interface TupletBracketShape extends HorizontalSpan {
  readonly side: 'above' | 'below';
  readonly hookLength: number;
  /**
   * Where the number sits along the line, if one is drawn on it.
   *
   * §9.17 puts the number ON the bracket, so the line has to be broken
   * around it -- drawn straight through, the line crossed the digit (a
   * quarter-note triplet's "3" was bisected by it). `undefined` draws one
   * unbroken line, which is what a bracket with no number gets.
   */
  readonly numberGap?: { readonly startX: number; readonly endX: number } | undefined;
}

/** The bracket's endpoints and hook length -- a horizontal line from startX to endX at y, with a short perpendicular hook at each end pointing back toward the notes. */
export function computeTupletBracketShape(
  startX: number,
  endX: number,
  y: number,
  side: 'above' | 'below',
  numberGap?: { readonly startX: number; readonly endX: number },
  style: ResolvedStyle = ENGRAVING_STYLE,
): TupletBracketShape {
  return { startX, endX, y, side, hookLength: style.tuplet.hookLength, numberGap };
}
