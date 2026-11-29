import { glyphInkWidth } from '../geometry/glyph-metrics.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { renderNamedGlyph, type GlyphAtPointOptions } from './glyph.js';

/** Real width (staff-space units) of a notehead glyph, from its Bravura bounding box -- e.g. for Phase 14's ledger lines or a future Phase 16's stem attachment. */
export function noteheadWidth(glyphName: string): number {
  requireGlyph(glyphName, 'notehead');
  return glyphInkWidth(glyphName);
}

export type RenderNoteheadOptions = GlyphAtPointOptions;

/** Draws one notehead glyph at the given position. */
export function renderNotehead(glyphName: string, options: RenderNoteheadOptions): string {
  return renderNamedGlyph(glyphName, 'notehead', options);
}
