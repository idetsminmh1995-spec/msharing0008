import type { Diagnostic, KeySignature, Measure, ScoreDocument, ScoreEvent, Part, Staff } from "../model.js";
import type { Pitch } from "../pitch.js";
import { pitch, transposePitch } from "../pitch.js";

const STEPS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const STEP_SEMITONES: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const FLAT_SPELLINGS: Readonly<Record<number, readonly [Pitch["step"], number]>> = {
  0: ["C", 0], 1: ["D", -1], 2: ["D", 0], 3: ["E", -1], 4: ["E", 0], 5: ["F", 0],
  6: ["G", -1], 7: ["G", 0], 8: ["A", -1], 9: ["A", 0], 10: ["B", -1], 11: ["B", 0],
};
const KEY_FIFTHS_BY_SEMITONE: readonly number[] = [0, 7, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];

export type TransposeSpelling = "sharp" | "flat" | "auto";

export interface TransposeOptions {
  /** Chromatic interval in semitones. Positive values transpose upward. */
  readonly semitones: number;
  /** Diatonic steps for spelling. A major second up is 1. */
  readonly diatonicSteps?: number;
  /** Only these part ids are transposed. Omit to transpose every part. */
  readonly partIds?: readonly string[];
  /** Transpose the key signatures in the selected parts. Default true. */
  readonly transposeKeySignatures?: boolean;
  /** Transpose simple chord-symbol roots and slash basses. Default true. */
  readonly transposeChordSymbols?: boolean;
  /** How accidentals are spelled after transposition. Default "auto". */
  readonly spelling?: TransposeSpelling;
  /** Leave percussion parts untouched. Default true. */
  readonly skipPercussion?: boolean;
  /** Leave fretted string/fret positions as the file stated. Default true. */
  readonly preserveFretting?: boolean;
}

export interface TransposeResult {
  readonly score: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

function semitoneOf(value: Pitch): number {
  return (value.octave + 1) * 12 + STEP_SEMITONES[value.step]! + value.alter;
}

function pitchWithDiatonic(value: Pitch, chromatic: number, diatonic: number): Pitch {
  const index = STEPS.indexOf(value.step) + diatonic;
  const octave = value.octave + Math.floor(index / 7);
  const step = STEPS[((index % 7) + 7) % 7]!;
  const target = semitoneOf(value) + chromatic;
  const natural = (octave + 1) * 12 + STEP_SEMITONES[step]!;
  return pitch(step, target - natural, octave);
}

function transposePitchValue(value: Pitch, options: TransposeOptions): Pitch {
  if (options.diatonicSteps !== undefined) return pitchWithDiatonic(value, options.semitones, options.diatonicSteps);
  const transposed = transposePitch(value, options.semitones);
  if (options.spelling !== "flat") return transposed;
  const absolute = semitoneOf(transposed);
  const octave = Math.floor(absolute / 12) - 1;
  const spelling = FLAT_SPELLINGS[((absolute % 12) + 12) % 12]!;
  return pitch(spelling[0], spelling[1], octave);
}

function transposeChordValue(value: string, options: TransposeOptions): string | undefined {
  if (!/^[A-G]/.test(value)) return undefined;
  const transposeStep = (step: string, accidental: string): string => {
    const alter = accidental.includes("#") ? accidental.length : accidental.includes("b") ? -accidental.length : 0;
    const transposed = transposePitchValue(pitch(step as Pitch["step"], alter, 4), options);
    return `${transposed.step}${transposed.alter > 0 ? "#".repeat(transposed.alter) : "b".repeat(-transposed.alter)}`;
  };
  const root = /^([A-G])([#b]*)(.*)$/.exec(value);
  if (root === null) return undefined;
  const suffix = root[3]!;
  const bass = /\/([A-G])([#b]*)$/.exec(suffix);
  const suffixWithoutBass = bass === null ? suffix : suffix.slice(0, bass.index);
  return `${transposeStep(root[1]!, root[2]!)}${suffixWithoutBass}${bass === null ? "" : `/${transposeStep(bass[1]!, bass[2]!)}`}`;
}

function transposeKey(value: KeySignature | undefined, options: TransposeOptions): KeySignature | undefined {
  if (value?.fifths === undefined || options.transposeKeySignatures === false) return value;
  let shift = KEY_FIFTHS_BY_SEMITONE[((options.semitones % 12) + 12) % 12]!;
  if (options.spelling === "flat" && shift > 6) shift -= 12;
  if (options.spelling === "sharp" && shift < -6) shift += 12;
  const fifths = Math.max(-7, Math.min(7, value.fifths + shift));
  return { ...value, fifths };
}

function withoutFretting<T extends { readonly string?: number; readonly fret?: number }>(value: T): Omit<T, "string" | "fret"> {
  const { string: _string, fret: _fret, ...rest } = value;
  return rest;
}

function transposeEvent(event: ScoreEvent, options: TransposeOptions): ScoreEvent {
  if (event.kind === "note") {
    const transposed = {
      ...event,
      pitch: transposePitchValue(event.pitch, options),
      soundingPitch: transposePitchValue(event.soundingPitch, options),
    };
    return options.preserveFretting === false ? withoutFretting(transposed) : transposed;
  }
  if (event.kind === "chord") {
    const tones = event.tones.map((tone) => {
      const transposed = {
        ...tone,
        pitch: transposePitchValue(tone.pitch, options),
        soundingPitch: transposePitchValue(tone.soundingPitch, options),
      };
      return options.preserveFretting === false ? withoutFretting(transposed) : transposed;
    });
    return { ...event, tones };
  }
  return event;
}

function transposeMeasure(measure: Measure, options: TransposeOptions, diagnostics: Diagnostic[]): Measure {
  const key = transposeKey(measure.attributes?.key, options);
  const chordSymbols = measure.chordSymbols?.flatMap((symbol) => {
    if (options.transposeChordSymbols === false) return [symbol];
    const value = transposeChordValue(symbol.value, options);
    if (value === undefined) {
      diagnostics.push({ code: "TRANSPOSE_CHORD_SYMBOL_SKIPPED", severity: "warning", message: `Chord symbol ${symbol.value} was not transposed` });
      return [symbol];
    }
    return [{ ...symbol, value }];
  });
  return {
    ...measure,
    ...(measure.attributes === undefined ? {} : { attributes: { ...measure.attributes, ...(key === undefined ? {} : { key }) } }),
    voices: measure.voices.map((voice) => ({ ...voice, events: voice.events.map((event) => transposeEvent(event, options)) })),
    ...(chordSymbols === undefined ? {} : { chordSymbols }),
  };
}

function transposeStaff(staff: Staff, options: TransposeOptions, diagnostics: Diagnostic[]): Staff {
  return { ...staff, measures: staff.measures.map((measure) => transposeMeasure(measure, options, diagnostics)) };
}

function transposePart(part: Part, options: TransposeOptions, diagnostics: Diagnostic[]): Part {
  return { ...part, staves: part.staves.map((staff) => transposeStaff(staff, options, diagnostics)) };
}

/**
 * Pure score transformation. Writer/hosts can wrap it in their own undo
 * history; the Engine does not mutate the input score.
 */
export function transposeScore(score: ScoreDocument, options: TransposeOptions): TransposeResult {
  if (!Number.isInteger(options.semitones)) throw new RangeError("Transpose semitones must be an integer");
  const selected = options.partIds === undefined ? undefined : new Set(options.partIds);
  const percussion = new Set(
    score.instruments
      .filter((instrument) => instrument.percussion === true)
      .flatMap((instrument) => score.parts.filter((part) => part.instrumentId === instrument.id).map((part) => part.id)),
  );
  const diagnostics: Diagnostic[] = [];
  const parts = score.parts.map((part) => {
    if (selected !== undefined && !selected.has(part.id)) return part;
    if (options.skipPercussion !== false && percussion.has(part.id)) return part;
    return transposePart(part, options, diagnostics);
  });
  return { score: { ...score, parts }, diagnostics };
}
