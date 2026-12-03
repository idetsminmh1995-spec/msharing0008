import type { Diagnostic } from "../diagnostics.js";
import type { ChordEvent, InstrumentMetadata, NoteEvent, ScoreDocument, ScoreEvent } from "../document/model.js";
import type { KeySignature, Pitch, PitchStep } from "./primitives.js";

export interface TranspositionInterval {
  /** Chromatic movement in semitones. */
  readonly chromaticSemitones: number;
  /** Diatonic movement in letter steps; supplied separately to preserve spelling. */
  readonly diatonicSteps: number;
}

export type KeySignaturePolicy = "preserve" | "transpose";

export interface TranspositionOptions {
  readonly keySignaturePolicy?: KeySignaturePolicy;
  /** Overrides a part's declared range policy; absent means its metadata policy or `warn`. */
  readonly rangePolicy?: "ignore" | "warn" | "error";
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

/** Transpose a score by an explicit chromatic/diatonic interval, immutably and atomically. */
export function transposeScore(
  document: ScoreDocument,
  interval: TranspositionInterval,
  options: TranspositionOptions = {},
): TranspositionResult {
  const diagnostics: Diagnostic[] = [];
  if (!Number.isInteger(interval.chromaticSemitones) || !Number.isInteger(interval.diatonicSteps)) {
    return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_INTERVAL", "Chromatic semitones and diatonic steps must be integers")] };
  }
  const accidentalLimit = options.accidentalLimit ?? 2;
  const octaveRange = options.octaveRange ?? { minimum: -1, maximum: 9 };
  if (!Number.isFinite(accidentalLimit) || accidentalLimit < 0 || !Number.isInteger(octaveRange.minimum) || !Number.isInteger(octaveRange.maximum) || octaveRange.minimum > octaveRange.maximum) {
    return { document, diagnostics: [diagnostic("error", "INVALID_TRANSPOSITION_BOUNDS", "Transposition accidental and octave bounds are invalid")] };
  }
  if (options.keySignaturePolicy !== undefined && options.keySignaturePolicy !== "preserve" && options.keySignaturePolicy !== "transpose") {
    return { document, diagnostics: [diagnostic("error", "INVALID_KEY_SIGNATURE_POLICY", "Key signature policy must be preserve or transpose")] };
  }

  const transposeEvent = (event: ScoreEvent, instrument: InstrumentMetadata | undefined): ScoreEvent => {
    if (event.kind === "rest") return event;
    const applyRangePolicy = (pitch: Pitch, eventLabel: string): Pitch => {
      const result = transposePitch(pitch, interval, accidentalLimit, octaveRange, eventLabel, diagnostics);
      const policy = options.rangePolicy ?? instrument?.rangePolicy ?? "warn";
      const range = instrument?.range;
      if (policy !== "ignore" && range !== undefined && !withinRange(result, range.lowest, range.highest)) {
        diagnostics.push(diagnostic(policy === "error" ? "error" : "warning", "INSTRUMENT_RANGE_EXCEEDED", `Transposition of event ${eventLabel} leaves the declared written range for instrument ${instrument?.name ?? "<unnamed>"}`));
      }
      return result;
    };
    const graceNotes = event.graceNotes?.map((grace, index) => ({
      ...grace,
      pitch: applyRangePolicy(grace.pitch, `${event.id}-grace-${index + 1}`),
    }));
    if (event.kind === "note") return { ...event, pitch: applyRangePolicy(event.pitch, event.id), ...(graceNotes === undefined ? {} : { graceNotes }) } satisfies NoteEvent;
    return {
      ...event,
      pitches: event.pitches.map((pitch, index) => applyRangePolicy(pitch, `${event.id}[${index}]`)),
      ...(graceNotes === undefined ? {} : { graceNotes }),
    } satisfies ChordEvent;
  };
  const fifthsDelta = 7 * interval.chromaticSemitones - 12 * interval.diatonicSteps;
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
          voices: measure.voices.map((voice) => ({ ...voice, events: voice.events.map((event) => transposeEvent(event, part.instrument)) })),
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
      : { chromaticSemitones: -interval.chromaticSemitones, diatonicSteps: -interval.diatonicSteps };
    const result = transposeScore({ ...document, parts: [part] }, selected, {
      ...options,
      // The declared instrument bounds are written-pitch bounds, not concert-pitch bounds.
      ...(direction === "written-to-concert" ? { rangePolicy: "ignore" as const } : {}),
    });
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

function withinRange(pitch: Pitch, lowest: Pitch, highest: Pitch): boolean {
  const value = midiValue(pitch);
  return Number.isFinite(value) && value >= midiValue(lowest) && value <= midiValue(highest);
}

function midiValue(pitch: Pitch): number {
  return (pitch.octave + 1) * 12 + naturalSemitones[pitch.step] + pitch.alter;
}
