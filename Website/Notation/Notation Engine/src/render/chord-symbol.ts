import type { MixedInkOptions } from './ink.js';
import type { ChordSymbolLayout } from '../geometry/chord-symbol.js';
import { getGlyph } from '../glyphs/glyph-table.js';
import { svgGroup } from './svg-primitives.js';
import { renderText } from './text.js';
import { drawTextScaledGlyph } from './glyph.js';

/** A chord symbol is letters and glyphs on one baseline -- see `MixedInkOptions`. */
export type RenderChordSymbolOptions = MixedInkOptions;

/**
 * Draws one assembled chord symbol, left to right, starting at `x`.
 *
 * `x` is the symbol's LEFT edge, not its centre: `chordSymbolLayout`
 * reports a total width, so a caller that wants the symbol centred over
 * a beat subtracts half of it once, here, rather than every part
 * carrying a different anchor.
 *
 * A glyph whose name the font does not have is skipped rather than
 * thrown on -- `chordSymbolLayout` only ever emits names from SMuFL's
 * own chord-symbol set, but a substituted font may not carry all of
 * them, and §7's rule is that a missing glyph is a normal case, not a
 * crash.
 */
export function renderChordSymbol(
  layout: ChordSymbolLayout,
  x: number,
  y: number,
  options: RenderChordSymbolOptions,
): string {
  const children: string[] = [];
  let cursor = x;
  for (const part of layout.parts) {
    if (part.kind === 'text') {
      children.push(
        renderText(part.text, cursor, y, {
          fontFamily: options.textFont,
          fontSize: options.fontSize,
          color: options.color,
        }),
      );
    } else {
      const glyph = getGlyph(part.glyphName);
      if (glyph !== undefined) {
        children.push(
          drawTextScaledGlyph(glyph, cursor, y, {
            fontFamily: options.musicFont,
            fontSize: options.fontSize,
            color: options.color,
            glyphSource: options.glyphSource,
          }),
        );
      }
    }
    cursor += part.advance;
  }
  return svgGroup(children, { 'data-chord-symbol': 'true' });
}
