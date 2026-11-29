import {
  charAdvance,
  denominatorText,
  glyphForTimeSigChar,
  numeratorText,
  textWidth,
  type TimeSignature,
} from '../geometry/time-signature.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import { svgGlyphText } from './svg-primitives.js';

/** Draws a display string left to right using each glyph's Bravura advance width. Returns markup only -- see textWidth() for total horizontal advance. */
function renderDigitString(
  text: string,
  x: number,
  y: number,
  fontFamily: string,
  color: string,
): string {
  const parts: string[] = [];
  let cursor = x;
  for (const ch of text) {
    const glyph = glyphForTimeSigChar(ch);
    parts.push(svgGlyphText(cursor, y, glyph.char, fontFamily, { fill: color }));
    cursor += charAdvance(ch);
  }
  return parts.join('\n');
}

export interface RenderTimeSignatureOptions {
  /** X position the (wider of the two, horizontally centered) numerator/denominator block starts at. */
  readonly x: number;
  /** Y-coordinate of the staff's bottom line (Phase 9/10 convention). */
  readonly staffBottomY: number;
  readonly color: string;
  readonly fontFamily: string;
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

  if (sig.symbol === 'common' || sig.symbol === 'cut') {
    const glyphName = sig.symbol === 'common' ? 'timeSigCommon' : 'timeSigCutCommon';
    const glyph = requireGlyph(glyphName, `time signature symbol "${sig.symbol}"`);
    return svgGlyphText(
      x,
      staffBottomY + ENGRAVING_STYLE.timeSignature.symbolBaseline,
      glyph.char,
      fontFamily,
      { fill: color },
    );
  }

  const numText = numeratorText(sig);
  const denText = denominatorText(sig);
  const numWidth = textWidth(numText);
  const denWidth = textWidth(denText);
  const blockWidth = Math.max(numWidth, denWidth);

  const numX = x + (blockWidth - numWidth) / 2;
  const denX = x + (blockWidth - denWidth) / 2;

  const { numeratorBaseline, denominatorBaseline } = ENGRAVING_STYLE.timeSignature;
  const numerator = renderDigitString(
    numText,
    numX,
    staffBottomY + numeratorBaseline,
    fontFamily,
    color,
  );
  const denominator = renderDigitString(
    denText,
    denX,
    staffBottomY + denominatorBaseline,
    fontFamily,
    color,
  );
  return `${numerator}\n${denominator}`;
}
