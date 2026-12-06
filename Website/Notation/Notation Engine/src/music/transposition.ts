import type { Diagnostic } from "../diagnostics.js";
import type { ChordEvent, NoteEvent, ScoreDocument, ScoreEvent } from "../document/model.js";
import type { KeySignature, Pitch, PitchStep } from "./primitives.js";

export interface TranspositionInterval {
  /** Chromatic movement in semitones. */
  readonly chromaticSemitones: number;
  /** Diatonic movement in letter steps; supplied separately to preserve spelling. */
  readonly diatonicSteps: number;
  /** Additional octave displacement from instrument metadata or MusicXML. */
  readonly octaveChange?: number;
}

export type KeySignaturePolicy = "preserve" | "transpose";

export interface TranspositionOptions {
  readonly keySignaturePolicy?: KeySignaturePolicy;
  /** Maximum absolute accidental to generate. Defaults to double accidental. */
  readonly accidentalLimit?: number;
  /** Supported semantic octave interval. Defaults to MusicXML's -1 through 9 range. */
  readonly octaveRange?: Readonly<{ readonly minimum: number; readonly maximum: number }>;
}

export interface TranspositionResult {
  readonly document: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

export type InstrumentTranspositionDirection = "written-to-concert" | "concert-to-written";

const steps: readonly PitchStep[] = ["C", "D", "E", "F", "G", "A", "B"];
const naturalSemitones: Readonly<Record<PitchStep, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const instrumentTranspositionPolicies: Readonly<Record<string, TranspositionInterval>> = {
  bbclarinet: { chromaticSemitones: -2, diatonicSteps: -1 },
  bflatclarinet: { chromaticSemitones: -2, diatonicSteps: -1 },
  aclarinet: { chromaticSemitones: -3, diatonicSteps: -2 },
  clarinetina: { chromaticSemitones: -3, diatonicSteps: -2 },
  clarinetinbb: { chromaticSemitones: -2, diatonicSteps: -1 },
  clarinetinbflat: { chromaticSemitones: -2, diatonicSteps: -1 },
  ebclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  eflatclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  clarinetineb: { chromaticSemitones: -9, diatonicSteps: -5 },
  clarinetineflat: { chromaticSemitones: -9, diatonicSteps: -5 },
  altoclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  ebaltoclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  eflataltoclarinet: { chromaticSemitones: -9, diatonicSteps: -5 },
  altoclarinetineb: { chromaticSemitones: -9, diatonicSteps: -5 },
  altoclarinetineflat: { chromaticSemitones: -9, diatonicSteps: -5 },
  piccoloclarinet: { chromaticSemitones: -2, diatonicSteps: -1 },
  bassclarinet: { chromaticSemitones: -14, diatonicSteps: -8 },
  sopranosaxophone: { chromaticSemitones: -2, diatonicSteps: -1 },
  bbsopranosaxophone: { chromaticSemitones: -2, diatonicSteps: -1 },
  bflatsopranosaxophone: { chromaticSemitones: -2, diatonicSteps: -1 },
  sopranosaxophoneinbb: { chromaticSemitones: -2, diatonicSteps: -1 },
  sopranosaxophoneinbflat: { chromaticSemitones: -2, diatonicSteps: -1 },
  altosaxophone: { chromaticSemitones: -9, diatonicSteps: -5 },
  tenorsaxophone: { chromaticSemitones: -14, diatonicSteps: -8 },
  baritonesaxophone: { chromaticSemitones: -21, diatonicSteps: -12 },
  ebbaritonesaxophone: { chromaticSemitones: -21, diatonicSteps: -12 },
  eflatbaritonesaxophone: { chromaticSemitones: -21, diatonicSteps: -12 },
  baritonesaxophoneineb: { chromaticSemitones: -21, diatonicSteps: -12 },
  baritonesaxophoneineflat: { chromaticSemitones: -21, diatonicSteps: -12 },
  basssaxophone: { chromaticSemitones: -26, diatonicSteps: -15 },
  bbbasssaxophone: { chromaticSemitones: -26, diatonicSteps: -15 },
  bflatbasssaxophone: { chromaticSemitones: -26, diatonicSteps: -15 },
  basssaxophoneinbb: { chromaticSemitones: -26, diatonicSteps: -15 },
  basssaxophoneinbflat: { chromaticSemitones: -26, diatonicSteps: -15 },
  trumpetinbb: { chromaticSemitones: -2, diatonicSteps: -1 },
  bbtrumpet: { chromaticSemitones: -2, diatonicSteps: -1 },
  horninf: { chromaticSemitones: -7, diatonicSteps: -4 },
  frenchhorn: { chromaticSemitones: -7, diatonicSteps: -4 },
  englishhorn: { chromaticSemitones: -7, diatonicSteps: -4 },
  fenglishhorn: { chromaticSemitones: -7, diatonicSteps: -4 },
  englishhorninf: { chromaticSemitones: -7, diatonicSteps: -4 },
  coranglais: { chromaticSemitones: -7, diatonicSteps: -4 },
  coranglaisinf: { chromaticSemitones: -7, diatonicSteps: -4 },
  piccolo: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: 1 },
  guitar: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 },
  doublebass: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 },
};

/** Return a known written-to-concert interval for an unambiguous supported name. */
export function instrumentTranspositionPolicy(name: string): TranspositionInterval | undefined {
  const key = name.toLocaleLowerCase("en-US").replace(/[^a-z0-9]/g, "");
  const interval = instrumentTranspositionPolicies[key];
  return interval === undefined ? undefined : { ...interval };
}

/** Transpose a score by an explicit chromatic/diatonic interval, immutably and atomically. */
export function transposeScore(
  document: ScoreDocument,
  interval: TranspositionInterval,
  options: TranspositionOptions = {},
): TranspositionResult {
  const diagnostics: Diagnostic[] = [];
  if (!Number.isInteger(interval.chromaticSemitones) || !Number.isInteger(interval.diatonicSteps) || (interval.octaveChange !== undefined && !Number.isInteger(interval.octaveChange))) {
    return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_INTERVAL", "Chromatic semitones, diatonic steps, and octave change must be integers")] };
  }
  const effectiveInterval = {
    chromaticSemitones: interval.chromaticSemitones + (interval.octaveChange ?? 0) * 12,
    diatonicSteps: interval.diatonicSteps + (interval.octaveChange ?? 0) * 7,
  };
  const accidentalLimit = options.accidentalLimit ?? 2;
  const octaveRange = options.octaveRange ?? { minimum: -1, maximum: 9 };
  if (!Number.isFinite(accidentalLimit) || accidentalLimit < 0 || !Number.isInteger(octaveRange.minimum) || !Number.isInteger(octaveRange.maximum) || octaveRange.minimum > octaveRange.maximum) {
    return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_BOUNDS", "Transposition accidental and octave bounds are invalid")] };
  }
  if (options.keySignaturePolicy !== undefined && options.keySignaturePolicy !== "preserve" && options.keySignaturePolicy !== "transpose") {
    return { document, diagnostics: [diagnostic("error", "INVALID_KEY_SIGNATURE_POLICY", "Key signature policy must be preserve or transpose")] };
  }

  const transposeEvent = (event: ScoreEvent): ScoreEvent => {
    if (event.kind === "rest" || event.kind === "unpitched") return event;
    if (event.kind === "note") return { ...event, pitch: transposePitch(event.pitch, effectiveInterval, accidentalLimit, octaveRange, event.id, diagnostics) } satisfies NoteEvent;
    return { ...event, pitches: event.pitches.map((pitch, index) => transposePitch(pitch, effectiveInterval, accidentalLimit, octaveRange, `${event.id}[${index}]`, diagnostics)) } satisfies ChordEvent;
  };
  const fifthsDelta = 7 * effectiveInterval.chromaticSemitones - 12 * effectiveInterval.diatonicSteps;
  const parts = document.parts.map((part) => ({
    ...part,
    staves: part.staves.map((staff) => ({
      ...staff,
      measures: staff.measures.map((measure) => {
        const fifths = measure.keySignature.fifths + fifthsDelta;
        let keySignature: KeySignature = measure.keySignature;
        if ((options.keySignaturePolicy ?? "preserve") === "transpose") {
          if (!Number.isInteger(fifths) || fifths < -7 || fifths > 7) {
            diagnostics.push(diagnostic("error", "TRANSPOSITION_KEY_SIGNATURE_OUT_OF_RANGE", `Transposed key signature for measure ${measure.id} exceeds the supported -7..7 fifths range`));
          } else {
            keySignature = { ...measure.keySignature, fifths };
          }
        }
        return {
          ...measure,
          keySignature,
          voices: measure.voices.map((voice) => ({ ...voice, events: voice.events.map(transposeEvent) })),
        };
      }),
    })),
  }));

  if (diagnostics.some((item) => item.severity === "error")) return { document, diagnostics };
  const candidate: ScoreDocument = { ...document, parts };
  return { document: candidate, diagnostics };
}

/**
 * Apply an explicitly supplied written-to-concert (or concert-to-written) interval.
 * Instrument identity and interval selection remain the caller's responsibility.
 */
export function transposeScoreByInstrumentInterval(
  document: ScoreDocument,
  instrumentInterval: TranspositionInterval,
  options: TranspositionOptions = {},
): TranspositionResult {
  return transposeScore(document, instrumentInterval, options);
}

/** Transpose each part using its declared written-to-concert interval. */
export function transposeScoreByInstrumentMetadata(
  document: ScoreDocument,
  direction: InstrumentTranspositionDirection = "written-to-concert",
  options: TranspositionOptions = {},
): TranspositionResult {
  if (direction !== "written-to-concert" && direction !== "concert-to-written") {
    return { document, diagnostics: [diagnostic("error", "INVALID_INSTRUMENT_TRANSPOSITION_DIRECTION", "Direction must be written-to-concert or concert-to-written")] };
  }
  const diagnostics: Diagnostic[] = [];
  const parts = document.parts.map((part) => {
    const interval = part.instrument?.transposition;
    if (interval === undefined) {
      diagnostics.push(diagnostic("error", "MISSING_INSTRUMENT_TRANSPOSITION", `Part ${part.id} has no declared instrument transposition interval`));
      return part;
    }
    const selected = direction === "written-to-concert"
      ? interval
      : { chromaticSemitones: -interval.chromaticSemitones, diatonicSteps: -interval.diatonicSteps, ...(interval.octaveChange === undefined ? {} : { octaveChange: -interval.octaveChange }) };
    const result = transposeScore({ ...document, parts: [part] }, selected, options);
    diagnostics.push(...result.diagnostics);
    return result.document.parts[0] ?? part;
  });
  if (diagnostics.some((item) => item.severity === "error")) return { document, diagnostics };
  return { document: { ...document, parts }, diagnostics };
}

function transposePitch(
  pitch: Pitch,
  interval: TranspositionInterval,
  accidentalLimit: number,
  octaveRange: Readonly<{ readonly minimum: number; readonly maximum: number }>,
  eventLabel: string,
  diagnostics: Diagnostic[],
): Pitch {
  const sourceIndex = steps.indexOf(pitch.step);
  if (sourceIndex < 0 || !Number.isInteger(pitch.octave) || !Number.isFinite(pitch.alter)) {
    diagnostics.push(diagnostic("error", "INVALID_TRANSPOSITION_PITCH", `Event ${eventLabel} has an invalid pitch`));
    return pitch;
  }
  const diatonicAbsolute = sourceIndex + interval.diatonicSteps;
  const octaveShift = Math.floor(diatonicAbsolute / 7);
  const targetIndex = ((diatonicAbsolute % 7) + 7) % 7;
  const targetOctave = pitch.octave + octaveShift;
  if (targetOctave < octaveRange.minimum || targetOctave > octaveRange.maximum) {
    diagnostics.push(diagnostic("error", "TRANSPOSITION_OCTAVE_OUT_OF_RANGE", `Transposition of event ${eventLabel} exceeds the supported octave range ${octaveRange.minimum}..${octaveRange.maximum}`));
    return pitch;
  }
  const sourceMidi = (pitch.octave + 1) * 12 + naturalSemitones[pitch.step] + pitch.alter;
  const targetMidi = sourceMidi + interval.chromaticSemitones;
  const targetStep = steps[targetIndex] as PitchStep;
  const targetAlter = targetMidi - ((targetOctave + 1) * 12 + naturalSemitones[targetStep]);
  if (!Number.isInteger(targetAlter) || Math.abs(targetAlter) > accidentalLimit) {
    diagnostics.push(diagnostic("error", "TRANSPOSITION_ACCIDENTAL_OUT_OF_RANGE", `Transposition of event ${eventLabel} requires accidental ${targetAlter}, beyond the supported +/-${accidentalLimit} range`));
    return pitch;
  }
  return { step: targetStep, alter: targetAlter, octave: targetOctave };
}

function diagnostic(severity: Diagnostic["severity"], code: string, message: string): Diagnostic {
  return { severity, code, message };
}
