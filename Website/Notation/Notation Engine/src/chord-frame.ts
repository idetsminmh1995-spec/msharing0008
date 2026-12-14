import type { ChordFrame } from "./model.js";

export const CHORD_FRAME_SPACING = 0.9;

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
