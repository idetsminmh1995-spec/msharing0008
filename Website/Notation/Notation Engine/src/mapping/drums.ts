import type { Pitch } from "../pitch.js";

export type DrumMode = "gm" | "gm2" | "xg" | "gs";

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
  27: display("A", 5, "x", "up"),
  28: display("C", 5, undefined, "up"),
  29: display("B", 5, "x", "up"),
  30: display("B", 5, "x", "up"),
  31: display("C", 5, "x", "up"),
  32: display("C", 5, "x", "up"),
  33: display("C", 5, "x", "up"),
  34: display("F", 5, "x", "up"),
  35: display("F", 4, undefined, "down"),
  36: display("F", 4, undefined, "down"),
  37: display("C", 5, "x", "up"),
  38: display("C", 5, undefined, "up"),
  39: display("C", 5, "x", "up"),
  40: display("C", 5, undefined, "up"),
  41: display("A", 4, undefined, "down"),
  42: display("G", 5, "x", "up"),
  43: display("A", 4, undefined, "down"),
  44: display("D", 4, "x", "down"),
  45: display("B", 4, undefined, "down"),
  46: display("G", 5, "x-open", "up"),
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
  82: display("B", 5, "x", "up"),
  83: display("B", 5, "x", "up"),
  84: display("A", 5, "x", "up"),
  85: display("B", 5, "x", "up"),
  86: display("F", 4, undefined, "down"),
  87: display("F", 4, undefined, "down"),
};

/** Common written drum positions and the GM key a notation-only file means. */
const DRUM_KEY_PREFERENCE: Readonly<Record<string, number>> = {
  F4: 36,
  D4: 44,
  C5: 38,
  D5: 48,
  A4: 41,
  B4: 45,
  G5: 42,
  F5: 51,
  A5: 49,
  B5: 54,
};

/** XG/GS extended percussion keys 13-34, using the standard lane for each family. */
export const DRUM_DISPLAY_XG: Readonly<Record<number, DrumDisplay>> = {
  13: display("F", 4, undefined, "down"),
  14: display("F", 4, undefined, "down"),
  15: display("C", 6, "x", "up"),
  16: display("D", 6, "x", "up"),
  17: display("E", 6, "x", "up"),
  18: display("F", 6, "x", "up"),
  19: display("G", 6, "x", "up"),
  20: display("A", 6, "x", "up"),
  21: display("B", 6, "x", "up"),
  22: display("C", 7, "x", "up"),
  23: display("D", 6, "x", "up"),
  24: display("E", 6, "x", "up"),
  25: display("F", 6, "x", "up"),
  26: display("G", 6, "x", "up"),
  27: display("A", 6, "x", "up"),
  28: display("B", 6, "x", "up"),
  29: display("C", 5, "x", "up"),
  30: display("D", 6, "x", "up"),
  31: display("C", 5, undefined, "up"),
  32: display("E", 6, "x", "up"),
  33: display("F", 4, undefined, "down"),
  34: display("C", 5, "x", "up"),
};

export function drumDisplayFor(note: number, mode: DrumMode = "gm"): DrumDisplay | undefined {
  if (mode === "xg" || mode === "gs") return DRUM_DISPLAY_XG[note] ?? DRUM_DISPLAY[note];
  return DRUM_DISPLAY[note];
}

/** Finds a drum display by its written staff position when the file has no GM key. */
export function drumDisplayForPitch(pitch: Pick<Pitch, "step" | "octave">, notehead?: string): DrumDisplay | undefined {
  const key = drumKeyForPitch(pitch, notehead);
  return key === undefined ? undefined : DRUM_DISPLAY[key];
}

/** Finds the GM percussion key for a written staff position, preferring the stated notehead. */
export function drumKeyForPitch(pitch: Pick<Pitch, "step" | "octave">, notehead?: string): number | undefined {
  const preferred = notehead === undefined ? DRUM_KEY_PREFERENCE[`${pitch.step}${pitch.octave}`] : undefined;
  if (preferred !== undefined) return preferred;
  const entries = Object.entries(DRUM_DISPLAY).filter(([, value]) => value.step === pitch.step && value.octave === pitch.octave);
  const gm1 = entries.filter(([key]) => Number(key) >= 35 && Number(key) <= 81);
  const candidates = gm1.length > 0 ? gm1 : entries;
  const stated = notehead === "normal" ? undefined : notehead;
  const match = (notehead === undefined
    ? undefined
    : stated === undefined
      ? candidates.find(([, value]) => value.notehead === undefined)
      : candidates.find(([, value]) => value.notehead === stated))
    ?? candidates.find(([, value]) => value.notehead !== undefined)
    ?? candidates[0];
  return match === undefined ? undefined : Number(match[0]);
}

export function drumDisplayKey(note: number, mode: DrumMode = "gm"): string | undefined {
  const value = drumDisplayFor(note, mode);
  return value === undefined ? undefined : `${value.step}${value.octave}:${value.notehead ?? ""}`;
}
