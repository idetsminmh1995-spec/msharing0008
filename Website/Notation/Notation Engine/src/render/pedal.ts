import type { PedalLineShape } from '../geometry/pedal.js';
import { spanHasWidth } from '../geometry/span.js';
import { svgLine } from './svg-primitives.js';
import { strokeAttributes } from './stroke.js';

export interface RenderPedalLineOptions {
  /** Stroke width, from `lineWidth()` -- so the file's `<line-width>` and `minStrokeWidth` both apply. */
  readonly thickness: number;
  readonly color: string;
}

/**
 * Draws the line between a Ped. and its star.
 *
 * The two glyphs themselves are SMuFL characters and are placed like any
 * other glyph by the renderer; this draws only the span between them,
 * which is the part with a shape of its own.
 */
export function renderPedalLine(shape: PedalLineShape, options: RenderPedalLineOptions): string {
  if (!spanHasWidth(shape)) return '';
  return svgLine(shape.startX, shape.y, shape.endX, shape.y, strokeAttributes(options));
}
