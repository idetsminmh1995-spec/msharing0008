import { requireGlyph } from '../glyphs/glyph-table.js';
import { augmentationDotGlyphName, type DotPlacement } from '../geometry/augmentation-dot.js';
import { drawGlyph } from './glyph.js';

export interface RenderDotsOptions {
  /** The staff's bottom line, which a `DotPlacement.position` is measured from. */
  readonly staffBottomY: number;
  readonly color: string;
  readonly fontFamily: string;
}

/** Draws one note's (or chord's, or rest's) augmentation dots. */
export function renderAugmentationDots(
  placements: readonly DotPlacement[],
  options: RenderDotsOptions,
): string {
  if (placements.length === 0) return '';
  const glyph = requireGlyph(augmentationDotGlyphName(), 'augmentation dot');
  return placements
    .map((p) => drawGlyph(glyph, p.x, options.staffBottomY + p.position, options))
    .join('\n');
}
