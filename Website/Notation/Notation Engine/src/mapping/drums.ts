import type { Pitch } from "../pitch.js";

export interface DrumDisplay {
  readonly step: Pitch["step"];
  readonly octave: number;
  readonly notehead?: string;
  readonly stem?: "up" | "down";
}

function display(step: Pitch["step"], octave: number, notehead?: string, stem?: "up" | "down"): DrumDisplay {
  return { step, octave, ...(notehead === undefined ? {} : { notehead }), ...(stem === undefined ? {} : { stem }) };
}

/** General MIDI percussion keys (GM1 35-81 and GM2 27-34, 82-87) and their staff notation. */
export const DRUM_DISPLAY: Readonly<Record<number, DrumDisplay>> = {
  27: display("C", 6, "x", "up"),
  28: display("D", 6, "x", "up"),
  29: display("E", 6, "x", "up"),
  30: display("F", 6, "x", "up"),
  31: display("G", 6, "x", "up"),
  32: display("A", 6, "x", "up"),
  33: display("B", 6, "x", "up"),
  34: display("C", 7, "x", "up"),
  35: display("F", 4, undefined, "down"),
  36: display("F", 4, undefined, "down"),
  37: display("C", 5, "x", "up"),
  38: display("C", 5, undefined, "up"),
  39: display("C", 5, "x", "up"),
  40: display("C", 5, undefined, "up"),
  41: display("A", 4, undefined, "down"),
  42: display("G", 5, "x", "up"),
  43: display("A", 4, undefined, "down"),
  44: display("G", 5, "x", "up"),
  45: display("B", 4, undefined, "down"),
  46: display("G", 5, "x", "up"),
  47: display("B", 4, undefined, "down"),
  48: display("D", 5, undefined, "down"),
  49: display("A", 5, "x", "up"),
  50: display("D", 5, undefined, "down"),
  51: display("F", 5, "x", "up"),
  52: display("A", 5, "x", "up"),
  53: display("F", 5, "x", "up"),
  54: display("B", 5, "x", "up"),
  55: display("A", 5, "x", "up"),
  56: display("B", 5, "x", "up"),
  57: display("A", 5, "x", "up"),
  58: display("B", 5, "x", "up"),
  59: display("F", 5, "x", "up"),
  60: display("C", 5, undefined, "up"),
  61: display("A", 4, undefined, "down"),
  62: display("D", 5, undefined, "up"),
  63: display("B", 4, undefined, "down"),
  64: display("G", 4, undefined, "down"),
  65: display("A", 4, undefined, "down"),
  66: display("F", 4, undefined, "down"),
  67: display("C", 5, "x", "up"),
  68: display("A", 4, "x", "down"),
  69: display("B", 5, "x", "up"),
  70: display("B", 5, "x", "up"),
  71: display("B", 5, "x", "up"),
  72: display("B", 5, "x", "up"),
  73: display("B", 5, "x", "up"),
  74: display("B", 5, "x", "up"),
  75: display("B", 5, "x", "up"),
  76: display("B", 5, "x", "up"),
  77: display("A", 5, "x", "up"),
  78: display("B", 5, "x", "up"),
  79: display("B", 5, "x", "up"),
  80: display("B", 5, "x", "up"),
  81: display("B", 5, "x", "up"),
  82: display("D", 6, "x", "up"),
  83: display("E", 6, "x", "up"),
  84: display("F", 6, "x", "up"),
  85: display("G", 6, "x", "up"),
  86: display("F", 4, undefined, "down"),
  87: display("F", 4, undefined, "down"),
};

export function drumDisplayFor(note: number): DrumDisplay | undefined {
  return DRUM_DISPLAY[note];
}

/** Finds a drum display by its written staff position when the file has no GM key. */
export function drumDisplayForPitch(pitch: Pick<Pitch, "step" | "octave">): DrumDisplay | undefined {
  const key = drumKeyForPitch(pitch);
  return key === undefined ? undefined : DRUM_DISPLAY[key];
}

/** Finds the GM percussion key for a written staff position, preferring a head-bearing entry. */
export function drumKeyForPitch(pitch: Pick<Pitch, "step" | "octave">): number | undefined {
  const entries = Object.entries(DRUM_DISPLAY);
  const match = entries.find(([, value]) => value.step === pitch.step && value.octave === pitch.octave && value.notehead !== undefined)
    ?? entries.find(([, value]) => value.step === pitch.step && value.octave === pitch.octave);
  return match === undefined ? undefined : Number(match[0]);
}

export function drumDisplayKey(note: number): string | undefined {
  const value = DRUM_DISPLAY[note];
  return value === undefined ? undefined : `${value.step}${value.octave}:${value.notehead ?? ""}`;
}
