import type { TieShape } from '../geometry/tie.js';
import { renderTaperedLens } from './tapered-lens.js';

export interface RenderTieOptions {
  readonly color: string;
  /** Typically Phase 5's getEngravingDefault('tieMidpointThickness'). */
  readonly midpointThickness: number;
}

/**
 * Draws a tie: the shared tapered lens (`renderTaperedLens`) on the tie's own
 * shape. A beam, by contrast, is uniform thickness throughout, which is why
 * beam rendering is a plain stroked line/path instead of a lens.
 */
export function renderTie(shape: TieShape, options: RenderTieOptions): string {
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
