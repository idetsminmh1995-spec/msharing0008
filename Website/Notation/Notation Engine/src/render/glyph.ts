import type { InkOptions } from './ink.js';
import type { GlyphInfo } from '../glyphs/glyph-table.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { svgGlyphText, svgText } from './svg-primitives.js';

/** `fontFamily` is the MUSIC font (`config.fonts.musicFont`). */
export type DrawGlyphOptions = InkOptions;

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

/** `fontFamily` is the MUSIC font (`config.fonts.musicFont`). */
export interface GlyphAtPointOptions extends InkOptions {
  readonly x: number;
  /** Y-coordinate the glyph's own origin sits at -- usually the staff's bottom line plus a staff position. */
  readonly y: number;
}

/**
 * One SMuFL glyph, looked up by NAME and drawn at a point.
 *
 * A rest, a notehead, an accidental, a clef, a flag and an articulation
 * are the same operation with different names, and each used to spell out
 * its own lookup-then-draw -- four lines that differed only in the word
 * their error message used, so a glyph added later could say the wrong
 * thing or say nothing at all. `what` is the one thing a caller still
 * supplies: the name of the KIND, for a missing glyph's error.
 */
export function renderNamedGlyph(
  glyphName: string,
  what: string,
  options: GlyphAtPointOptions,
): string {
  return drawGlyph(requireGlyph(glyphName, what), options.x, options.y, options);
}

/** `fontFamily` is the MUSIC font, at TEXT size. */
export interface DrawTextScaledGlyphOptions extends InkOptions {
  /** Size in staff spaces, from `config.fonts.sizes.*` -- the size of the TEXT it sits beside. */
  readonly fontSize: number;
}

/**
 * One SMuFL glyph drawn at TEXT scale, beside prose.
 *
 * SMuFL's `csym*` and `lyrics*` glyphs are designed to sit beside ordinary
 * text at the text's own size -- `csymDiminished`'s circle is 0.47 staff
 * spaces across at text scale, and 1.9 at the 4x scoring scale, which is
 * taller than the gap between two staff lines next to a 1.8-space letter.
 * So a chord symbol's quality mark and a lyric hyphen need the second
 * door, and only they do.
 *
 * The size is a staff-space measurement like every other size in the
 * engine, so `fonts.sizes.chordSymbol` sizes both the letters and the
 * glyphs beside them without a second number.
 */
export function drawTextScaledGlyph(
  glyph: GlyphInfo,
  x: number,
  y: number,
  options: DrawTextScaledGlyphOptions,
): string {
  return svgText(x, y, glyph.char, {
    'font-family': options.fontFamily,
    'font-size': options.fontSize,
    fill: options.color,
  });
}
