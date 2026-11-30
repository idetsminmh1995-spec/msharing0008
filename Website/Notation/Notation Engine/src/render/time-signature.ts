import type { InkOptions } from './ink.js';
import {
  charAdvance,
  denominatorText,
  glyphForTimeSigChar,
  numeratorText,
  textWidth,
  type TimeSignature,
} from '../geometry/time-signature.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { originalGlyph } from '../glyphs/original/index.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';
import { drawGlyph } from './glyph.js';

/** Draws a display string left to right using each glyph's Bravura advance width. Returns markup only -- see textWidth() for total horizontal advance. */
function renderDigitString(text: string, x: number, y: number, options: InkOptions): string {
  const parts: string[] = [];
  let cursor = x;
  for (const ch of text) {
    const glyph = glyphForTimeSigChar(ch);
    parts.push(drawGlyph(glyph, cursor, y, options));
    // Our own digits advance by their own width, the font's by its own:
    // spacing and artwork have to agree, or a "12" draws its 2 under the 1.
    const own = options.glyphSource === 'original' ? originalGlyph(glyph.name) : undefined;
    cursor +=
      own !== undefined && own.status === 'implemented' ? own.advanceWidth : charAdvance(ch);
  }
  return parts.join('\n');
}

export interface RenderTimeSignatureOptions extends InkOptions {
  /** X position the (wider of the two, horizontally centered) numerator/denominator block starts at. */
  readonly x: number;
  /** Y-coordinate of the staff's bottom line (Phase 9/10 convention). */
  readonly staffBottomY: number;
  /** The caller's resolved style -- `timeSignature.*Baseline` are read from it. */
  readonly style?: ResolvedStyle;
}

/**
 * Draws a time signature: for a plain numeric signature, the numerator
 * centered on the upper half of the staff (y=-3, i.e. spanning the
 * middle line to the top line) and the denominator centered on the lower
 * half (y=-1, bottom line to middle line), with the narrower of the two
 * strings horizontally centered under/over the wider one. For a
 * 'common'/'cut' symbol, draws the single glyph vertically centered on
 * the whole staff (y=-2, the middle line) instead.
 */
export function renderTimeSignature(
  sig: TimeSignature,
  options: RenderTimeSignatureOptions,
): string {
  const { x, staffBottomY, color, fontFamily } = options;
  // The three baselines are style leaves, so the caller's table decides
  // where the digits sit -- a host that raised the numerator and got the
  // house position back would be reading a knob that does not exist.
  const { symbolBaseline, numeratorBaseline, denominatorBaseline } = (
    options.style ?? ENGRAVING_STYLE
  ).timeSignature;

  if (sig.symbol === 'common' || sig.symbol === 'cut') {
    const glyphName = sig.symbol === 'common' ? 'timeSigCommon' : 'timeSigCutCommon';
    const glyph = requireGlyph(glyphName, `time signature symbol "${sig.symbol}"`);
    return drawGlyph(glyph, x, staffBottomY + symbolBaseline, {
      fontFamily,
      color,
      glyphSource: options.glyphSource,
    });
  }

  const numText = numeratorText(sig);
  const denText = denominatorText(sig);
  const numWidth = textWidth(numText);
  const denWidth = textWidth(denText);
  const blockWidth = Math.max(numWidth, denWidth);

  const numX = x + (blockWidth - numWidth) / 2;
  const denX = x + (blockWidth - denWidth) / 2;

  const numerator = renderDigitString(numText, numX, staffBottomY + numeratorBaseline, {
    fontFamily,
    color,
    glyphSource: options.glyphSource,
  });
  const denominator = renderDigitString(denText, denX, staffBottomY + denominatorBaseline, {
    fontFamily,
    color,
    glyphSource: options.glyphSource,
  });
  return `${numerator}\n${denominator}`;
}
