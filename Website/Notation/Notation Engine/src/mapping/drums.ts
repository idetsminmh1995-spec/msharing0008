import type { Pitch } from "../pitch.js";

export type DrumMode = "gm" | "gm2" | "xg" | "gs";

export interface DrumDisplay {
  readonly step: Pitch["step"];
  readonly octave: number;
  readonly notehead?: string;
  readonly stem?: "up" | "down";
}

/** One percussion instrument and its one fixed staff notation. */
export interface DrumInstrumentMapping {
  readonly key: number;
  readonly name: string;
  readonly step: Pitch["step"];
  readonly octave: number;
  readonly notehead: string;
  readonly stem: "up" | "down";
}

function display(step: Pitch["step"], octave: number, notehead?: string, stem?: "up" | "down"): DrumDisplay {
  return Object.freeze({ step, octave, ...(notehead === undefined ? {} : { notehead }), ...(stem === undefined ? {} : { stem }) });
}

const GM_DRUM_ROWS: readonly (readonly [number, string, Pitch["step"], number, string, "up" | "down"])[] = [
  [27, "High Q", "A", 5, "x", "up"],
  [28, "Slap", "C", 5, "normal", "up"],
  [29, "Scratch Push", "B", 5, "x", "up"],
  [30, "Scratch Pull", "B", 5, "x", "up"],
  [31, "Sticks", "C", 5, "x", "up"],
  [32, "Square Click", "C", 5, "x", "up"],
  [33, "Metronome Click", "C", 5, "x", "up"],
  [34, "Metronome Bell", "F", 5, "x", "up"],
  [35, "Acoustic Bass Drum", "F", 4, "normal", "down"],
  [36, "Bass Drum 1", "F", 4, "normal", "down"],
  [37, "Side Stick", "C", 5, "x", "up"],
  [38, "Acoustic Snare", "C", 5, "normal", "up"],
  [39, "Hand Clap", "C", 5, "x", "up"],
  [40, "Electric Snare", "C", 5, "normal", "up"],
  [41, "Low Floor Tom", "A", 4, "normal", "down"],
  [42, "Closed Hi-Hat", "G", 5, "x", "up"],
  [43, "High Floor Tom", "A", 4, "normal", "down"],
  [44, "Pedal Hi-Hat", "D", 4, "x", "down"],
  [45, "Low Tom", "B", 4, "normal", "down"],
  [46, "Open Hi-Hat", "G", 5, "x-open", "up"],
  [47, "Low-Mid Tom", "B", 4, "normal", "down"],
  [48, "Hi-Mid Tom", "D", 5, "normal", "down"],
  [49, "Crash Cymbal 1", "A", 5, "x", "up"],
  [50, "High Tom", "D", 5, "normal", "down"],
  [51, "Ride Cymbal 1", "F", 5, "x", "up"],
  [52, "Chinese Cymbal", "A", 5, "x", "up"],
  [53, "Ride Bell", "F", 5, "x", "up"],
  [54, "Tambourine", "B", 5, "x", "up"],
  [55, "Splash Cymbal", "A", 5, "x", "up"],
  [56, "Cowbell", "B", 5, "x", "up"],
  [57, "Crash Cymbal 2", "A", 5, "x", "up"],
  [58, "Vibraslap", "B", 5, "x", "up"],
  [59, "Ride Cymbal 2", "F", 5, "x", "up"],
  [60, "Hi Bongo", "C", 5, "normal", "up"],
  [61, "Low Bongo", "A", 4, "normal", "down"],
  [62, "Mute Hi Conga", "D", 5, "normal", "up"],
  [63, "Open Hi Conga", "B", 4, "normal", "down"],
  [64, "Low Conga", "G", 4, "normal", "down"],
  [65, "High Timbale", "A", 4, "normal", "down"],
  [66, "Low Timbale", "F", 4, "normal", "down"],
  [67, "High Agogo", "C", 5, "x", "up"],
  [68, "Low Agogo", "A", 4, "x", "down"],
  [69, "Cabasa", "B", 5, "x", "up"],
  [70, "Maracas", "B", 5, "x", "up"],
  [71, "Short Whistle", "B", 5, "x", "up"],
  [72, "Long Whistle", "B", 5, "x", "up"],
  [73, "Short Guiro", "B", 5, "x", "up"],
  [74, "Long Guiro", "B", 5, "x", "up"],
  [75, "Claves", "B", 5, "x", "up"],
  [76, "Hi Wood Block", "B", 5, "x", "up"],
  [77, "Low Wood Block", "A", 5, "x", "up"],
  [78, "Mute Cuica", "B", 5, "x", "up"],
  [79, "Open Cuica", "B", 5, "x", "up"],
  [80, "Mute Triangle", "B", 5, "x", "up"],
  [81, "Open Triangle", "B", 5, "x", "up"],
  [82, "Shaker", "B", 5, "x", "up"],
  [83, "Jingle Bell", "B", 5, "x", "up"],
  [84, "Belltree", "A", 5, "x", "up"],
  [85, "Castanets", "B", 5, "x", "up"],
  [86, "Mute Surdo", "F", 4, "normal", "down"],
  [87, "Open Surdo", "F", 4, "normal", "down"],
];

/**
 * The canonical GM percussion mapping: one instrument, one position, one
 * notehead and one stem. Entries are frozen so a caller cannot rewrite one
 * instrument's notation field by field.
 */
export const DRUM_INSTRUMENTS: Readonly<Record<number, DrumInstrumentMapping>> = Object.freeze(
  Object.fromEntries(GM_DRUM_ROWS.map(([key, name, step, octave, notehead, stem]) => [
    key,
    Object.freeze({ key, name, step, octave, notehead, stem }),
  ])) as Record<number, DrumInstrumentMapping>,
);

/** General MIDI percussion keys (GM1 35-81 and GM2 27-34, 82-87) and their staff notation. */
export const DRUM_DISPLAY: Readonly<Record<number, DrumDisplay>> = Object.freeze(
  Object.fromEntries(Object.values(DRUM_INSTRUMENTS).map((mapping) => [
    mapping.key,
    display(mapping.step, mapping.octave, mapping.notehead === "normal" ? undefined : mapping.notehead, mapping.stem),
  ])) as Record<number, DrumDisplay>,
);

/** Common written drum positions and the GM key a notation-only file means. */
const DRUM_KEY_PREFERENCE: Readonly<Record<string, number>> = Object.freeze({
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
});

const XG_DRUM_ROWS: readonly (readonly [number, Pitch["step"], number, string | undefined, "up" | "down"])[] = [
  [13, "F", 4, undefined, "down"],
  [14, "F", 4, undefined, "down"],
  [15, "C", 6, "x", "up"],
  [16, "D", 6, "x", "up"],
  [17, "E", 6, "x", "up"],
  [18, "F", 6, "x", "up"],
  [19, "G", 6, "x", "up"],
  [20, "A", 6, "x", "up"],
  [21, "B", 6, "x", "up"],
  [22, "C", 7, "x", "up"],
  [23, "D", 6, "x", "up"],
  [24, "E", 6, "x", "up"],
  [25, "F", 6, "x", "up"],
  [26, "G", 6, "x", "up"],
  [27, "A", 6, "x", "up"],
  [28, "B", 6, "x", "up"],
  [29, "C", 5, "x", "up"],
  [30, "D", 6, "x", "up"],
  [31, "C", 5, undefined, "up"],
  [32, "E", 6, "x", "up"],
  [33, "F", 4, undefined, "down"],
  [34, "C", 5, "x", "up"],
];

/** XG/GS extended percussion keys 13-34, using the standard lane for each family. */
export const DRUM_DISPLAY_XG: Readonly<Record<number, DrumDisplay>> = Object.freeze(
  Object.fromEntries(XG_DRUM_ROWS.map(([key, step, octave, notehead, stem]) => [key, display(step, octave, notehead, stem)])) as Record<number, DrumDisplay>,
);

export function drumDisplayFor(note: number, mode: DrumMode = "gm"): DrumDisplay | undefined {
  if (mode === "xg" || mode === "gs") return DRUM_DISPLAY_XG[note] ?? DRUM_DISPLAY[note];
  return DRUM_DISPLAY[note];
}

export function drumInstrumentFor(note: number): DrumInstrumentMapping | undefined {
  return DRUM_INSTRUMENTS[note];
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
  const entries = Object.values(DRUM_INSTRUMENTS).filter((value) => value.step === pitch.step && value.octave === pitch.octave);
  const gm1 = entries.filter((value) => value.key >= 35 && value.key <= 81);
  const candidates = gm1.length > 0 ? gm1 : entries;
  const stated = notehead === "normal" ? "normal" : notehead;
  const match = (notehead === undefined
    ? undefined
    : candidates.find((value) => value.notehead === stated))
    ?? candidates.find((value) => value.notehead !== "normal")
    ?? candidates[0];
  return match === undefined ? undefined : match.key;
}

export function drumDisplayKey(note: number, mode: DrumMode = "gm"): string | undefined {
  const value = drumDisplayFor(note, mode);
  return value === undefined ? undefined : `${value.step}${value.octave}:${value.notehead ?? ""}`;
}
