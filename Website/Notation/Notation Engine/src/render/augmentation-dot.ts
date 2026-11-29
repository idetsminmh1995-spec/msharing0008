import type { InkOptions } from './ink.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { augmentationDotGlyphName, type DotPlacement } from '../geometry/augmentation-dot.js';
import { drawGlyph } from './glyph.js';
import { svgGroup, svgNumber, SMUFL_STAFF_SPACES_PER_EM } from './svg-primitives.js';

export interface RenderDotsOptions extends InkOptions {
  /** The staff's bottom line, which a `DotPlacement.position` is measured from. */
  readonly staffBottomY: number;
  /**
   * `note.dotMag`, the size every dot is drawn at relative to the font's
   * own. 1 -- the house value -- draws the glyph untouched, so the common
   * case pays for no wrapper at all.
   */
  readonly size?: number;
}

/** Draws one note's (or chord's, or rest's) augmentation dots. */
export function renderAugmentationDots(
  placements: readonly DotPlacement[],
  options: RenderDotsOptions,
): string {
  if (placements.length === 0) return '';
  const glyph = requireGlyph(augmentationDotGlyphName(), 'augmentation dot');
  const size = options.size ?? 1;
  if (size === 1) {
    return placements
      .map((p) => drawGlyph(glyph, p.x, options.staffBottomY + p.position, options))
      .join('\n');
  }
  // Scaling happens about the dot's own INK CENTRE, not the glyph origin:
  // a smaller dot must sit where the full-size one did, and a glyph's
  // origin is its left/top bearing, which a bare `scale()` would leave
  // visibly off-centre.
  const box = glyph.bBox ?? { bBoxSW: [0, 0], bBoxNE: [0, 0] };
  const [swX, swY] = box.bBoxSW;
  const [neX, neY] = box.bBoxNE;
  const centreX = ((swX + neX) / 2) * SMUFL_STAFF_SPACES_PER_EM;
  const centreY = ((swY + neY) / 2) * SMUFL_STAFF_SPACES_PER_EM;
  return placements
    .map((p) => {
      const x = p.x + centreX;
      const y = options.staffBottomY + p.position - centreY;
      // The dot keeps its own x/y; the group scales about the ink centre
      // and maps it back, so a shrunken dot occupies the same spot.
      return svgGroup([drawGlyph(glyph, p.x, options.staffBottomY + p.position, options)], {
        transform:
          `translate(${svgNumber(x)} ${svgNumber(y)}) scale(${svgNumber(size)}) ` +
          `translate(${svgNumber(-x)} ${svgNumber(-y)})`,
      });
    })
    .join('\n');
}
