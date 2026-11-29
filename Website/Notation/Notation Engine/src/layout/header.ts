import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';

/**
 * header.ts — the head of a system: which items stand there, where each
 * one goes, and how much room the whole head takes.
 *
 * A measure's left edge can hold up to three items, always in this order:
 * clef, key signature, time signature. Then the music starts. Two parts of
 * the renderer care, and they must agree to the last decimal:
 *
 *   - the LAYOUT, which reserves room so the first note does not begin
 *     under the clef and so a barline at the boundary is not touched;
 *   - the DRAWING, which puts each glyph at the x the layout reserved.
 *
 * They used to be two restatements of one sum -- `0.5 + barline + 3 +
 * (n + 0.5) + 2.5` on the reserving side, and a matching chain of
 * `cursorX += 3` / `+= n + 0.5` / `+= 2.5` literals on the drawing side.
 * A sum written twice is a sum with two chances to be wrong, and this one
 * has teeth: if the reserve shrinks, the first note lands under a clef.
 * This module is that sum, stated once.
 */
export interface SystemHeaderInput {
  /** Room a barline drawn at this measure's own left edge already takes. */
  readonly openingBarlineWidth: number;
  readonly drawsClef: boolean;
  readonly drawsKeySignature: boolean;
  /** Accidentals in the key signature — its width is a count, not a constant. */
  readonly keyAccidentalCount: number;
  readonly drawsTimeSignature: boolean;
}

export interface SystemHeaderLayout {
  /**
   * Each item's own x, measured from the measure's left edge. `undefined`
   * means this header does not draw that item, so a caller branches on
   * the layout's answer rather than re-deriving "does this start a system,
   * did the clef change" a second time -- and the second derivation is
   * exactly how a reserve and its ink come apart.
   */
  readonly clefX: number | undefined;
  readonly keySignatureX: number | undefined;
  readonly timeSignatureX: number | undefined;
  /** Where the first note may start: the width the layout reserves. */
  readonly width: number;
}

/**
 * The leading pad before a system's first item.
 *
 * It is `barlineSpacing.barNoteDistance`, the clear space a note needs
 * after a barline, because a clef stands exactly where that note would.
 */
export function headerLeadingPad(style: ResolvedStyle = ENGRAVING_STYLE): number {
  return style.barlineSpacing.barNoteDistance;
}

/** One system header's layout. */
export function computeSystemHeader(
  input: SystemHeaderInput,
  style: ResolvedStyle = ENGRAVING_STYLE,
): SystemHeaderLayout {
  const { clefAdvance, keySignatureAdvance, keySignatureRightMargin, timeSignatureAdvance } =
    style.header;
  let cursor = headerLeadingPad(style) + input.openingBarlineWidth;

  const clefX = input.drawsClef ? cursor : undefined;
  if (clefX !== undefined) cursor += clefAdvance;

  const keySignatureX = input.drawsKeySignature ? cursor : undefined;
  if (keySignatureX !== undefined) {
    cursor += input.keyAccidentalCount * keySignatureAdvance + keySignatureRightMargin;
  }

  const timeSignatureX = input.drawsTimeSignature ? cursor : undefined;
  if (timeSignatureX !== undefined) cursor += timeSignatureAdvance;

  return { clefX, keySignatureX, timeSignatureX, width: cursor };
}
