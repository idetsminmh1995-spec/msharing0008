import { requireGlyph } from '../glyphs/glyph-table.js';
import { drawGlyph } from './glyph.js';

export interface RenderAccidentalOptions {
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly fontFamily: string;
}

/** Draws one accidental glyph (from geometry's accidentalGlyphName) at the given position. */
export function renderAccidental(glyphName: string, options: RenderAccidentalOptions): string {
  const glyph = requireGlyph(glyphName, 'accidental');
  return drawGlyph(glyph, options.x, options.y, options);
}
