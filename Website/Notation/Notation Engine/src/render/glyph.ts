import type { GlyphInfo } from '../glyphs/glyph-table.js';
import { svgGlyphText } from './svg-primitives.js';

export interface DrawGlyphOptions {
  /** The SMuFL font the glyph is drawn in -- `config.fonts.musicFont`. */
  readonly fontFamily: string;
  readonly color: string;
}

/**
 * One SMuFL glyph, drawn at a position.
 *
 * Every glyph in the engine goes through here. It is deliberately a thin
 * wrapper -- the work is `requireGlyph`'s lookup and `svgGlyphText`'s 4x
 * font sizing -- but it makes the three things that are true of every
 * glyph true in one place instead of eighteen: the em is the music
 * font's, the ink is the caller's colour, and the character comes from
 * the resolved `GlyphInfo` rather than from a bare string nobody checked.
 *
 * A notehead, a rest, a clef, a flag, a sharp, a brace, a tab digit and a
 * tremolo stroke are the same drawing operation with different names. They
 * used to be eighteen copies of it, which is how a change to the glyph
 * fill had to be made eighteen times.
 */
export function drawGlyph(
  glyph: GlyphInfo,
  x: number,
  y: number,
  options: DrawGlyphOptions,
): string {
  return svgGlyphText(x, y, glyph.char, options.fontFamily, { fill: options.color });
}
