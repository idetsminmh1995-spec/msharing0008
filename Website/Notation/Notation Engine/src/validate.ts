import { addFractions, compareFractions, fractionEquals, fractionToNumber, isValidFraction } from "./fraction.js";
import { isValidPitch, type Pitch } from "./pitch.js";
import { isValidWrittenDuration, writtenDurationToFraction } from "./duration.js";
import type {
  ChordEvent, Diagnostic, NoteEvent, ScoreDocument, ScoreEvent, Tie,
} from "./model.js";
import { SCHEMA_VERSION, isStaffDisplay } from "./model.js";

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

const ACCIDENTAL_DISPLAYS = new Set(["normal", "cautionary", "editorial", "parentheses"]);
const GUITAR_TECHNIQUE_KINDS = new Set(["bend", "hammer-on", "pull-off", "vibrato", "slide", "palm-mute", "let-ring", "harmonic", "dead-note", "ghost-note", "tap", "whammy-bar"]);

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

  accidentalDisplay(value: unknown, path: string): void {
    if (value !== undefined && !ACCIDENTAL_DISPLAYS.has(value as string)) {
      this.add("INVALID_ACCIDENTAL_DISPLAY", "Accidental display must be normal, cautionary, editorial or parentheses", path);
    }
  }

  strings(value: unknown, path: string): void {
    if (value === undefined) return;
    if (!Array.isArray(value) || value.some((item) => !isNonEmptyString(item))) {
      this.add("INVALID_STRING_LIST", "Expected a list of non-empty strings", path);
    }
  }

  guitarTechniques(value: unknown, path: string): void {
    if (value === undefined) return;
    if (!Array.isArray(value)) {
      this.add("INVALID_GUITAR_TECHNIQUES", "Expected a list of guitar techniques", path);
      return;
    }
    for (const [index, technique] of value.entries()) {
      if (!isRecord(technique) || !GUITAR_TECHNIQUE_KINDS.has(technique.kind as string)) {
        this.add("INVALID_GUITAR_TECHNIQUE", "Guitar technique must have a supported kind", `${path}[${index}]`);
      } else {
        if (technique.alter !== undefined && (typeof technique.alter !== "number" || !Number.isFinite(technique.alter))) {
          this.add("INVALID_GUITAR_TECHNIQUE", "Guitar technique bend alter must be finite", `${path}[${index}].alter`);
        }
        if (technique.type !== undefined && technique.type !== "start" && technique.type !== "stop" && technique.type !== "continue") {
          this.add("INVALID_GUITAR_TECHNIQUE", "Guitar technique type must be start, stop or continue", `${path}[${index}].type`);
        }
        if (technique.number !== undefined && (typeof technique.number !== "number" || !Number.isInteger(technique.number) || technique.number < 1)) {
          this.add("INVALID_GUITAR_TECHNIQUE", "Guitar technique number must be a positive integer", `${path}[${index}].number`);
        }
        if (technique.direction !== undefined && technique.direction !== "up" && technique.direction !== "down") {
          this.add("INVALID_GUITAR_TECHNIQUE", "Guitar technique direction must be up or down", `${path}[${index}].direction`);
        }
        if (technique.hand !== undefined && technique.hand !== "left" && technique.hand !== "right") {
          this.add("INVALID_GUITAR_TECHNIQUE", "Guitar technique hand must be left or right", `${path}[${index}].hand`);
        }
        if (technique.placement !== undefined && technique.placement !== "above" && technique.placement !== "below") {
          this.add("INVALID_GUITAR_TECHNIQUE", "Guitar technique placement must be above or below", `${path}[${index}].placement`);
        }
      }
    }
  }

  chordFrame(value: unknown, path: string): void {
    if (!isRecord(value)) {
      this.add("INVALID_CHORD_FRAME", "Chord frame must be an object", path);
      return;
    }
    const strings = value.strings;
    const frets = value.frets;
    if (!Number.isInteger(strings) || (strings as number) < 1 || (strings as number) > 24) {
      this.add("INVALID_CHORD_FRAME", "Chord frame strings must be an integer from 1 to 24", `${path}.strings`);
    }
    if (!Number.isInteger(frets) || (frets as number) < 1 || (frets as number) > 24) {
      this.add("INVALID_CHORD_FRAME", "Chord frame frets must be an integer from 1 to 24", `${path}.frets`);
    }
    if (value.firstFret !== undefined && (!Number.isInteger(value.firstFret) || (value.firstFret as number) < 1)) {
      this.add("INVALID_CHORD_FRAME", "Chord frame firstFret must be a positive integer", `${path}.firstFret`);
    }
    if (value.barres !== undefined && (!Array.isArray(value.barres) || value.barres.some((fret) => !Number.isInteger(fret) || fret < 1))) {
      this.add("INVALID_CHORD_FRAME", "Chord frame barres must be an array of positive integers", `${path}.barres`);
    }
    if (!Array.isArray(value.notes) || value.notes.length === 0) {
      this.add("INVALID_CHORD_FRAME", "Chord frame must contain at least one frame note", `${path}.notes`);
      return;
    }
    for (const [index, note] of value.notes.entries()) {
      const notePath = `${path}.notes[${index}]`;
      if (!isRecord(note)) {
        this.add("INVALID_CHORD_FRAME", "Chord frame note must be an object", notePath);
        continue;
      }
      if (!Number.isInteger(note.string) || (note.string as number) < 1 || (note.string as number) > (strings as number)) {
        this.add("INVALID_CHORD_FRAME", "Chord frame note string is outside the frame", `${notePath}.string`);
      }
      if (note.fret !== null && (!Number.isInteger(note.fret) || (note.fret as number) < 0)) {
        this.add("INVALID_CHORD_FRAME", "Chord frame note fret must be null or a non-negative integer", `${notePath}.fret`);
      }
      if (note.fingering !== undefined && !isNonEmptyString(note.fingering)) {
        this.add("INVALID_CHORD_FRAME", "Chord frame note fingering must be a non-empty string", `${notePath}.fingering`);
      }
    }
  }

  event(event: ScoreEvent, path: string): void {
    this.id(event.id, `${path}.id`);
    this.fraction(event.position, `${path}.position`);
    this.fraction(event.duration, `${path}.duration`);
    if (!isValidWrittenDuration(event.writtenDuration)) {
      this.add("INVALID_WRITTEN_DURATION", "Written duration must have a supported base, 0-3 dots and a positive tuplet ratio", `${path}.writtenDuration`);
    } else if (isValidFraction(event.duration) && event.grace !== true && event.durationStated !== true) {
      const expected = writtenDurationToFraction(event.writtenDuration);
      if (!fractionEquals(event.duration, expected)) this.add("DURATION_MISMATCH", "Duration does not match the written duration", `${path}.duration`);
    }
    if (event.kind === "note") {
      this.pitch(event.pitch, `${path}.pitch`);
      this.pitch(event.soundingPitch, `${path}.soundingPitch`);
      this.accidentalDisplay(event.accidentalDisplay, `${path}.accidentalDisplay`);
      this.strings(event.fingering, `${path}.fingering`);
      this.guitarTechniques(event.guitarTechniques, `${path}.guitarTechniques`);
      if (event.tie !== undefined && !checkTie(event.tie)) this.add("INVALID_TIE", "Tie must set start or stop", `${path}.tie`);
    } else if (event.kind === "chord") {
      const chord = event as ChordEvent;
      this.strings(chord.fingering, `${path}.fingering`);
      this.guitarTechniques(chord.guitarTechniques, `${path}.guitarTechniques`);
      if (!Array.isArray(chord.tones)) {
        this.add("INVALID_CHORD", "A chord must have a tones array", `${path}.tones`);
      } else if (chord.tones.length === 0) this.add("EMPTY_CHORD", "A chord must have at least one tone", `${path}.tones`);
      for (const [index, tone] of (Array.isArray(chord.tones) ? chord.tones : []).entries()) {
        if (!isRecord(tone)) {
          this.add("INVALID_CHORD", "A chord tone must be an object", `${path}.tones[${index}]`);
          continue;
        }
        if (!this.id(tone.id, `${path}.tones[${index}].id`)) continue;
        this.pitch(tone.pitch, `${path}.tones[${index}].pitch`);
        this.pitch(tone.soundingPitch, `${path}.tones[${index}].soundingPitch`);
        this.accidentalDisplay(tone.accidentalDisplay, `${path}.tones[${index}].accidentalDisplay`);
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

export function validateScore(score: unknown): readonly Diagnostic[] {
  const validator = new Validator();
  if (!isRecord(score)) {
    validator.add("INVALID_SCORE", "Score must be an object");
    return validator.diagnostics;
  }
  const record = score as Record<string, unknown>;
  if (record.schemaVersion !== SCHEMA_VERSION) validator.add("UNSUPPORTED_SCHEMA_VERSION", `Expected schema version ${SCHEMA_VERSION}`, "schemaVersion");
  validator.id(record.id, "id");
  const parts = Array.isArray(record.parts) ? record.parts : [];
  const instruments = Array.isArray(record.instruments) ? record.instruments : [];
  if (!Array.isArray(record.parts)) validator.add("INVALID_SCORE", "Score.parts must be an array", "parts");
  if (!Array.isArray(record.instruments)) validator.add("INVALID_SCORE", "Score.instruments must be an array", "instruments");
  if (parts.length === 0) validator.add("EMPTY_SCORE", "Score must have at least one part", "parts");
  for (const [instrumentIndex, instrument] of instruments.entries()) {
    if (!isRecord(instrument)) {
      validator.add("INVALID_SCORE", "Instrument must be an object", `instruments[${instrumentIndex}]`);
      continue;
    }
    if (validator.id(instrument.id, `instruments[${instrumentIndex}].id`)) validator.instrumentIds.add(instrument.id as string);
    if (!isNonEmptyString(instrument.name)) validator.add("MISSING_INSTRUMENT_NAME", "Instrument name is required", `instruments[${instrumentIndex}].name`);
  }
  for (const [partIndex, partValue] of parts.entries()) {
    const partPath = `parts[${partIndex}]`;
    if (!isRecord(partValue)) {
      validator.add("INVALID_SCORE", "Part must be an object", partPath);
      continue;
    }
    const part = partValue as unknown as ScoreDocument["parts"][number];
    if (!validator.id(part.id, `${partPath}.id`)) continue;
    if (!isNonEmptyString(part.name)) validator.add("MISSING_PART_NAME", "Part name is required", `${partPath}.name`);
    if (part.instrumentId !== undefined && !validator.instrumentIds.has(part.instrumentId)) validator.add("BROKEN_INSTRUMENT_REFERENCE", "Part instrumentId is not declared", `${partPath}.instrumentId`);
    if (part.stringSetup !== undefined) {
      const setup = part.stringSetup;
      if (!Number.isInteger(setup.count) || setup.count < 1 || setup.count > 24) validator.add("INVALID_STRING_SETUP", "String setup count must be an integer from 1 to 24", `${partPath}.stringSetup.count`);
      if (!Array.isArray(setup.tuning) || setup.tuning.length !== setup.count) validator.add("INVALID_STRING_SETUP", "String setup tuning must list one pitch per string", `${partPath}.stringSetup.tuning`);
      else for (const [toneIndex, tone] of setup.tuning.entries()) validator.pitch(tone, `${partPath}.stringSetup.tuning[${toneIndex}]`);
      if (setup.capo !== undefined && (!Number.isInteger(setup.capo) || setup.capo < 0 || setup.capo > 24)) validator.add("INVALID_STRING_SETUP", "String setup capo must be an integer from 0 to 24", `${partPath}.stringSetup.capo`);
    }
    if (!Array.isArray(part.staves)) {
      validator.add("INVALID_SCORE", "Part.staves must be an array", `${partPath}.staves`);
      continue;
    }
    if (part.staves.length === 0) validator.add("EMPTY_PART", "Part must have at least one staff", `${partPath}.staves`);
    const staffMeasureCounts = new Set<number>();
    for (const [staffIndex, staffValue] of part.staves.entries()) {
      const staffPath = `${partPath}.staves[${staffIndex}]`;
      if (!isRecord(staffValue)) {
        validator.add("INVALID_SCORE", "Staff must be an object", staffPath);
        continue;
      }
      const staff = staffValue as unknown as ScoreDocument["parts"][number]["staves"][number];
      if (!validator.id(staff.id, `${staffPath}.id`)) continue;
      if (staff.display !== undefined && !isStaffDisplay(staff.display)) validator.add("INVALID_STAFF_DISPLAY", "Staff.display must be standard, tab, both, slash or numbered", `${staffPath}.display`);
      if (!Array.isArray(staff.measures)) {
        validator.add("INVALID_SCORE", "Staff.measures must be an array", `${staffPath}.measures`);
        continue;
      }
      staffMeasureCounts.add(staff.measures.length);
      let inheritedTime: { readonly beats: number; readonly beatUnit: number } | undefined;
      for (const [measureIndex, measureValue] of staff.measures.entries()) {
        const measurePath = `${staffPath}.measures[${measureIndex}]`;
        if (!isRecord(measureValue)) {
          validator.add("INVALID_SCORE", "Measure must be an object", measurePath);
          continue;
        }
        const measure = measureValue as unknown as ScoreDocument["parts"][number]["staves"][number]["measures"][number];
        if (!validator.id(measure.id, `${measurePath}.id`)) continue;
        if (!isNonEmptyString(measure.number)) validator.add("MISSING_MEASURE_NUMBER", "Measure number is required", `${measurePath}.number`);
        if (measure.attributes?.time !== undefined) inheritedTime = measure.attributes.time;
        const measureLength = measure.length ?? (inheritedTime === undefined ? undefined : { numerator: inheritedTime.beats, denominator: inheritedTime.beatUnit });
        if (measure.length !== undefined) validator.fraction(measure.length, `${measurePath}.length`);
        if (measure.chordSymbols !== undefined && !Array.isArray(measure.chordSymbols)) {
          validator.add("INVALID_SCORE", "Measure.chordSymbols must be an array", `${measurePath}.chordSymbols`);
        }
        for (const [symbolIndex, symbol] of (Array.isArray(measure.chordSymbols) ? measure.chordSymbols : []).entries()) {
          const symbolPath = `${measurePath}.chordSymbols[${symbolIndex}]`;
          if (!isRecord(symbol)) {
            validator.add("INVALID_CHORD_SYMBOL", "Chord symbol must be an object", symbolPath);
            continue;
          }
          if (!validator.id(symbol.id, `${symbolPath}.id`)) continue;
          validator.fraction(symbol.position, `${symbolPath}.position`);
          if (!isNonEmptyString(symbol.value)) validator.add("MISSING_CHORD_SYMBOL", "Chord symbol value is required", `${symbolPath}.value`);
          if (symbol.placement !== undefined && symbol.placement !== "above" && symbol.placement !== "below") {
            validator.add("INVALID_CHORD_SYMBOL", "Chord symbol placement must be above or below", `${symbolPath}.placement`);
          }
          if (symbol.frame !== undefined) validator.chordFrame(symbol.frame, `${symbolPath}.frame`);
        }
        if (!Array.isArray(measure.voices)) {
          validator.add("INVALID_SCORE", "Measure.voices must be an array", `${measurePath}.voices`);
          continue;
        }
        if (measure.voices.length === 0) validator.add("EMPTY_MEASURE", "Measure must have at least one voice", `${measurePath}.voices`);
        for (const [voiceIndex, voiceValue] of measure.voices.entries()) {
          const voicePath = `${measurePath}.voices[${voiceIndex}]`;
          if (!isRecord(voiceValue)) {
            validator.add("INVALID_SCORE", "Voice must be an object", voicePath);
            continue;
          }
          const voice = voiceValue as unknown as ScoreDocument["parts"][number]["staves"][number]["measures"][number]["voices"][number];
          if (!validator.id(voice.id, `${voicePath}.id`)) continue;
          if (!Number.isInteger(voice.number) || voice.number <= 0) validator.add("INVALID_VOICE_NUMBER", "Voice number must be a positive integer", `${voicePath}.number`);
          if (!Array.isArray(voice.events)) {
            validator.add("INVALID_SCORE", "Voice.events must be an array", `${voicePath}.events`);
            continue;
          }
          const sorted = [...voice.events].filter((event): event is ScoreEvent => {
            if (isRecord(event)) return true;
            validator.add("INVALID_EVENT", "Event must be an object", `${voicePath}.events`);
            return false;
          }).sort((left, right) => isValidFraction(left.position) && isValidFraction(right.position)
            ? compareFractions(left.position, right.position)
            : 0);
          for (const [eventIndex, event] of sorted.entries()) validator.event(event, `${voicePath}.events[${eventIndex}]`);
          for (let index = 1; index < sorted.length; index += 1) {
            const previous = sorted[index - 1]!;
            const current = sorted[index]!;
            if (!isValidFraction(previous.position) || !isValidFraction(previous.duration) || !isValidFraction(current.position)) continue;
            if (isValidFraction(current.duration) && current.duration.numerator === 0) continue;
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
