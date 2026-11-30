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

/**
 * The four facts that decide whether a measure's head redraws an item.
 *
 * A clef, a key and a time signature are each "the same as before" or
 * "changed" -- and the renderer asked that question in three separate
 * places, in three slightly different spellings. The layout's width pass
 * compared the part's own `clefSign`/`clefLine`; the drawing pass copied
 * that comparison; and the mid-system change finder compared per-staff
 * clefs AND the additive-meter display, which the other two did not. So
 * a `3+2+2` rewritten as `7` would redraw the time signature in the
 * middle of a bar and not at the head of one.
 */
export interface HeaderChangeState {
  readonly clefSign: string;
  readonly clefLine?: number | undefined;
  readonly fifths: number;
  readonly timeNumerator: number;
  readonly timeDenominator: number;
  /** `<time>`'s additive form ("3+2+2"), when the file wrote one. Part of the ink. */
  readonly timeNumeratorDisplay?: string | undefined;
  /** `<time symbol="common|cut">`. A C and a pair of digits are different ink. */
  readonly timeSymbol?: 'common' | 'cut' | undefined;
}

export interface HeaderChanges {
  readonly clefChanged: boolean;
  readonly keyChanged: boolean;
  readonly timeChanged: boolean;
}

/**
 * What changed between the previous measure's head and this one's.
 *
 * `previous === undefined` is the first measure of a part, where every
 * item is drawn because there is nothing before it to repeat.
 */
export function headerChangesBetween(
  previous: HeaderChangeState | undefined,
  current: HeaderChangeState,
): HeaderChanges {
  if (previous === undefined) return { clefChanged: true, keyChanged: true, timeChanged: true };
  return {
    clefChanged: previous.clefSign !== current.clefSign || previous.clefLine !== current.clefLine,
    keyChanged: previous.fifths !== current.fifths,
    timeChanged:
      previous.timeNumerator !== current.timeNumerator ||
      previous.timeDenominator !== current.timeDenominator ||
      previous.timeNumeratorDisplay !== current.timeNumeratorDisplay ||
      previous.timeSymbol !== current.timeSymbol,
  };
}

export interface MidSystemChangeInput {
  readonly clefChanged: boolean;
  /** Naturals cancelling the old key. They stand where a key signature would. */
  readonly naturalCount: number;
  readonly accidentalCount: number;
  readonly timeChanged: boolean;
}

export interface MidSystemChangeLayout {
  /** Each item's own x, from the change group's left edge. `undefined` means "not drawn". */
  readonly clefX: number | undefined;
  readonly naturalsX: number | undefined;
  readonly keySignatureX: number | undefined;
  readonly timeSignatureX: number | undefined;
  /** The group's own width, and the air it keeps from the note it precedes. */
  readonly width: number;
  readonly pad: number;
}

/**
 * The same head as `computeSystemHeader`, drawn in the middle of a bar
 * instead of at the start of one.
 *
 * It exists so the two cannot disagree. A clef change used to be written
 * `3` here and `2.5` there, and a key change `n + 0.5`, in the reserving
 * pass AND again in the drawing pass -- four literals for two sums. Now
 * one function answers both: the layout pass asks for `width + pad`, the
 * drawing pass asks where each item goes, and neither restates a number.
 */
export function computeMidSystemChange(input: MidSystemChangeInput): MidSystemChangeLayout {
  const { clefAdvance, keySignatureAdvance, keySignatureRightMargin, timeSignatureAdvance } =
    ENGRAVING_STYLE.header;
  let cursor = 0;

  const clefX = input.clefChanged ? cursor : undefined;
  if (clefX !== undefined) cursor += clefAdvance;

  const naturalsX = input.naturalCount > 0 ? cursor : undefined;
  if (naturalsX !== undefined) {
    cursor += input.naturalCount * keySignatureAdvance + keySignatureRightMargin;
  }

  const keySignatureX = input.accidentalCount > 0 ? cursor : undefined;
  if (keySignatureX !== undefined) {
    cursor += input.accidentalCount * keySignatureAdvance + keySignatureRightMargin;
  }

  const timeSignatureX = input.timeChanged ? cursor : undefined;
  if (timeSignatureX !== undefined) cursor += timeSignatureAdvance;

  return {
    clefX,
    naturalsX,
    keySignatureX,
    timeSignatureX,
    width: cursor,
    pad: ENGRAVING_STYLE.header.midSystemPad,
  };
}
