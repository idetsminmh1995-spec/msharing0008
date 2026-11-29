import { getGlyph } from '../glyphs/glyph-table.js';
import { augmentationDotGlyphName, type DotPlacement } from '../geometry/augmentation-dot.js';
import { SMUFL_STAFF_SPACES_PER_EM, svgGlyphText, svgGroup, svgNumber } from './svg-primitives.js';

export interface RenderDotsOptions {
  /** The staff's bottom line, which a `DotPlacement.position` is measured from. */
  readonly staffBottomY: number;
  readonly color: string;
  readonly fontFamily: string;
  /**
   * `note.dotMag`: the dot's own size as a multiplier on full size -- 1 draws
   * the font's dot, and a smaller value draws a smaller dot in the same place.
   */
  readonly size?: number;
}

/**
 * Draws one note's (or chord's, or rest's) augmentation dots.
 *
 * A size other than 1 scales each dot about the INK's own centre rather than
 * about the text origin: the dot's ink does not begin at its origin, so
 * scaling about the origin would slide a shrunken dot up and left of the dot
 * the reader expects, out of line with the dots beside it.
 */
export function renderAugmentationDots(
  placements: readonly DotPlacement[],
  options: RenderDotsOptions,
): string {
  if (placements.length === 0) return '';
  const glyph = getGlyph(augmentationDotGlyphName());
  if (glyph === undefined) {
    throw new Error('No glyph found for the augmentation dot.');
  }
  const size = options.size ?? 1;
  // Glyph boxes are in ems with Y upwards; the text draws one em per
  // SMUFL_STAFF_SPACES_PER_EM staff spaces, and SVG's Y grows down.
  const em = SMUFL_STAFF_SPACES_PER_EM;
  const [boxSwX, boxSwY] = glyph.bBox?.bBoxSW ?? [0, 0];
  const [boxNeX, boxNeY] = glyph.bBox?.bBoxNE ?? [0, 0];
  const centreDX = ((boxSwX + boxNeX) / 2) * em;
  const centreDY = -((boxSwY + boxNeY) / 2) * em;

  return placements
    .map((p) => {
      const y = options.staffBottomY + p.position;
      const text = svgGlyphText(p.x, y, glyph.char, options.fontFamily, {
        fill: options.color,
      });
      if (size === 1) return text;
      const cx = p.x + centreDX;
      const cy = y + centreDY;
      const transform =
        `translate(${svgNumber(cx)} ${svgNumber(cy)}) scale(${svgNumber(size)}) ` +
        `translate(${svgNumber(-cx)} ${svgNumber(-cy)})`;
      return svgGroup([text], { transform });
    })
    .join('\n');
}
