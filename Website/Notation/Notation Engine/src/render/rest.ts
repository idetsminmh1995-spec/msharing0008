import { renderNamedGlyph, type GlyphAtPointOptions } from './glyph.js';

export type RenderRestOptions = GlyphAtPointOptions;

/** Draws one rest glyph (from restGlyphName or multiMeasureRestGlyphName) at the given position. */
export function renderRest(glyphName: string, options: RenderRestOptions): string {
  return renderNamedGlyph(glyphName, 'rest', options);
}
