import type { ChordFrame } from "./model.js";

export const CHORD_FRAME_SPACING = 0.9;
/** Gap between the chord name's ink and the diagram's top edge, in staff spaces. */
export const CHORD_NAME_GAP = 0.4;
/** Reserved row for open/muted-string markers between the name and the grid. */
export const CHORD_MARKER_ROW = 0.9;
export const CHORD_NAME_ASCENT = 1.4;
export const CHORD_NAME_DESCENT = 0.35;

/** The engine's serif chord-name metric: 0.82 staff spaces per character, minimum 2. */
export function chordSymbolTextWidth(value: string): number {
  return Math.max(2, value.length * 0.82);
}

export function chordSymbolNameY(y: number, frame: ChordFrame, placement: "above" | "below" | undefined): number {
  return chordFrameTop(y, frame, placement) - CHORD_MARKER_ROW - CHORD_NAME_DESCENT - CHORD_NAME_GAP;
}

export function chordFrameWidth(frame: ChordFrame): number {
  return Math.max(0, frame.strings - 1) * CHORD_FRAME_SPACING;
}

export function chordFrameHeight(frame: ChordFrame): number {
  return frame.frets * CHORD_FRAME_SPACING;
}

/** The diagram's top edge; an above-staff frame shares the chord text baseline. */
export function chordFrameTop(y: number, frame: ChordFrame, placement: "above" | "below" | undefined): number {
  return placement === "below" ? y + 1.4 : y - chordFrameHeight(frame);
}
