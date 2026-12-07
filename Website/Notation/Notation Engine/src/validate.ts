import { addFractions, compareFractions, fractionEquals, fractionToNumber, isValidFraction } from "./fraction.js";
import { isValidPitch, type Pitch } from "./pitch.js";
import { isValidWrittenDuration, writtenDurationToFraction } from "./duration.js";
import type {
  ChordEvent, Diagnostic, NoteEvent, ScoreDocument, ScoreEvent, Tie,
} from "./model.js";
import { SCHEMA_VERSION } from "./model.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function checkTie(value: unknown): value is Tie {
  if (!isRecord(value)) return false;
  if (value.start !== undefined && typeof value.start !== "boolean") return false;
  if (value.stop !== undefined && typeof value.stop !== "boolean") return false;
  return value.start === true || value.stop === true;
}

class Validator {
  readonly diagnostics: Diagnostic[] = [];
  private readonly ids = new Map<string, string>();
  readonly instrumentIds = new Set<string>();

  add(code: string, message: string, path?: string, severity: Diagnostic["severity"] = "error"): void {
    this.diagnostics.push({ code, severity, message, ...(path === undefined ? {} : { path }) });
  }

  id(value: unknown, path: string): value is string {
    if (!isNonEmptyString(value)) {
      this.add("MISSING_ID", "A stable non-empty ID is required", path);
      return false;
    }
    if (this.ids.has(value)) {
      this.add("DUPLICATE_ID", `ID ${value} is already used at ${this.ids.get(value)}`, path);
      return false;
    }
    this.ids.set(value, path);
    return true;
  }

  fraction(value: unknown, path: string): boolean {
    if (!isValidFraction(value)) {
      this.add("INVALID_FRACTION", "Expected a reduced fraction with a positive denominator", path);
      return false;
    }
    return true;
  }

  pitch(value: unknown, path: string): value is Pitch {
    if (!isValidPitch(value)) {
      this.add("INVALID_PITCH", "Pitch must be A-G with an alter from -2 to 2 and an octave from -1 to 9", path);
      return false;
    }
    return true;
  }

  event(event: ScoreEvent, path: string): void {
    this.id(event.id, `${path}.id`);
    this.fraction(event.position, `${path}.position`);
    this.fraction(event.duration, `${path}.duration`);
    if (!isValidWrittenDuration(event.writtenDuration)) {
      this.add("INVALID_WRITTEN_DURATION", "Written duration must have a supported base, 0-3 dots and a positive tuplet ratio", `${path}.writtenDuration`);
    } else if (isValidFraction(event.duration) && event.grace !== true) {
      const expected = writtenDurationToFraction(event.writtenDuration);
      if (!fractionEquals(event.duration, expected)) this.add("DURATION_MISMATCH", "Duration does not match the written duration", `${path}.duration`);
    }
    if (event.kind === "note") {
      this.pitch(event.pitch, `${path}.pitch`);
      this.pitch(event.soundingPitch, `${path}.soundingPitch`);
      if (event.tie !== undefined && !checkTie(event.tie)) this.add("INVALID_TIE", "Tie must set start or stop", `${path}.tie`);
    } else if (event.kind === "chord") {
      const chord = event as ChordEvent;
      if (chord.tones.length === 0) this.add("EMPTY_CHORD", "A chord must have at least one tone", `${path}.tones`);
      for (const [index, tone] of chord.tones.entries()) {
        if (!this.id(tone.id, `${path}.tones[${index}].id`)) continue;
        this.pitch(tone.pitch, `${path}.tones[${index}].pitch`);
        this.pitch(tone.soundingPitch, `${path}.tones[${index}].soundingPitch`);
        if (tone.tie !== undefined && !checkTie(tone.tie)) this.add("INVALID_TIE", "Tie must set start or stop", `${path}.tones[${index}].tie`);
      }
    }
  }

  measureTime(attributes: { readonly time?: { readonly beats: number; readonly beatUnit: number } } | undefined): number | undefined {
    if (attributes?.time === undefined) return undefined;
    const { beats, beatUnit } = attributes.time;
    if (!Number.isInteger(beats) || beats <= 0 || ![1, 2, 4, 8, 16, 32, 64, 128].includes(beatUnit)) return undefined;
    return beats / beatUnit;
  }
}

export function validateScore(score: ScoreDocument): readonly Diagnostic[] {
  const validator = new Validator();
  if (!isRecord(score)) {
    validator.add("INVALID_SCORE", "Score must be an object");
    return validator.diagnostics;
  }
  if (score.schemaVersion !== SCHEMA_VERSION) validator.add("UNSUPPORTED_SCHEMA_VERSION", `Expected schema version ${SCHEMA_VERSION}`, "schemaVersion");
  validator.id(score.id, "id");
  if (score.parts.length === 0) validator.add("EMPTY_SCORE", "Score must have at least one part", "parts");
  for (const [instrumentIndex, instrument] of score.instruments.entries()) {
    if (validator.id(instrument.id, `instruments[${instrumentIndex}].id`)) validator.instrumentIds.add(instrument.id);
    if (!isNonEmptyString(instrument.name)) validator.add("MISSING_INSTRUMENT_NAME", "Instrument name is required", `instruments[${instrumentIndex}].name`);
  }
  for (const [partIndex, part] of score.parts.entries()) {
    const partPath = `parts[${partIndex}]`;
    if (!validator.id(part.id, `${partPath}.id`)) continue;
    if (!isNonEmptyString(part.name)) validator.add("MISSING_PART_NAME", "Part name is required", `${partPath}.name`);
    if (part.instrumentId !== undefined && !validator.instrumentIds.has(part.instrumentId)) validator.add("BROKEN_INSTRUMENT_REFERENCE", "Part instrumentId is not declared", `${partPath}.instrumentId`);
    if (part.staves.length === 0) validator.add("EMPTY_PART", "Part must have at least one staff", `${partPath}.staves`);
    const staffMeasureCounts = new Set<number>();
    for (const [staffIndex, staff] of part.staves.entries()) {
      const staffPath = `${partPath}.staves[${staffIndex}]`;
      if (!validator.id(staff.id, `${staffPath}.id`)) continue;
      staffMeasureCounts.add(staff.measures.length);
      let inheritedTime: { readonly beats: number; readonly beatUnit: number } | undefined;
      for (const [measureIndex, measure] of staff.measures.entries()) {
        const measurePath = `${staffPath}.measures[${measureIndex}]`;
        if (!validator.id(measure.id, `${measurePath}.id`)) continue;
        if (!isNonEmptyString(measure.number)) validator.add("MISSING_MEASURE_NUMBER", "Measure number is required", `${measurePath}.number`);
        if (measure.attributes?.time !== undefined) inheritedTime = measure.attributes.time;
        const measureLength = measure.length ?? (inheritedTime === undefined ? undefined : { numerator: inheritedTime.beats, denominator: inheritedTime.beatUnit });
        if (measure.length !== undefined) validator.fraction(measure.length, `${measurePath}.length`);
        if (measure.voices.length === 0) validator.add("EMPTY_MEASURE", "Measure must have at least one voice", `${measurePath}.voices`);
        for (const [voiceIndex, voice] of measure.voices.entries()) {
          const voicePath = `${measurePath}.voices[${voiceIndex}]`;
          if (!validator.id(voice.id, `${voicePath}.id`)) continue;
          if (!Number.isInteger(voice.number) || voice.number <= 0) validator.add("INVALID_VOICE_NUMBER", "Voice number must be a positive integer", `${voicePath}.number`);
          const sorted = [...voice.events].sort((left, right) => compareFractions(left.position, right.position));
          for (const [eventIndex, event] of sorted.entries()) validator.event(event, `${voicePath}.events[${eventIndex}]`);
          for (let index = 1; index < sorted.length; index += 1) {
            const previous = sorted[index - 1]!;
            const current = sorted[index]!;
            if (!isValidFraction(previous.position) || !isValidFraction(previous.duration) || !isValidFraction(current.position)) continue;
            if (compareFractions(addFractions(previous.position, previous.duration), current.position) > 0) {
              validator.add("VOICE_OVERLAP", `Event ${current.id} starts before ${previous.id} ends`, `${voicePath}.events[${index}]`);
            }
          }
          if (measureLength !== undefined) {
            const length = { numerator: measureLength.numerator, denominator: measureLength.denominator };
            for (const event of voice.events) {
              if (!isValidFraction(event.position) || !isValidFraction(event.duration)) continue;
              if (compareFractions(addFractions(event.position, event.duration), length) > 0) {
                validator.add("MEASURE_OVERFLOW", `Event ${event.id} extends past the measure`, `${voicePath}.events`);
              }
            }
          }
        }
      }
    }
    if (staffMeasureCounts.size > 1) validator.add("MEASURE_COUNT_MISMATCH", "Staves in one part have different measure counts", `${partPath}.staves`);
  }
  return validator.diagnostics;
}

export function isValidScore(score: ScoreDocument): boolean {
  return validateScore(score).every((diagnostic) => diagnostic.severity !== "error");
}
