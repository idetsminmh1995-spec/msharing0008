import { renderNamedGlyph, type GlyphAtPointOptions } from './glyph.js';

export type RenderMarkOptions = GlyphAtPointOptions;

/** Draws any single glyph-based mark (an articulation or ornament) at the given position -- both are just "one glyph near a note," differing only in which geometry function chose the glyph name and position. */
export function renderMark(glyphName: string, options: RenderMarkOptions): string {
  return renderNamedGlyph(glyphName, 'mark', options);
}
