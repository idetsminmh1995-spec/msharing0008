export type Step = "A" | "B" | "C" | "D" | "E" | "F" | "G";

export interface Pitch {
  readonly step: Step;
  readonly alter: number;
  readonly octave: number;
}

export interface Transposition {
  /** Semitones to add to the written pitch to get the sounding pitch. */
  readonly chromatic: number;
  /** Optional diatonic steps for a spelling-preserving transposition. */
  readonly diatonic?: number;
}

export const STEPS: readonly Step[] = ["C", "D", "E", "F", "G", "A", "B"];
const STEP_SEMITONES: Readonly<Record<Step, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export function pitch(step: Step, alter = 0, octave = 4): Pitch {
  return { step, alter, octave };
}

export function isValidPitch(value: unknown): value is Pitch {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as { step?: unknown; alter?: unknown; octave?: unknown };
  return (
    STEPS.includes(candidate.step as Step) &&
    Number.isInteger(candidate.alter) &&
    (candidate.alter as number) >= -2 &&
    (candidate.alter as number) <= 2 &&
    Number.isInteger(candidate.octave) &&
    (candidate.octave as number) >= -1 &&
    (candidate.octave as number) <= 9
  );
}

export function pitchToMidi(value: Pitch): number {
  return (value.octave + 1) * 12 + STEP_SEMITONES[value.step] + value.alter;
}

export function pitchClass(value: Pitch): number {
  return ((pitchToMidi(value) % 12) + 12) % 12;
}

export function samePitch(left: Pitch, right: Pitch): boolean {
  return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
}

const CHROMATIC_SPELLING: ReadonlyArray<{ readonly step: Step; readonly alter: number }> = [
  { step: "C", alter: 0 },
  { step: "C", alter: 1 },
  { step: "D", alter: 0 },
  { step: "E", alter: -1 },
  { step: "E", alter: 0 },
  { step: "F", alter: 0 },
  { step: "F", alter: 1 },
  { step: "G", alter: 0 },
  { step: "A", alter: -1 },
  { step: "A", alter: 0 },
  { step: "B", alter: -1 },
  { step: "B", alter: 0 },
];

/** Transpose a written pitch to a sounding pitch deterministically. */
export function transposePitch(value: Pitch, transposition: Transposition): Pitch {
  const targetMidi = pitchToMidi(value) + transposition.chromatic;
  if (transposition.diatonic !== undefined) {
    const writtenIndex = STEPS.indexOf(value.step);
    const rawIndex = writtenIndex + transposition.diatonic;
    const step = STEPS[((rawIndex % 7) + 7) % 7]!;
    const octave = value.octave + Math.floor(rawIndex / 7);
    const naturalMidi = (octave + 1) * 12 + STEP_SEMITONES[step];
    return { step, alter: targetMidi - naturalMidi, octave };
  }
  const spelling = CHROMATIC_SPELLING[((targetMidi % 12) + 12) % 12]!;
  return { step: spelling.step, alter: spelling.alter, octave: Math.floor(targetMidi / 12) - 1 };
}

export function pitchName(value: Pitch): string {
  const accidental = value.alter === 1 ? "#" : value.alter === -1 ? "b" : value.alter > 0 ? "#".repeat(value.alter) : "b".repeat(-value.alter);
  return `${value.step}${accidental}${value.octave}`;
}
