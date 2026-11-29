import type { InkOptions } from './ink.js';
import type { BraceShape, BracketShape } from '../geometry/system.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { glyphInkHeight } from '../geometry/glyph-metrics.js';
import { drawGlyph } from './glyph.js';
import { svgNumber, svgPath } from './svg-primitives.js';

export type RenderBraceOptions = InkOptions;

/**
 * Draws the real SMuFL `brace` glyph, vertically scaled (via an SVG
 * transform) to span exactly the height between the top and bottom
 * staves it connects -- Bravura's own brace glyph is drawn at a nominal
 * height, so a plain unscaled draw would only be correct for one
 * specific staff separation.
 */
export function renderBrace(shape: BraceShape, options: RenderBraceOptions): string {
  const glyph = requireGlyph('brace', 'brace');
  const nominalHeight = glyphInkHeight('brace') || 1;
  const targetHeight = shape.bottomY - shape.topY;
  const scaleY = nominalHeight !== 0 ? targetHeight / nominalHeight : 1;

  // Anchored at the BOTTOM, not the top. Bravura's brace sits entirely
  // ABOVE its own origin (bBoxSW y = 0, bBoxNE y = 3.988), so a glyph
  // drawn at `topY` runs UPWARD from there and the brace lands above the
  // system instead of beside it -- amplified by `scaleY`, which on a
  // grand staff put it a dozen staff spaces clear of the music, and in
  // page mode dropped each system's brace onto the PREVIOUS page. Found
  // by Phase 52, reading back an exported PDF of a real piano score.
  const inner = drawGlyph(glyph, 0, 0, options);
  return `<g transform="translate(${shape.x} ${shape.bottomY}) scale(1 ${scaleY})">${inner}</g>`;
}

export interface RenderSystemBracketOptions {
  readonly color: string;
}

/**
 * Draws a `<part-group>` bracket: a vertical spine with a hook at each
 * end, both hooks the same length and pointing at the music -- the shape
 * every orchestral score uses down the left edge of a family of parts.
 *
 * A `line` group asks for `hook: 0`, which yields a plain vertical line:
 * the same function, one number different, rather than a second renderer
 * that would have to keep its own idea of the bracket's thickness.
 */
export function renderSystemBracket(
  shape: BracketShape,
  options: RenderSystemBracketOptions,
): string {
  const n = svgNumber;
  const d =
    shape.hook > 0
      ? `M ${n(shape.x + shape.hook)} ${n(shape.topY)} L ${n(shape.x)} ${n(shape.topY)} ` +
        `L ${n(shape.x)} ${n(shape.bottomY)} L ${n(shape.x + shape.hook)} ${n(shape.bottomY)}`
      : `M ${n(shape.x)} ${n(shape.topY)} L ${n(shape.x)} ${n(shape.bottomY)}`;
  return svgPath(d, {
    fill: 'none',
    stroke: options.color,
    'stroke-width': n(shape.thickness),
    'stroke-linejoin': 'miter',
  });
}
