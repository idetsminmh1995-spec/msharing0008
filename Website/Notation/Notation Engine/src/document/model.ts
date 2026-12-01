import type { Diagnostic } from "../diagnostics.js";
import {
  duration,
  durationValue,
  type Clef,
  type KeySignature,
  type Meter,
  type Pitch,
  type Tempo,
  type TupletRatio,
  type WrittenDuration,
} from "../music/primitives.js";

export interface NoteEvent {
  readonly kind: "note";
  readonly id: string;
  readonly duration: WrittenDuration;
  readonly pitch: Pitch;
  readonly tuplet?: TupletRatio;
  readonly tieStart?: boolean;
  readonly tieStop?: boolean;
}

export interface RestEvent {
  readonly kind: "rest";
  readonly id: string;
  readonly duration: WrittenDuration;
  readonly tuplet?: TupletRatio;
}

export interface ChordEvent {
  readonly kind: "chord";
  readonly id: string;
  readonly duration: WrittenDuration;
  readonly pitches: readonly Pitch[];
  readonly tuplet?: TupletRatio;
}

export type ScoreEvent = NoteEvent | RestEvent | ChordEvent;

export interface Voice {
  readonly id: string;
  readonly events: readonly ScoreEvent[];
}

export interface Measure {
  readonly id: string;
  readonly number: number;
  readonly meter: Meter;
  readonly clef: Clef;
  readonly keySignature: KeySignature;
  readonly tempo?: Tempo;
  readonly voices: readonly Voice[];
}

export interface Staff {
  readonly id: string;
  readonly name: string;
  readonly measures: readonly Measure[];
}

export interface Part {
  readonly id: string;
  readonly name: string;
  readonly staves: readonly Staff[];
}

export interface ScoreDocument {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly title: string;
  readonly parts: readonly Part[];
}

export interface CreateScoreOptions {
  readonly id?: string;
  readonly title?: string;
  readonly partName?: string;
  readonly meter?: Meter;
  readonly clef?: Clef;
  readonly keySignature?: KeySignature;
}

export function createScore(options: CreateScoreOptions = {}): ScoreDocument {
  const meter = options.meter ?? { beats: 4, beatUnit: 4 };
  const clef = options.clef ?? { sign: "G", line: 2 };
  const keySignature = options.keySignature ?? { fifths: 0, mode: "major" };
  const measure: Measure = {
    id: "measure-1",
    number: 1,
    meter,
    clef,
    keySignature,
    voices: [{ id: "voice-1", events: [] }],
  };
  const staff: Staff = {
    id: "staff-1",
    name: options.partName ?? "Staff 1",
    measures: [measure],
  };
  const part: Part = {
    id: "part-1",
    name: options.partName ?? "Part 1",
    staves: [staff],
  };
  return {
    schemaVersion: 1,
    id: options.id ?? "score-1",
    title: options.title ?? "Untitled score",
    parts: [part],
  };
}

export function validateScore(document: ScoreDocument): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const ids = new Set<string>();
  for (const part of document.parts) {
    checkUniqueId(part.id, "part", ids, diagnostics);
    for (const staff of part.staves) {
      checkUniqueId(staff.id, "staff", ids, diagnostics);
      for (const measure of staff.measures) {
        checkUniqueId(measure.id, "measure", ids, diagnostics);
        validatePositiveInteger(measure.number, `measure ${measure.id} number`, diagnostics);
        validateMeter(measure.meter, measure.id, diagnostics);
        for (const voice of measure.voices) {
          checkUniqueId(voice.id, "voice", ids, diagnostics);
          let totalDuration = 0;
          for (const event of voice.events) {
            checkUniqueId(event.id, "event", ids, diagnostics);
            validateDuration(event.duration, event.id, diagnostics);
            totalDuration += durationValue(event.duration);
            if (event.kind === "chord" && event.pitches.length === 0) {
              diagnostics.push({
                severity: "error",
                code: "EMPTY_CHORD",
                message: `Chord ${event.id} must contain at least one pitch`,
              });
            }
          }
          const expectedDuration = measure.meter.beats / measure.meter.beatUnit;
          if (totalDuration > expectedDuration) {
            diagnostics.push({
              severity: "error",
              code: "MEASURE_OVERFULL",
              message: `Voice ${voice.id} exceeds measure ${measure.id} duration`,
            });
          }
        }
      }
    }
  }
  return diagnostics;
}

export function serializeScore(document: ScoreDocument): string {
  return JSON.stringify(document);
}

function checkUniqueId(
  id: string,
  kind: string,
  ids: Set<string>,
  diagnostics: Diagnostic[],
): void {
  if (ids.has(id)) {
    diagnostics.push({
      severity: "error",
      code: "DUPLICATE_ID",
      message: `Duplicate ${kind} id: ${id}`,
    });
  }
  ids.add(id);
}

function validatePositiveInteger(value: number, label: string, diagnostics: Diagnostic[]): void {
  if (!Number.isInteger(value) || value <= 0) {
    diagnostics.push({ severity: "error", code: "INVALID_INTEGER", message: `${label} must be positive` });
  }
}

function validateMeter(meter: Meter, measureId: string, diagnostics: Diagnostic[]): void {
  validatePositiveInteger(meter.beats, `measure ${measureId} beats`, diagnostics);
  validatePositiveInteger(meter.beatUnit, `measure ${measureId} beat unit`, diagnostics);
}

function validateDuration(
  value: WrittenDuration,
  eventId: string,
  diagnostics: Diagnostic[],
): void {
  try {
    const normalized = duration(value.numerator, value.denominator);
    if (normalized.numerator !== value.numerator || normalized.denominator !== value.denominator) {
      diagnostics.push({
        severity: "warning",
        code: "NON_NORMALIZED_DURATION",
        message: `Event ${eventId} duration is not normalized`,
      });
    }
  } catch (error: unknown) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_DURATION",
      message: error instanceof Error ? error.message : `Event ${eventId} has invalid duration`,
    });
  }
}
