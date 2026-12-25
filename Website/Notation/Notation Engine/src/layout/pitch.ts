import type { Clef } from "../model.js";
import type { Pitch, PitchStep } from "../pitch.js";

const STEP_INDEX: Readonly<Record<PitchStep, number>> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const SHARP_ORDER: readonly PitchStep[] = ["F", "C", "G", "D", "A", "E", "B"];
const FLAT_ORDER: readonly PitchStep[] = ["B", "E", "A", "D", "G", "C", "F"];

export function diatonicIndex(value: Pitch): number {
  return value.octave * 7 + STEP_INDEX[value.step];
}

function clefBottomDiatonic(clef: Clef | undefined): number {
  const sign = clef?.sign ?? "G";
  const statedLine = clef?.line;
  // A percussion clef has no pitch meaning; its line only places the glyph.
  const line = sign === "percussion" ? 2 : statedLine !== undefined && statedLine > 0 ? statedLine : (sign === "F" ? 4 : sign === "C" ? 3 : 2);
  const reference = sign === "F" ? 3 * 7 + STEP_INDEX.F : sign === "C" ? 4 * 7 + STEP_INDEX.C : 4 * 7 + STEP_INDEX.G;
  return reference - 2 * (line - 1) + 7 * (clef?.octaveChange ?? 0);
}

/** A written position ignores the clef's 8/15 sign; only the sounding pitch uses it. */
function clefForWrittenPosition(clef: Clef | undefined): Clef | undefined {
  if (clef?.octaveChange === undefined || clef.octaveChange === 0) return clef;
  return { sign: clef.sign, ...(clef.line === undefined ? {} : { line: clef.line }) };
}

/** Vertical staff position in staff spaces above the bottom line. */
export function staffStep(value: Pitch, clef: Clef | undefined): number {
  return (diatonicIndex(value) - clefBottomDiatonic(clef)) * 0.5;
}

export function staffY(value: Pitch, clef: Clef | undefined, staffTop: number, staffHeight: number): number {
  const lineSpacing = staffHeight / 4;
  return staffTop + 4 * lineSpacing - staffStep(value, clef) * lineSpacing;
}

const PITCH_STEPS: readonly PitchStep[] = ["C", "D", "E", "F", "G", "A", "B"];

/** The written pitch at a staff-space position, for click-to-note entry. */
export function pitchAtStaffY(y: number, clef: Clef | undefined, staffTop: number, staffHeight: number, fifths = 0): Pitch {
  const lineSpacing = staffHeight > 0 ? staffHeight / 4 : 1;
  const steps = Math.round(((staffTop + 4 * lineSpacing - y) / lineSpacing) * 2);
  const diatonic = clefBottomDiatonic(clefForWrittenPosition(clef)) + steps;
  const octave = Math.floor(diatonic / 7);
  const step = PITCH_STEPS[((diatonic % 7) + 7) % 7]!;
  return { step, alter: keyAlterForStep(step, fifths), octave };
}

export function clefGlyph(clef: Clef | undefined, staffLines?: number): string | undefined {
  const octave = clef?.octaveChange ?? 0;
  switch (clef?.sign) {
    case "F":
      if (octave === -1) return "fClef8vb";
      if (octave === 1) return "fClef8va";
      if (octave === -2) return "fClef15mb";
      if (octave === 2) return "fClef15ma";
      return "fClef";
    case "C":
      return octave === -1 ? "cClef8vb" : "cClef";
    case "percussion": return "unpitchedPercussionClef1";
    case "TAB": return staffLines === 4 ? "4stringTabClef" : "6stringTabClef";
    case "none": return undefined;
    default:
      if (octave === -1) return "gClef8vb";
      if (octave === 1) return "gClef8va";
      if (octave === -2) return "gClef15mb";
      if (octave === 2) return "gClef15ma";
      return "gClef";
  }
}

export function keyAlterForStep(step: PitchStep, fifths: number): number {
  if (fifths > 0 && SHARP_ORDER.slice(0, Math.min(7, fifths)).includes(step)) return 1;
  if (fifths < 0 && FLAT_ORDER.slice(0, Math.min(7, -fifths)).includes(step)) return -1;
  return 0;
}

export interface KeySignatureGlyph {
  readonly glyphName: "accidentalSharp" | "accidentalFlat" | "accidentalNatural";
  readonly staffStep: number;
}

function keySignatureOrder(fifths: number): readonly PitchStep[] {
  return fifths >= 0 ? SHARP_ORDER : FLAT_ORDER;
}

export function keySignatureGlyphs(fifths: number, clef: Clef | undefined): readonly KeySignatureGlyph[] {
  if (clef?.sign === "percussion" || clef?.sign === "none") return [];
  const count = Math.min(7, Math.abs(fifths));
  const order = keySignatureOrder(fifths);
  const glyphName = fifths >= 0 ? "accidentalSharp" : "accidentalFlat";
  const sign = clef?.sign ?? "G";
  const octave = sign === "F" ? 3 : sign === "C" ? 4 : 5;
  const positionClef = clefForWrittenPosition(clef);
  return order.slice(0, count).map((step) => ({ glyphName, staffStep: staffStep({ step, alter: 0, octave }, positionClef) }));
}

/** Natural signs needed to cancel accidentals removed by a key-signature change. */
export function keySignatureCancellationGlyphs(previousFifths: number, nextFifths: number, clef: Clef | undefined): readonly KeySignatureGlyph[] {
  if (clef?.sign === "percussion" || clef?.sign === "none") return [];
  const count = Math.min(7, Math.abs(previousFifths));
  const previous = keySignatureOrder(previousFifths).slice(0, count);
  const sign = clef?.sign ?? "G";
  const octave = sign === "F" ? 3 : sign === "C" ? 4 : 5;
  const positionClef = clefForWrittenPosition(clef);
  return previous
    .filter((step) => keyAlterForStep(step, previousFifths) !== keyAlterForStep(step, nextFifths))
    .map((step) => ({ glyphName: "accidentalNatural" as const, staffStep: staffStep({ step, alter: 0, octave }, positionClef) }));
}

export function accidentalGlyph(alter: number): string | undefined {
  switch (alter) {
    case 3: return "accidentalTripleSharp";
    case -3: return "accidentalTripleFlat";
    case 2: return "accidentalDoubleSharp";
    case 1: return "accidentalSharp";
    case 0: return "accidentalNatural";
    case -1: return "accidentalFlat";
    case -2: return "accidentalDoubleFlat";
    default: return undefined;
  }
}

export function noteheadGlyph(base: number): string {
  if (base === 1) return "noteheadWhole";
  if (base === 2) return "noteheadHalf";
  return "noteheadBlack";
}

export function noteheadGlyphFor(base: number, notehead: string | undefined): string {
  const name = notehead?.trim().toLowerCase();
  const whole = base === 1;
  const half = base === 2;
  const shapeNote = (family: string): string => `${family}${whole ? "DoubleWhole" : half ? "White" : "Black"}`;
  switch (name) {
    case "normal": return noteheadGlyph(base);
    case "x":
    case "x-open":
    case "x-half-open":
    case "x-half-open-2":
    case "x-closed":
      return whole ? "noteheadXWhole" : half ? "noteheadXHalf" : "noteheadXBlack";
    case "cross": return whole ? "noteheadPlusWhole" : half ? "noteheadPlusHalf" : "noteheadPlusBlack";
    case "diamond": return whole ? "noteheadDiamondWhole" : half ? "noteheadDiamondHalf" : "noteheadDiamondBlack";
    case "harmonic": return whole ? "noteheadDiamondWhole" : half ? "noteheadDiamondHalf" : "noteheadDiamondBlack";
    case "arrow down": return whole ? "noteheadLargeArrowDownWhole" : half ? "noteheadLargeArrowDownHalf" : "noteheadLargeArrowDownBlack";
    case "arrow up": return whole ? "noteheadLargeArrowUpWhole" : half ? "noteheadLargeArrowUpHalf" : "noteheadLargeArrowUpBlack";
    case "circled": return whole ? "noteheadCircledWhole" : half ? "noteheadCircledHalf" : "noteheadCircledBlack";
    case "circled large": return whole ? "noteheadCircledWholeLarge" : half ? "noteheadCircledHalfLarge" : "noteheadCircledBlackLarge";
    case "triangle": return whole ? "noteheadTriangleUpWhole" : half ? "noteheadTriangleUpHalf" : "noteheadTriangleUpBlack";
    case "inverted triangle": return whole ? "noteheadTriangleDownWhole" : half ? "noteheadTriangleDownHalf" : "noteheadTriangleDownBlack";
    case "slash": return whole ? "noteheadSlashWhiteWhole" : half ? "noteheadSlashWhiteHalf" : "noteheadSlashHorizontalEnds";
    case "square": return whole || half ? "noteheadSquareWhite" : "noteheadSquareBlack";
    case "none": return "noteheadNull";
    case "circle-x": return whole ? "noteheadCircleXWhole" : half ? "noteheadCircleXHalf" : "noteheadCircleX";
    case "do": return shapeNote("noteShapeTriangleUp");
    case "re": return shapeNote("noteShapeMoon");
    case "mi": return shapeNote("noteShapeDiamond");
    case "fa": return shapeNote("noteShapeTriangleRight");
    case "fa up": return shapeNote("noteShapeTriangleLeft");
    case "so": return shapeNote("noteShapeRound");
    case "la": return shapeNote("noteShapeSquare");
    case "ti": return shapeNote("noteShapeTriangleRound");
    default: return noteheadGlyph(base);
  }
}

export function flagGlyph(base: number, direction: "up" | "down"): string | undefined {
  if (base < 8) return undefined;
  const suffix = direction === "up" ? "Up" : "Down";
  switch (base) {
    case 8: return `flag8th${suffix}`;
    case 16: return `flag16th${suffix}`;
    case 32: return `flag32nd${suffix}`;
    case 64: return `flag64th${suffix}`;
    case 128: return `flag128th${suffix}`;
    default: return undefined;
  }
}

export function restGlyph(base: number): string {
  switch (base) {
    case 1: return "restWhole";
    case 2: return "restHalf";
    case 4: return "restQuarter";
    case 8: return "rest8th";
    case 16: return "rest16th";
    case 32: return "rest32nd";
    case 64: return "rest64th";
    case 128: return "rest128th";
    default: return "restQuarter";
  }
}
