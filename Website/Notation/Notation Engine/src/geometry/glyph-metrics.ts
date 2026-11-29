import { getGlyph } from '../glyphs/glyph-table.js';

/**
 * A glyph's ink box, relative to its own origin, in staff spaces. Y is
 * this engine's own: `top` is the greater number because the font's
 * design space grows upward and the drawing space grows down.
 */
export interface GlyphInk {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

const EMPTY: GlyphInk = { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };

/**
 * A glyph's ink box, or an all-zero box for a name the font does not have.
 *
 * This is Bravura's own `bBox`, never the browser's idea of the glyph:
 * the engine must place ink identically whatever font a host loads, and
 * the metrics it trusts are the ones bundled with it (§"page layout and
 * music-font invariants").
 *
 * One function, because "how wide is this glyph" had four answers -- a
 * `noteheadWidth`, a `glyphWidthOf`, a `glyphInkBoundsX` and a fourth
 * inline subtraction in the chord-symbol advance -- and each one was a
 * chance to read the wrong corner of the box.
 */
export function glyphInk(glyphName: string): GlyphInk {
  const box = getGlyph(glyphName)?.bBox;
  if (box === undefined) return EMPTY;
  const [left, bottom] = box.bBoxSW;
  const [right, top] = box.bBoxNE;
  return { left, right, top, bottom, width: right - left, height: top - bottom };
}

/** A glyph's ink width. Zero for a name the font does not have. */
export function glyphInkWidth(glyphName: string): number {
  return glyphInk(glyphName).width;
}

/** A glyph's ink height. Zero for a name the font does not have. */
export function glyphInkHeight(glyphName: string): number {
  return glyphInk(glyphName).height;
}
