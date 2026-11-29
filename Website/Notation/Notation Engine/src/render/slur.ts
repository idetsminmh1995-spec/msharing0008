import type { SlurShape } from '../geometry/slur.js';
import { renderTaperedLens, type RenderTaperedLensOptions } from './tapered-lens.js';

export type RenderSlurOptions = RenderTaperedLensOptions;

/**
 * Draws a slur. The shape is the engine's one tapered lens -- the same
 * curve a tie is drawn with -- because a slur and a tie differ in what
 * they MEAN, not in what they look like.
 */
export function renderSlur(shape: SlurShape, options: RenderSlurOptions): string {
  return renderTaperedLens(shape, options);
}
