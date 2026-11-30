import type { MixedInkOptions } from './ink.js';
import { estimateTextWidth } from '../geometry/text-metrics.js';
import { metronomeTempoText } from '../geometry/metronome.js';
import { renderText } from './text.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import type { GlyphSource } from '../config/config.js';
import { renderNamedGlyph } from './glyph.js';
import { originalGlyph } from '../glyphs/original/index.js';

export interface RenderMetronomeMarkOptions extends MixedInkOptions {
  readonly x: number;
  /** The shared baseline. The note glyph straddles it (its notehead sits half above, half below) and the "= 120" sits ON it, exactly as a music symbol embedded in a line of text does. */
  readonly y: number;
  /** A small horizontal gap inserted after the note glyph (and its dot, if any), before the "=" -- real engraving leaves visible space here rather than crowding the two together. */
  readonly noteToEqualsGap: number;
  /** The resolved style table; the dot's own gap comes from it. */
  readonly style?: ResolvedStyle;
}

/** Bravura's published font advance; ink bounds are not used as cursor movement. */
function glyphAdvanceWidth(glyphName: string, glyphSource?: GlyphSource): number {
  const own = glyphSource === 'original' ? originalGlyph(glyphName) : undefined;
  if (own !== undefined && own.status === 'implemented') return own.advanceWidth;
  const glyph = requireGlyph(glyphName, 'metronome mark component');
  if (glyph.advanceWidth === undefined) {
    throw new Error(
      `No Bravura advance width is available for metronome mark component "${glyphName}"`,
    );
  }
  return glyph.advanceWidth;
}

/**
/**
 * Between the note glyph and its augmentation dot.
 *
 * The house `dotNoteDistance` (0.5sp) is measured from a NOTEHEAD, and
 * a metNote glyph is wider than its notehead -- the stem is inside
 * the same glyph, at its right-hand edge. So the dot is already past the
 * notehead by the time the glyph ends; this is just enough space to keep
 * it off the stem.
 */
/**
 * The full metronome mark's total rendered width -- note glyph (+dot, if
 * any), the gap, then the "= 120" text. Exposed so a caller (Phase
 * 43/44's measure-width computation) can make the measure holding a
 * tempo mark wide enough for it, which the notes' own widths alone don't
 * guarantee: a narrow pickup measure with only a rest is otherwise not
 * wide enough to hold "quarter = 120" without the mark overrunning into
 * the next measure or a following barline.
 *
 * The text half is an ESTIMATE (`estimateTextWidth`) -- there is no font
 * to measure here -- and a deliberately generous one, since reserving a
 * little too much room is invisible and reserving too little is a
 * collision. Nothing is POSITIONED from it: see `renderMetronomeMark`.
 */
export function metronomeMarkWidth(
  noteGlyphName: string,
  dotGlyphName: string | undefined,
  beatsPerMinute: number,
  fontSize: number,
  noteToEqualsGap: number,
  style: ResolvedStyle = ENGRAVING_STYLE,
): number {
  let width = glyphAdvanceWidth(noteGlyphName);
  if (dotGlyphName !== undefined) {
    width += style.metronome.dotGap + glyphAdvanceWidth(dotGlyphName);
  }
  width += noteToEqualsGap;
  width += estimateTextWidth(metronomeTempoText(beatsPerMinute), fontSize);
  return width;
}

/**
 * Draws a full metronome mark: the note glyph (plus an augmentation dot
 * for a dotted beat unit) from the music font, then "= 120" as ordinary
 * text, all on one shared baseline.
 *
 * The number is ONE `<text>` element, not a digit per element. That is
 * the whole point of setting it in a text font: the font spaces its own
 * digits, so "= 115" cannot come out with its digits touching the way it
 * did while this was assembled out of SMuFL `fingering` glyphs advanced
 * by their ink widths (see `metronomeTempoText`).
 */
export function renderMetronomeMark(
  noteGlyphName: string,
  dotGlyphName: string | undefined,
  beatsPerMinute: number,
  options: RenderMetronomeMarkOptions,
): string {
  const style = options.style ?? ENGRAVING_STYLE;
  // Between the note glyph and its augmentation dot. The house
  // `dotNoteDistance` is measured from a NOTEHEAD, and a metNote glyph is
  // wider than its notehead -- the stem is inside the same glyph, at its
  // right-hand edge -- so this is just enough space to keep the dot off
  // the stem.
  const dotGap = style.metronome.dotGap;
  const parts: string[] = [];
  let cursorX = options.x;

  parts.push(glyphAt(noteGlyphName, cursorX, options));
  cursorX += glyphAdvanceWidth(noteGlyphName, options.glyphSource);

  if (dotGlyphName !== undefined) {
    cursorX += dotGap;
    parts.push(glyphAt(dotGlyphName, cursorX, options));
    cursorX += glyphAdvanceWidth(dotGlyphName, options.glyphSource);
  }

  cursorX += options.noteToEqualsGap;
  parts.push(
    // The house Tempo text style is bold: a tempo mark reads as an
    // instruction to the player rather than as part of the music.
    renderText(metronomeTempoText(beatsPerMinute), cursorX, options.y, {
      color: options.color,
      fontFamily: options.textFont,
      fontSize: options.fontSize,
      bold: true,
    }),
  );

  return parts.join('\n');
}

/** One named metronome glyph on the mark's shared baseline. */
function glyphAt(name: string, x: number, options: RenderMetronomeMarkOptions): string {
  return renderNamedGlyph(name, 'metronome mark component', {
    x,
    y: options.y,
    fontFamily: options.musicFont,
    color: options.color,
    glyphSource: options.glyphSource,
  });
}
