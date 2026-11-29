import type { TieShape } from '../geometry/tie.js';
import { renderTaperedLens, type RenderTaperedLensOptions } from './tapered-lens.js';

export type RenderTieOptions = RenderTaperedLensOptions;

/**
 * Draws a tie. The shape is the engine's one tapered lens -- the same
 * curve a slur is drawn with -- because a tie and a slur differ in what
 * they MEAN, not in what they look like.
 */
export function renderTie(shape: TieShape, options: RenderTieOptions): string {
  return renderTaperedLens(shape, options);
}
