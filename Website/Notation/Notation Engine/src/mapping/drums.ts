import { pitchToMidi, type Pitch } from "../pitch.js";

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
  readonly aliasOf?: number;
}

function display(step: Pitch["step"], octave: number, notehead?: string, stem?: "up" | "down"): DrumDisplay {
  return Object.freeze({ step, octave, ...(notehead === undefined ? {} : { notehead }), ...(stem === undefined ? {} : { stem }) });
}

const GM_DRUM_ROWS: readonly (readonly [number, string, Pitch["step"], number, string, "up" | "down", number?])[] = [
  [27, "High Q", "A", 3, "x", "down"],
  [28, "Slap", "A", 3, "triangle", "down"],
  [29, "Scratch Push", "A", 3, "cross", "down"],
  [30, "Scratch Pull", "A", 3, "circle-x", "down"],
  [31, "Sticks", "G", 3, "x", "down"],
  [32, "Square Click", "G", 3, "triangle", "down"],
  [33, "Metronome Click", "G", 3, "cross", "down"],
  [34, "Metronome Bell", "G", 3, "circle-x", "down"],
  [35, "Acoustic Bass Drum", "F", 4, "normal", "down"],
  [36, "Bass Drum 1", "F", 4, "normal", "down", 35],
  [37, "Side Stick", "C", 5, "x", "up"],
  [38, "Acoustic Snare", "C", 5, "normal", "up"],
  [39, "Hand Clap", "B", 5, "circle-x", "up"],
  [40, "Electric Snare", "C", 5, "normal", "up", 38],
  [41, "Low Floor Tom", "E", 4, "normal", "down"],
  [42, "Closed Hi-Hat", "G", 5, "x", "up"],
  [43, "High Floor Tom", "G", 4, "normal", "down"],
  [44, "Pedal Hi-Hat", "D", 4, "x", "down"],
  [45, "Low Tom", "A", 4, "normal", "down"],
  [46, "Open Hi-Hat", "G", 5, "x-open", "up"],
  [47, "Low-Mid Tom", "B", 4, "normal", "up"],
  [48, "Hi-Mid Tom", "D", 5, "normal", "up"],
  [49, "Crash Cymbal 1", "A", 5, "x", "up"],
  [50, "High Tom", "E", 5, "normal", "up"],
  [51, "Ride Cymbal 1", "F", 5, "x", "up"],
  [52, "Chinese Cymbal", "B", 5, "triangle", "up"],
  [53, "Ride Bell", "F", 5, "diamond", "up"],
  [54, "Tambourine", "C", 6, "x", "up"],
  [55, "Splash Cymbal", "C", 6, "triangle", "up"],
  [56, "Cowbell", "B", 5, "diamond", "up"],
  [57, "Crash Cymbal 2", "A", 5, "x", "up", 49],
  [58, "Vibraslap", "C", 6, "circle-x", "up"],
  [59, "Ride Cymbal 2", "F", 5, "x", "up", 51],
  [60, "Hi Bongo", "B", 5, "normal", "up"],
  [61, "Low Bongo", "C", 6, "normal", "up"],
  [62, "Mute Hi Conga", "D", 6, "normal", "up"],
  [63, "Open Hi Conga", "E", 6, "normal", "up"],
  [64, "Low Conga", "F", 6, "normal", "up"],
  [65, "High Timbale", "G", 6, "normal", "up"],
  [66, "Low Timbale", "A", 6, "normal", "up"],
  [67, "High Agogo", "B", 6, "normal", "up"],
  [68, "Low Agogo", "B", 5, "cross", "up"],
  [69, "Cabasa", "C", 6, "cross", "up"],
  [70, "Maracas", "D", 6, "cross", "up"],
  [71, "Short Whistle", "E", 6, "cross", "up"],
  [72, "Long Whistle", "F", 6, "cross", "up"],
  [73, "Short Guiro", "G", 6, "cross", "up"],
  [74, "Long Guiro", "A", 6, "cross", "up"],
  [75, "Claves", "B", 6, "cross", "up"],
  [76, "Hi Wood Block", "C", 6, "diamond", "up"],
  [77, "Low Wood Block", "D", 6, "diamond", "up"],
  [78, "Mute Cuica", "E", 6, "diamond", "up"],
  [79, "Open Cuica", "F", 6, "diamond", "up"],
  [80, "Mute Triangle", "G", 6, "diamond", "up"],
  [81, "Open Triangle", "A", 6, "diamond", "up"],
  [82, "Shaker", "B", 6, "diamond", "up"],
  [83, "Jingle Bell", "C", 6, "square", "up"],
  [84, "Belltree", "D", 6, "circle-x", "up"],
  [85, "Castanets", "E", 6, "circle-x", "up"],
  [86, "Mute Surdo", "A", 3, "normal", "down"],
  [87, "Open Surdo", "G", 3, "normal", "down"],
];

/**
 * The canonical GM percussion mapping: one instrument, one position, one
 * notehead and one stem. Entries are frozen so a caller cannot rewrite one
 * instrument's notation field by field.
 */
export const DRUM_INSTRUMENTS: Readonly<Record<number, DrumInstrumentMapping>> = Object.freeze(
  Object.fromEntries(GM_DRUM_ROWS.map(([key, name, step, octave, notehead, stem, aliasOf]) => [
    key,
    Object.freeze({ key, name, step, octave, notehead, stem, ...(aliasOf === undefined ? {} : { aliasOf }) }),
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
  A3: 86,
  G3: 87,
  F4: 36,
  E4: 41,
  G4: 43,
  D4: 44,
  A4: 45,
  B4: 47,
  C5: 38,
  D5: 48,
  E5: 50,
  F5: 51,
  G5: 42,
  A5: 49,
  B5: 60,
  C6: 61,
  D6: 62,
  E6: 63,
  F6: 64,
  G6: 65,
  A6: 66,
  B6: 67,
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
export function drumDisplayForPitch(pitch: Pick<Pitch, "step" | "octave">, notehead?: string, stem?: "up" | "down"): DrumDisplay | undefined {
  const key = drumKeyForPitch(pitch, notehead, stem) ?? (notehead === undefined ? undefined : drumKeyForPitch(pitch));
  return key === undefined ? undefined : DRUM_DISPLAY[key];
}

/** Finds the GM percussion key for a written staff position, preferring the stated notehead and stem. */
export function drumKeyForPitch(pitch: Pick<Pitch, "step" | "octave">, notehead?: string, stem?: "up" | "down"): number | undefined {
  const preferred = notehead === undefined ? DRUM_KEY_PREFERENCE[`${pitch.step}${pitch.octave}`] : undefined;
  if (preferred !== undefined) return preferred;
  const entries = Object.values(DRUM_INSTRUMENTS).filter((value) => value.step === pitch.step && value.octave === pitch.octave);
  if (notehead !== undefined) {
    const exact = entries.filter((value) => value.notehead === notehead);
    if (exact.length === 0) return undefined;
    const withStem = stem === undefined ? exact : exact.filter((value) => value.stem === stem);
    return (withStem[0] ?? exact[0])?.key;
  }
  const gm1 = entries.filter((value) => value.key >= 35 && value.key <= 81);
  const candidates = gm1.length > 0 ? gm1 : entries;
  const withStem = stem === undefined ? candidates : candidates.filter((value) => value.stem === stem);
  const usable = withStem.length > 0 ? withStem : candidates;
  const match = usable.find((value) => value.notehead !== "normal") ?? usable[0];
  return match === undefined ? undefined : match.key;
}

export interface PercussionKeyResolution {
  readonly key: number;
  readonly source: "explicit" | "lane";
}

/**
 * Resolves a percussion note to one GM drum key. A sounding pitch that differs
 * from the written pitch is an explicit key from the file/reader; otherwise the
 * written lane table decides. There is deliberately no pitched fallback.
 */
export function percussionKeyForNote(input: {
  readonly pitch: Pick<Pitch, "step" | "alter" | "octave">;
  readonly soundingPitch?: Pick<Pitch, "step" | "alter" | "octave">;
  readonly notehead?: string;
  readonly stem?: "up" | "down";
}): PercussionKeyResolution | undefined {
  if (input.soundingPitch !== undefined) {
    const explicit = pitchToMidi(input.soundingPitch);
    if (explicit !== pitchToMidi(input.pitch) && DRUM_INSTRUMENTS[explicit] !== undefined) {
      return { key: explicit, source: "explicit" };
    }
  }
  const lane = drumKeyForPitch(input.pitch, input.notehead, input.stem);
  return lane === undefined ? undefined : { key: lane, source: "lane" };
}

export function drumDisplayKey(note: number, mode: DrumMode = "gm"): string | undefined {
  const value = drumDisplayFor(note, mode);
  return value === undefined ? undefined : `${value.step}${value.octave}:${value.notehead ?? ""}`;
}
