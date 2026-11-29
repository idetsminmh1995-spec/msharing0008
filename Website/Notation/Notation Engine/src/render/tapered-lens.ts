import { svgPath, svgNumber } from './svg-primitives.js';

export interface TaperedLensShape {
  readonly startX: number;
  readonly endX: number;
  readonly y: number;
  /** 'above' bulges to more-negative Y, 'below' to more-positive -- this engine's Y-down convention. */
  readonly side: 'above' | 'below';
  /** How far the drawn curve's peak stands off `y` -- the height it REACHES. */
  readonly bulgeHeight: number;
}

export interface RenderTaperedLensOptions {
  readonly color: string;
  /** The shape's thickness at its peak, in staff spaces. */
  readonly midpointThickness: number;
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
  const d =
    `M ${n(shape.startX)} ${n(shape.y)} ` +
    `Q ${n(midX)} ${n(innerY)} ${n(shape.endX)} ${n(shape.y)} ` +
    `Q ${n(midX)} ${n(outerY)} ${n(shape.startX)} ${n(shape.y)} Z`;

  return svgPath(d, { fill: options.color, stroke: 'none' });
}
