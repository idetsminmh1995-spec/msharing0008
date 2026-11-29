/**
 * The tapered lens -- the ONE curve shape in this engine.
 *
 * A tie and a slur are different musical ideas drawn with the same
 * curve: two endpoints, the height the curve springs from, which side it
 * bulges to, and how far it reaches. They were three separate
 * declarations of those same five fields (`TieShape`, `SlurShape`, and
 * the renderer's `TaperedLensShape`), which is how the renderer came to
 * double its control-point reach for one caller and not the other.
 *
 * The names stay, because a tie and a slur are still different things to
 * a musician; only the shape they are drawn with is shared.
 */

import type { VerticalSide } from '../core/direction.js';
import type { HorizontalSpan } from './span.js';

/** Which way the curve bulges. Y is down, so 'above' is the smaller number. */
export type ArcSide = VerticalSide;

export interface ArcShape extends HorizontalSpan {
  readonly side: ArcSide;
  /**
   * How far the drawn curve's peak stands off `y` -- the height it
   * REACHES, not a control-point height. Whatever a renderer does to hit
   * it is the renderer's business.
   */
  readonly bulgeHeight: number;
}

/**
 * An arc's endpoints and curve height. `y` is the height the curve
 * springs from -- for a tie, the notehead's own Y; the curve bulges away
 * from it toward `side`.
 *
 * `bulgeHeight` is computed by the caller from its own rule, because a
 * tie's and a slur's height rules differ even though their shapes do not.
 */
export function computeArcShape(
  startX: number,
  endX: number,
  y: number,
  side: ArcSide,
  bulgeHeight: number,
): ArcShape {
  return { startX, endX, y, side, bulgeHeight };
}
