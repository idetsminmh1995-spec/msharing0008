import { svgPath, svgNumber } from './svg-primitives.js';

/**
 * The curve a slur and a tie are both drawn as: one filled, tapered lens --
 * two quadratic Béziers sharing the same two endpoints, one peaking
 * `midpointThickness` below the other, so the shape is thinnest at its tips
 * and thickest at its peak.
 *
 * A slur and a tie are different musical ideas (one binds different pitches,
 * the other repeats one), but they are the same SHAPE, and they were two
 * copies of this geometry -- same two curves, same doubling of the offsets --
 * so a fix to one could silently miss the other. They now differ only in the
 * options they gather (which font metric supplies the thickness) and in the
 * shape type they hand in.
 */
export interface TaperedLensGeometry {
  readonly startX: number;
  readonly endX: number;
  /** The baseline both endpoints sit on: the notehead's own Y for a tie, the slur's own Y for a slur. */
  readonly y: number;
  /** Which way the curve bulges away from `y`: 'above' reaches more-negative Y, 'below' more-positive. */
  readonly side: 'above' | 'below';
  /** How far the drawn curve's peak stands off `y` -- the height it REACHES, not a control-point height. */
  readonly bulgeHeight: number;
}

export interface TaperedLensOptions {
  readonly color: string;
  /** The peak's own thickness: the font's `slurMidpointThickness` or `tieMidpointThickness`. */
  readonly midpointThickness: number;
}

/**
 * A quadratic Bezier reaches HALF the height its control point is at:
 * B(0.5) = (P0 + 2*P1 + P2)/4, and with both endpoints on the baseline that
 * is half of P1. So a control point put at the height the curve is meant to
 * reach draws a curve half that high.
 *
 * That was this engine's tie and slur for a long time: a tie stated at
 * Bravura's 0.21 staff spaces thick and arcing half a space came out 0.105
 * thick and 0.25 high -- a hairline between two noteheads, next to invisible
 * at video size. Doubling the control offsets is all it takes: the shape's
 * own numbers were right, only the drawing of them was not.
 */
const CONTROL_POINT_REACH = 2;

/**
 * Draws the lens. Simplification, stated rather than silently exact: the two
 * curves meet at the SAME endpoints, tapering fully to a point rather than to
 * the font's real endpoint thickness -- which is 0.05 staff spaces, under half
 * a pixel at the sizes this engine draws at, so the tips look no different for
 * the extra geometry.
 */
export function renderTaperedLens(
  geometry: TaperedLensGeometry,
  options: TaperedLensOptions,
): string {
  const towardBulge = geometry.side === 'above' ? -1 : 1;
  const midX = (geometry.startX + geometry.endX) / 2;
  const half = options.midpointThickness / 2;
  const innerY = geometry.y + towardBulge * (geometry.bulgeHeight - half) * CONTROL_POINT_REACH;
  const outerY = geometry.y + towardBulge * (geometry.bulgeHeight + half) * CONTROL_POINT_REACH;

  const n = svgNumber;
  const d =
    `M ${n(geometry.startX)} ${n(geometry.y)} ` +
    `Q ${n(midX)} ${n(innerY)} ${n(geometry.endX)} ${n(geometry.y)} ` +
    `Q ${n(midX)} ${n(outerY)} ${n(geometry.startX)} ${n(geometry.y)} Z`;

  return svgPath(d, { fill: options.color, stroke: 'none' });
}
