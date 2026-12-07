import type { Clef } from "../model.js";
import type { Pitch } from "../pitch.js";

export const STANDARD_STAFF_LINES = 5;
export const STAFF_TOP_LINE_Y = (STANDARD_STAFF_LINES - 1) / 2;
export const STAFF_BOTTOM_LINE_Y = -STAFF_TOP_LINE_Y;

export function staffLineYs(lines = STANDARD_STAFF_LINES): readonly number[] {
  return Array.from({ length: lines }, (_, index) => (lines - 1) / 2 - index);
}

export function staffTopLineY(lines = STANDARD_STAFF_LINES): number {
  return (lines - 1) / 2;
}

export function staffBottomLineY(lines = STANDARD_STAFF_LINES): number {
  return -(lines - 1) / 2;
}

export function staffLineY(lineFromBottom: number, lines = STANDARD_STAFF_LINES): number {
  return lineFromBottom - (lines + 1) / 2;
}

export function defaultClefLine(clef: Clef): number {
  if (clef.line !== undefined) return clef.line;
  if (clef.sign === "G") return 2;
  if (clef.sign === "F") return 4;
  if (clef.sign === "C") return 3;
  return 3;
}

export function clefGlyphName(clef: Clef): string {
  if (clef.sign === "G") {
    if (clef.octaveChange === -1) return "gClef8vb";
    if (clef.octaveChange === 1) return "gClef8va";
    return "gClef";
  }
  if (clef.sign === "F") {
    if (clef.octaveChange === -1) return "fClef8vb";
    if (clef.octaveChange === 1) return "fClef8va";
    return "fClef";
  }
  if (clef.sign === "C") return clef.octaveChange === -1 ? "cClef8vb" : "cClef";
  if (clef.sign === "percussion") return "unpitchedPercussionClef1";
  if (clef.sign === "TAB") return "4stringTabClef";
  return "unpitchedPercussionClef1";
}

export function clefPlacement(clef: Clef): { readonly glyphName: string; readonly y: number; readonly line: number } {
  const line = defaultClefLine(clef);
  return { glyphName: clefGlyphName(clef), y: staffLineY(line), line };
}

const STEP_INDEX: Readonly<Record<Pitch["step"], number>> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

export function pitchDiatonicIndex(pitch: Pitch): number {
  return pitch.octave * 7 + (STEP_INDEX[pitch.step] ?? 0);
}

export function staffPositionForPitch(pitch: Pitch, clef: Clef): number {
  const lineY = staffLineY(defaultClefLine(clef));
  const index = pitchDiatonicIndex(pitch);
  if (clef.sign === "G") return lineY + (index - (4 * 7 + 4)) * 0.5;
  if (clef.sign === "F") return lineY + (index - (3 * 7 + 3)) * 0.5;
  if (clef.sign === "C") return lineY + (index - (4 * 7 + 0)) * 0.5;
  return 0;
}

export function staffPositionForUnpitched(): number {
  return 0;
}

export function ledgerLineYs(staffPosition: number, lines = STANDARD_STAFF_LINES): readonly number[] {
  const top = staffTopLineY(lines);
  const bottom = staffBottomLineY(lines);
  if (staffPosition > top) {
    const result: number[] = [];
    for (let y = top + 1; y <= staffPosition; y += 1) result.push(y);
    return result;
  }
  if (staffPosition < bottom) {
    const result: number[] = [];
    for (let y = bottom - 1; y >= staffPosition; y -= 1) result.push(y);
    return result;
  }
  return [];
}
