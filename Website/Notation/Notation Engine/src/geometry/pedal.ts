/**
 * The sustain-pedal line and its two glyphs (§9.21's `<pedal>`).
 *
 * Geometry only. A pedal marking is two glyphs (`Ped.` at the start, `*`
 * at the stop) with a line between them, and the line's own extent is
 * what this decides; `render/pedal.ts` turns it into SVG and the renderer
 * supplies the absolute x/y, as with every other span.
 */

import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';

/** A pedal line's measured numbers, all in staff spaces. */
export interface PedalMetrics {
  /** How far the line sits from the staff's near line, measured at the dynamic band. */
  readonly lineGap: number;
  /** How much nearer the staff the line is than the dynamic band below it. */
  readonly lineLift: number;
  /** How far in from the Ped glyph the line starts, so it clears the glyph's own ink. */
  readonly startInset: number;
}

/**
 * The house metrics for a pedal line.
 *
 * `lineGap` defaults to the dynamic gap because a pedal marking is drawn
 * in that same band -- it is a below-staff mark, and every below-staff
 * mark stacks off one number so two of them cannot disagree.
 */
export function pedalMetrics(
  overrides?: Partial<PedalMetrics>,
  style: ResolvedStyle = ENGRAVING_STYLE,
): PedalMetrics {
  return {
    lineGap: style.marks.dynamicGap,
    lineLift: style.pedal.lineLift,
    startInset: style.pedal.startInset,
    ...overrides,
  };
}

/** One pedal line: where it starts and stops on the page. */
export interface PedalLineShape {
  readonly startX: number;
  readonly endX: number;
  readonly y: number;
}

/**
 * The line between two pedal glyphs.
 *
 * An empty or reversed span (a `stop` with no matching `start`, which the
 * parser reports separately) yields a zero-length line rather than a
 * negative one -- a negative length would draw the line back over the
 * glyph it belongs to.
 */
export function computePedalLineShape(
  startX: number,
  endX: number,
  y: number,
  metrics: PedalMetrics,
): PedalLineShape {
  return {
    startX: startX + metrics.startInset,
    endX: Math.max(startX + metrics.startInset, endX),
    y,
  };
}

/**
 * The y a pedal line sits at, given the staff's own bottom line.
 *
 * A pedal line is drawn slightly nearer the staff than the dynamic band
 * it shares, so the two do not read as one bar.
 */
export function pedalLineY(bottomY: number, metrics: PedalMetrics): number {
  return bottomY + metrics.lineGap - metrics.lineLift;
}
