import { getGlyph } from '../glyphs/glyph-table.js';
import { SMUFL_STAFF_SPACES_PER_EM, svgGlyphText } from './svg-primitives.js';

export interface RenderMarkOptions {
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly fontFamily: string;
  /**
   * Glyph size relative to a full-size mark. Absent (or 1) draws at the
   * font's own staff-space size, so every existing call site is unchanged.
   */
  readonly scale?: number;
}

/** Draws any single glyph-based mark (an articulation or ornament) at the given position -- both are just "one glyph near a note," differing only in which geometry function chose the glyph name and position. */
export function renderMark(glyphName: string, options: RenderMarkOptions): string {
  const glyph = getGlyph(glyphName);
  if (glyph === undefined) {
    throw new Error(`No glyph found for mark "${glyphName}"`);
  }
  const attrs =
    options.scale === undefined || options.scale === 1
      ? { fill: options.color }
      : { fill: options.color, 'font-size': SMUFL_STAFF_SPACES_PER_EM * options.scale };
  return svgGlyphText(options.x, options.y, glyph.char, options.fontFamily, attrs);
}
