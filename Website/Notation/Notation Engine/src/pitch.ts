export type PitchStep = "A" | "B" | "C" | "D" | "E" | "F" | "G";

export interface Pitch {
  readonly step: PitchStep;
  readonly alter: number;
  readonly octave: number;
}

const STEPS: readonly PitchStep[] = ["C", "D", "E", "F", "G", "A", "B"];
const STEP_SEMITONES: Readonly<Record<PitchStep, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function pitch(step: PitchStep, alter = 0, octave = 4): Pitch {
  if (!STEPS.includes(step)) throw new RangeError(`Unsupported pitch step ${step}`);
  if (!Number.isInteger(alter) || alter < -2 || alter > 2) throw new RangeError("Pitch alter must be an integer from -2 to 2");
  if (!Number.isInteger(octave) || octave < -1 || octave > 9) throw new RangeError("Pitch octave must be an integer from -1 to 9");
  return { step, alter, octave };
}

export function isValidPitch(value: unknown): value is Pitch {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Pitch>;
  return typeof candidate.step === "string"
    && STEPS.includes(candidate.step as PitchStep)
    && Number.isInteger(candidate.alter)
    && (candidate.alter as number) >= -2
    && (candidate.alter as number) <= 2
    && Number.isInteger(candidate.octave)
    && (candidate.octave as number) >= -1
    && (candidate.octave as number) <= 9;
}

export function pitchToMidi(value: Pitch): number {
  return (value.octave + 1) * 12 + STEP_SEMITONES[value.step] + value.alter;
}

export function midiToPitch(value: number): Pitch {
  const spellings: readonly (readonly [Pitch["step"], number])[] = [
    ["C", 0], ["C", 1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
    ["F", 1], ["G", 0], ["A", -1], ["A", 0], ["B", -1], ["B", 0],
  ];
  const [step, alter] = spellings[((value % 12) + 12) % 12]!;
  return pitch(step, alter, Math.floor(value / 12) - 1);
}

export function pitchName(value: Pitch): string {
  const accidental = value.alter === 2 ? "##" : value.alter === 1 ? "#" : value.alter === -1 ? "b" : value.alter === -2 ? "bb" : "";
  return `${value.step}${accidental}${value.octave}`;
}

export function transposePitch(value: Pitch, chromatic: number, diatonic = 0): Pitch {
  if (!Number.isInteger(chromatic) || !Number.isInteger(diatonic)) throw new RangeError("Transposition must be integer semitones and steps");
  const absolute = (value.octave + 1) * 12 + STEP_SEMITONES[value.step] + value.alter + chromatic;
  const octave = Math.floor(absolute / 12) - 1;
  const pitchClass = ((absolute % 12) + 12) % 12;
  const spellings: Readonly<Record<number, readonly [PitchStep, number]>> = {
    0: ["C", 0], 1: ["C", 1], 2: ["D", 0], 3: ["E", -1], 4: ["E", 0], 5: ["F", 0],
    6: ["F", 1], 7: ["G", 0], 8: ["A", -1], 9: ["A", 0], 10: ["B", -1], 11: ["B", 0],
  };
  const spelling = spellings[pitchClass]!;
  return pitch(spelling[0], spelling[1], octave);
}
