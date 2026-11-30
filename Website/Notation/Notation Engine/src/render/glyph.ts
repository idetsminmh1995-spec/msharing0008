import type { InkOptions } from './ink.js';
import type { GlyphInfo } from '../glyphs/glyph-table.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { originalGlyph, renderOriginalGlyphSvg } from '../glyphs/original/index.js';
import { SMUFL_STAFF_SPACES_PER_EM, svgGlyphText, svgText } from './svg-primitives.js';

/** Which artwork a glyph was actually drawn from, reported to a recorder. */
export type GlyphUse = 'original' | 'font';

let recorder: ((glyphName: string, used: GlyphUse) => void) | undefined;

/**
 * Watches what the engine draws, and from where.
 *
 * The coverage report (W.7) is the reason this exists: which of the glyphs
 * a score asks for are drawn from this engine's own artwork, and which
 * still fall through to the font. A recorder is how you answer that by
 * rendering real music rather than by guessing from a source scan.
 */
export function setGlyphUseRecorder(
  next: ((glyphName: string, used: GlyphUse) => void) | undefined,
): void {
  recorder = next;
}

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
  if (options.glyphSource === 'original') {
    const original = originalGlyph(glyph.name);
    if (original !== undefined && original.status === 'implemented') {
      // One staff space is one unit in the original system, which is the
      // unit this whole renderer already works in -- so the glyph needs no
      // scaling, and a score drawn from geometry lines up with a score
      // drawn from the font.
      const drawn = renderOriginalGlyphSvg(original.id, { x, y, size: 1, ink: options.color });
      if (drawn !== undefined) {
        recorder?.(glyph.name, 'original');
        return drawn;
      }
    }
  }
  recorder?.(glyph.name, 'font');
  return svgGlyphText(x, y, glyph.char, options.fontFamily, { fill: options.color });
}

/** `fontFamily` is the MUSIC font (`config.fonts.musicFont`). */
export interface GlyphAtPointOptions extends InkOptions {
  readonly x: number;
  /** Y-coordinate the glyph's own origin sits at -- usually the staff's bottom line plus a staff position. */
  readonly y: number;
  /**
   * Glyph size relative to a full-size glyph. Absent (or 1) draws at the
   * font's own staff-space size, so every existing call site is unchanged.
   */
  readonly scale?: number;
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
  const glyph = requireGlyph(glyphName, what);
  const scale = options.scale;
  if (scale === undefined || scale === 1) {
    return drawGlyph(glyph, options.x, options.y, options);
  }
  // A reduced-size glyph is the same artwork at a smaller size, not a
  // different drawing -- so it takes the same door. Returning the font here
  // meant a cue-size notehead or a grace-note accidental quietly came from
  // the font in `original` mode, and the recorder never heard about it.
  if (options.glyphSource === 'original') {
    const original = originalGlyph(glyph.name);
    if (original !== undefined && original.status === 'implemented') {
      const drawn = renderOriginalGlyphSvg(original.id, {
        x: options.x,
        y: options.y,
        size: scale,
        ink: options.color,
      });
      if (drawn !== undefined) {
        recorder?.(glyph.name, 'original');
        return drawn;
      }
    }
  }
  recorder?.(glyph.name, 'font');
  return svgGlyphText(options.x, options.y, glyph.char, options.fontFamily, {
    fill: options.color,
    'font-size': SMUFL_STAFF_SPACES_PER_EM * scale,
  });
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
  // SMuFL's text-scale glyphs are the same drawings at an em one quarter
  // the scoring size, so the original artwork is drawn at the same ratio
  // (`size` is staff spaces per staff space).
  if (options.glyphSource === 'original') {
    const original = originalGlyph(glyph.name);
    if (original !== undefined && original.status === 'implemented') {
      const drawn = renderOriginalGlyphSvg(original.id, {
        x,
        y,
        size: options.fontSize / SMUFL_STAFF_SPACES_PER_EM,
        ink: options.color,
      });
      if (drawn !== undefined) {
        recorder?.(glyph.name, 'original');
        return drawn;
      }
    }
  }
  recorder?.(glyph.name, 'font');
  return svgText(x, y, glyph.char, {
    'font-family': options.fontFamily,
    'font-size': options.fontSize,
    fill: options.color,
  });
}
