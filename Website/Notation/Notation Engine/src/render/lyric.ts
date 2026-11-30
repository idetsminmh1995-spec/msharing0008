import type { InkOptions } from './ink.js';
import type { ExtenderLineShape, LyricRenderItem } from '../geometry/lyric.js';
import { lyricElisionGlyphName, lyricHyphenGlyphName } from '../geometry/lyric.js';
import { getGlyph } from '../glyphs/glyph-table.js';
import { svgGroup, svgLine } from './svg-primitives.js';
import { renderText } from './text.js';
import { drawTextScaledGlyph } from './glyph.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';
import { strokeAttributes, type LineInkOptions } from './stroke.js';

export type RenderExtenderLineOptions = LineInkOptions;

/** Draws a melisma extender line as a plain horizontal segment. */
export function renderExtenderLine(
  shape: ExtenderLineShape,
  options: RenderExtenderLineOptions,
): string {
  return svgLine(shape.startX, shape.y, shape.endX, shape.y, strokeAttributes(options));
}

/**
 * How far above the text baseline a hyphen is raised, as a fraction of the
 * text size.
 *
 * Bravura's only lyric hyphen is `lyricsHyphenBaseline`, whose own bounding
 * box straddles the baseline (+0.14 to -0.136 staff spaces) -- drawn as-is
 * it reads as an underscore under the word rather than as the short dash
 * between two syllables that every songbook prints. Raising it to roughly
 * half the x-height puts it where a reader expects, which is the
 * conventional placement for the same glyph.
 */

/** `fontFamily` is `config.fonts.lyricFont` -- the words themselves. */
export interface RenderLyricRowOptions extends InkOptions {
  /** `config.fonts.sizes.lyric`, in staff spaces. */
  readonly fontSize: number;
  /** The SMuFL font the hyphen and elision glyphs come from. */
  readonly musicFont: string;
  /** Advance of the hyphen glyph at `fontSize` (see `chordSymbolLayout`'s own scaling note). */
  readonly hyphenWidth: number;
  /** Advance of the elision glyph at `fontSize`. */
  readonly elisionWidth: number;
  /** `lyricLineThickness` from the font -- the melisma extender's stroke width. */
  readonly extenderLineThickness: number;
  /** The resolved style table; the hyphen's rise and the extender's drop come from it. */
  readonly style?: ResolvedStyle;
}

/**
 * Draws one verse's row of lyric items at `y`, which is the row's text
 * BASELINE: syllables, their hyphens and elisions, and any extender
 * lines.
 *
 * The punctuation is drawn at the same baseline as the words because
 * SMuFL registers `lyricsHyphenBaseline` on the baseline by design --
 * that is what the `...Baseline` suffix in its own name means. The
 * extender line sits slightly below the baseline instead, where a
 * melisma line belongs, so it does not run through the letters.
 */
export function renderLyricRow(
  items: readonly LyricRenderItem[],
  y: number,
  options: RenderLyricRowOptions,
): string {
  const style = options.style ?? ENGRAVING_STYLE;
  const hyphen = getGlyph(lyricHyphenGlyphName());
  const elision = getGlyph(lyricElisionGlyphName());
  const children: string[] = [];
  for (const item of items) {
    switch (item.kind) {
      case 'syllable':
        children.push(
          renderText(item.text, item.x, y, {
            fontFamily: options.fontFamily,
            fontSize: options.fontSize,
            color: options.color,
            anchor: 'middle',
          }),
        );
        break;
      case 'hyphen':
        if (hyphen !== undefined) {
          children.push(
            drawTextScaledGlyph(
              hyphen,
              item.x - options.hyphenWidth / 2,
              y - options.fontSize * style.lyric.hyphenRise,
              {
                fontFamily: options.musicFont,
                fontSize: options.fontSize,
                color: options.color,
                glyphSource: options.glyphSource,
              },
            ),
          );
        }
        break;
      case 'elision':
        if (elision !== undefined) {
          children.push(
            drawTextScaledGlyph(elision, item.x - options.elisionWidth / 2, y, {
              fontFamily: options.musicFont,
              fontSize: options.fontSize,
              color: options.color,
              glyphSource: options.glyphSource,
            }),
          );
        }
        break;
      case 'extender':
        children.push(
          renderExtenderLine(
            {
              startX: item.startX,
              endX: item.endX,
              y: y + options.fontSize * style.lyric.extenderDrop,
            },
            { thickness: options.extenderLineThickness, color: options.color },
          ),
        );
        break;
    }
  }
  return svgGroup(children, { 'data-lyric-row': 'true' });
}
