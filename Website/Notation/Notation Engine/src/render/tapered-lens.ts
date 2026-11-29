import type { ArcShape } from '../geometry/arc.js';
import { svgPath, svgNumber } from './svg-primitives.js';

/** The one curve shape: see `geometry/arc.ts` for why a tie and a slur share it. */
export type TaperedLensShape = ArcShape;

export interface RenderTaperedLensOptions {
  readonly color: string;
  /** The shape's thickness at its peak, in staff spaces. */
  readonly midpointThickness: number;
  /**
   * The thickness the shape keeps at its TIPS, in staff spaces --
   * `slur.endWidth` (a slur) or `slur.tieEndWidth` (a tie). Zero, the
   * default, tapers to a point; a real engraving leaves a little ink at
   * the ends so the curve does not vanish at small sizes.
   */
  readonly endThickness?: number;
}

/**
 * A quadratic Bezier reaches HALF the height its control point is at:
 * B(0.5) = (P0 + 2*P1 + P2)/4, and with both endpoints on the baseline
 * that is half of P1. So a control point put at the height the curve is
 * meant to reach draws a curve half that high -- which is what this
 * engine's slurs and ties used to be: a curve stated at 0.21 staff spaces
 * thick came out 0.105 thick, a hairline between two noteheads next to
 * invisible at video size. Doubling the offsets is all it takes; the
 * shape's own numbers were right, only the drawing of them was not.
 */
const CONTROL_POINT_REACH = 2;

/**
 * The tapered lens: two quadratic Beziers sharing the same two endpoints,
 * one peaking `midpointThickness` below the other, filled — thinnest at
 * its tips and thickest at its peak, like Bravura's own slur and tie.
 *
 * This is the ONE curve shape in the engine. A slur and a tie are
 * different musical ideas that are drawn identically: same lens, same
 * taper, same thickness rule. They used to be two copies of this code,
 * which is how a fix to one (the doubling above) could miss the other.
 */
export function renderTaperedLens(
  shape: TaperedLensShape,
  options: RenderTaperedLensOptions,
): string {
  const towardBulge = shape.side === 'above' ? -1 : 1;
  const midX = (shape.startX + shape.endX) / 2;
  const half = options.midpointThickness / 2;
  const innerY = shape.y + towardBulge * (shape.bulgeHeight - half) * CONTROL_POINT_REACH;
  const outerY = shape.y + towardBulge * (shape.bulgeHeight + half) * CONTROL_POINT_REACH;

  const n = svgNumber;
  const tip = towardBulge * (options.endThickness ?? 0);
  // A zero end thickness tapers to a point and needs no blunt edge. A real
  // one leaves the same thickness at BOTH tips, so the far tip gets its own
  // edge -- otherwise one end of the lens is blunt and the other a point.
  const farTipEdge = tip === 0 ? '' : `L ${n(shape.endX)} ${n(shape.y + tip)} `;
  const d =
    `M ${n(shape.startX)} ${n(shape.y)} ` +
    `Q ${n(midX)} ${n(innerY)} ${n(shape.endX)} ${n(shape.y)} ` +
    farTipEdge +
    `Q ${n(midX)} ${n(outerY)} ${n(shape.startX)} ${n(shape.y + tip)} Z`;

  return svgPath(d, { fill: options.color, stroke: 'none' });
}
