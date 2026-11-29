import { renderNamedGlyph, type GlyphAtPointOptions } from './glyph.js';

export type RenderAccidentalOptions = GlyphAtPointOptions;

/** Draws one accidental glyph (from geometry's accidentalGlyphName) at the given position. */
export function renderAccidental(glyphName: string, options: RenderAccidentalOptions): string {
  return renderNamedGlyph(glyphName, 'accidental', options);
}
