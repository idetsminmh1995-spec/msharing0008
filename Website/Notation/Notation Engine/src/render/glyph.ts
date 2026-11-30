import type { InkOptions } from './ink.js';
import type { GlyphInfo } from '../glyphs/glyph-table.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { originalGlyph, renderOriginalGlyphSvg } from '../glyphs/original/index.js';
import { SMUFL_STAFF_SPACES_PER_EM, svgGlyphText, svgText } from './svg-primitives.js';

/**
 * Which artwork a glyph was drawn from -- or that nothing was, because the
 * engine has no artwork for it and no longer has a font to borrow one from.
 */
export type GlyphUse = 'original' | 'font' | 'missing';

let recorder: ((glyphName: string, used: GlyphUse) => void) | undefined;

let missingReporter: ((glyphName: string, what: string) => void) | undefined;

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

/**
 * Hears about a glyph the engine could not draw, once per render.
 *
 * A render that quietly omits a mark is worse than one that says so: the
 * page looks finished. The render pass points this at its diagnostics, so
 * a score written in a notation the artwork does not carry yet reports
 * `GLYPH_NOT_DRAWN` instead of losing the mark without a word.
 */
export function setMissingGlyphReporter(
  next: ((glyphName: string, what: string) => void) | undefined,
): void {
  missingReporter = next;
}

/**
 * This engine's artwork for a glyph, at `size` staff spaces per staff
 * space -- or undefined when the glyph is not drawn yet.
 */
function drawFromArtwork(
  glyphName: string,
  x: number,
  y: number,
  size: number,
  ink: string,
): string | undefined {
  const glyph = originalGlyph(glyphName);
  if (glyph === undefined || glyph.status !== 'implemented') return undefined;
  return renderOriginalGlyphSvg(glyph.id, { x, y, size, ink });
}

/** `fontFamily` is the MUSIC font (`config.fonts.musicFont`). */
export type DrawGlyphOptions = InkOptions;

/**
 * One SMuFL glyph, drawn at a position.
 *
 * Every glyph in the engine goes through here or `renderNamedGlyph`. It is
 * deliberately thin -- the work is the artwork lookup and `svgGlyphText`'s
 * 4x font sizing -- but it makes the three things that are true of every
 * glyph true in one place instead of eighteen: the em is the music font's,
 * the ink is the caller's colour, and both sources are asked for the same
 * name.
 *
 * `glyphSource: 'original'` draws the artwork; anything else (including an
 * option object that names no source) draws the font, so a call site that
 * predates the switch keeps the output it always had. In artwork mode a
 * glyph the engine has not drawn is reported and left out -- never
 * substituted, because a wrong notehead on a page is worse than a mark the
 * caller can see is missing.
 */
export function drawGlyph(
  glyph: GlyphInfo,
  x: number,
  y: number,
  options: DrawGlyphOptions,
): string {
  if (options.glyphSource === 'original') {
    // One staff space is one unit in the original system, which is the unit
    // this whole renderer already works in -- so the glyph needs no
    // scaling, and a score drawn from geometry lines up with a score drawn
    // from a font.
    const drawn = drawFromArtwork(glyph.name, x, y, 1, options.color);
    if (drawn !== undefined) {
      recorder?.(glyph.name, 'original');
      return drawn;
    }
    recorder?.(glyph.name, 'missing');
    missingReporter?.(glyph.name, 'glyph');
    return '';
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
 * The two sources answer the same name, and the mode decides which one is
 * asked. Artwork mode does not consult a font table at all: a glyph this
 * engine draws is drawn whether or not a font claims it. Font mode asks
 * the active provider for the character, and that is the only mode where
 * a lookup can fail loudly (`requireGlyph`).
 *
 * `what` is the one thing a caller still supplies: the name of the KIND,
 * for the report a missing glyph produces.
 */
export function renderNamedGlyph(
  glyphName: string,
  what: string,
  options: GlyphAtPointOptions,
): string {
  const scale = options.scale ?? 1;
  if (options.glyphSource === 'original') {
    const drawn = drawFromArtwork(glyphName, options.x, options.y, scale, options.color);
    if (drawn !== undefined) {
      recorder?.(glyphName, 'original');
      return drawn;
    }
    recorder?.(glyphName, 'missing');
    missingReporter?.(glyphName, what);
    return '';
  }
  // A reduced-size glyph is the same artwork at a smaller size, not a
  // different drawing -- so it takes the same door, scaled.
  const glyph = requireGlyph(glyphName, what);
  recorder?.(glyphName, 'font');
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
  const size = options.fontSize / SMUFL_STAFF_SPACES_PER_EM;
  if (options.glyphSource === 'original') {
    const drawn = drawFromArtwork(glyph.name, x, y, size, options.color);
    if (drawn !== undefined) {
      recorder?.(glyph.name, 'original');
      return drawn;
    }
    recorder?.(glyph.name, 'missing');
    missingReporter?.(glyph.name, 'glyph');
    return '';
  }
  recorder?.(glyph.name, 'font');
  return svgText(x, y, glyph.char, {
    'font-family': options.fontFamily,
    'font-size': options.fontSize,
    fill: options.color,
  });
}
