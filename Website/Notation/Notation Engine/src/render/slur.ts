import type { SlurShape } from '../geometry/slur.js';
import { renderTaperedLens } from './tapered-lens.js';

export interface RenderSlurOptions {
  readonly color: string;
  /** Typically Phase 5's getEngravingDefault('slurMidpointThickness'). */
  readonly midpointThickness: number;
}

/**
 * Draws a slur: the shared tapered lens (`renderTaperedLens`) on the slur's
 * own shape. A slur and a tie are the same drawn shape fed by different font
 * metrics, so the geometry lives in one place and only the numbers differ.
 */
export function renderSlur(shape: SlurShape, options: RenderSlurOptions): string {
  return renderTaperedLens(
    {
      startX: shape.startX,
      endX: shape.endX,
      y: shape.y,
      side: shape.side,
      bulgeHeight: shape.bulgeHeight,
    },
    { color: options.color, midpointThickness: options.midpointThickness },
  );
}
