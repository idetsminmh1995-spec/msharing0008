import {
  addFractions,
  compareFractions,
  fraction,
  fractionEquals,
  isValidFraction,
  type Fraction,
} from "./fraction.js";
import { isValidPitch, pitchName, samePitch, transposePitch, type Pitch } from "./pitch.js";
import {
  BEAT_UNITS,
  isValidWrittenDuration,
  writtenDurationToFraction,
} from "./duration.js";
import type {
  Barline,
  ChordEvent,
  ChordSymbol,
  Clef,
  Diagnostic,
  Direction,
  GraceNote,
  Instrument,
  KeySignature,
  Lyric,
  Measure,
  NavigationControl,
  NoteEvent,
  Part,
  RestEvent,
  ScoreDocument,
  ScoreEvent,
  Staff,
  Tempo,
  Tie,
  TimeSignature,
  UnpitchedEvent,
  Voice,
} from "./model.js";

const CLEF_SIGNS = new Set(["G", "F", "C", "percussion", "TAB", "none"]);
const DIRECTION_KINDS = new Set(["tempo", "dynamic", "text", "navigation", "pedal", "ottava", "wedge", "rehearsal"]);
const NAVIGATION_KINDS = new Set(["da-capo", "dal-segno", "to-coda", "fine"]);

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

class Validator {
  readonly diagnostics: Diagnostic[] = [];
  private readonly ids = new Map<string, string>();
  private readonly instrumentIds = new Set<string>();
  readonly navigationTargets = new Set<string>();
  readonly pendingNavigationTargets: Array<{ readonly targetId: string; readonly path: string }> = [];

  add(code: string, message: string, path?: string, severity: Diagnostic["severity"] = "error"): void {
    this.diagnostics.push({ code, severity, message, ...(path === undefined ? {} : { path }) });
  }

  checkId(value: unknown, path: string): value is string {
    if (!isNonEmptyString(value)) {
      this.add("MISSING_ID", "A stable non-empty ID is required", path);
      return false;
    }
    const previous = this.ids.get(value);
    if (previous !== undefined) {
      this.add("DUPLICATE_ID", `ID ${value} is already used at ${previous}`, path);
      return false;
    }
    this.ids.set(value, path);
    return true;
  }

  checkFraction(value: unknown, path: string): value is Fraction {
    if (!isValidFraction(value)) {
      this.add("INVALID_FRACTION", "Expected a reduced fraction with a positive denominator", path);
      return false;
    }
    return true;
  }

  checkPitch(value: unknown, path: string): value is Pitch {
    if (!isValidPitch(value)) {
      this.add("INVALID_PITCH", "Pitch must be A-G with an alter from -2 to 2 and an octave from -1 to 9", path);
      return false;
    }
    return true;
  }

  checkWrittenDuration(value: unknown, path: string): boolean {
    if (!isValidWrittenDuration(value)) {
      this.add("INVALID_WRITTEN_DURATION", "Written duration must have a supported base, 0-3 dots and a positive tuplet ratio", path);
      return false;
    }
    return true;
  }

  checkTie(value: unknown, path: string): value is Tie {
    if (!isRecord(value)) {
      this.add("INVALID_TIE", "Tie must be an object", path);
      return false;
    }
    if (value.start !== undefined && typeof value.start !== "boolean") {
      this.add("INVALID_TIE", "Tie start must be a boolean", path);
      return false;
    }
    if (value.stop !== undefined && typeof value.stop !== "boolean") {
      this.add("INVALID_TIE", "Tie stop must be a boolean", path);
      return false;
    }
    if (value.start !== true && value.stop !== true) {
      this.add("INVALID_TIE", "Tie must set start or stop", path);
      return false;
    }
    return true;
  }

  checkTime(value: unknown, path: string): value is TimeSignature {
    if (!isRecord(value)) {
      this.add("INVALID_TIME_SIGNATURE", "Time signature must be an object", path);
      return false;
    }
    if (!isPositiveInteger(value.beats) || !BEAT_UNITS.has(value.beatUnit as number)) {
      this.add("INVALID_TIME_SIGNATURE", "Time signature needs positive beats and a supported beat unit", path);
      return false;
    }
    if (value.symbol !== undefined && value.symbol !== "common" && value.symbol !== "cut") {
      this.add("INVALID_TIME_SIGNATURE", "Time symbol must be common or cut", path);
      return false;
    }
    return true;
  }

  checkClef(value: unknown, path: string): value is Clef {
    if (!isRecord(value) || !CLEF_SIGNS.has(value.sign as string)) {
      this.add("INVALID_CLEF", "Clef sign is not supported", path);
      return false;
    }
    if (value.line !== undefined && (!Number.isInteger(value.line) || (value.line as number) < 1 || (value.line as number) > 5)) {
      this.add("INVALID_CLEF", "Clef line must be 1-5", path);
      return false;
    }
    if (value.octaveChange !== undefined && (!Number.isInteger(value.octaveChange) || (value.octaveChange as number) < -2 || (value.octaveChange as number) > 2)) {
      this.add("INVALID_CLEF", "Clef octave change must be -2 to 2", path);
      return false;
    }
    return true;
  }

  checkKey(value: unknown, path: string): value is KeySignature {
    if (!isRecord(value) || !Number.isInteger(value.fifths) || (value.fifths as number) < -7 || (value.fifths as number) > 7) {
      this.add("INVALID_KEY_SIGNATURE", "Key signature fifths must be an integer from -7 to 7", path);
      return false;
    }
    if (value.mode !== undefined && value.mode !== "major" && value.mode !== "minor") {
      this.add("INVALID_KEY_SIGNATURE", "Key mode must be major or minor", path);
      return false;
    }
    return true;
  }

  checkTempo(value: unknown, path: string): value is Tempo {
    if (!isRecord(value) || typeof value.beatsPerMinute !== "number" || !Number.isFinite(value.beatsPerMinute) || value.beatsPerMinute <= 0) {
      this.add("INVALID_TEMPO", "Tempo must have a positive beats-per-minute value", path);
      return false;
    }
    if (!BEAT_UNITS.has(value.beatUnit as number)) {
      this.add("INVALID_TEMPO", "Tempo beat unit is not supported", path);
      return false;
    }
    if (value.dots !== undefined && (!Number.isInteger(value.dots) || (value.dots as number) < 0 || (value.dots as number) > 3)) {
      this.add("INVALID_TEMPO", "Tempo dots must be 0-3", path);
      return false;
    }
    return true;
  }

  checkDynamics(value: unknown, path: string): void {
    if (!Array.isArray(value)) {
      this.add("INVALID_DYNAMIC", "Dynamics must be an array", path);
      return;
    }
    for (const [index, mark] of value.entries()) {
      if (!isRecord(mark) || !isNonEmptyString(mark.value)) {
        this.add("INVALID_DYNAMIC", "Dynamic mark needs a non-empty value", `${path}[${index}]`);
        continue;
      }
      if (mark.placement !== undefined && mark.placement !== "above" && mark.placement !== "below") {
        this.add("INVALID_DYNAMIC", "Dynamic placement must be above or below", `${path}[${index}]`);
      }
    }
  }

  checkArticulations(value: unknown, path: string): void {
    if (!Array.isArray(value) || value.some((entry) => !isNonEmptyString(entry))) {
      this.add("INVALID_ARTICULATION", "Articulations must be an array of non-empty strings", path);
    }
  }

  checkOrnaments(value: unknown, path: string): void {
    if (!Array.isArray(value) || value.some((entry) => !isNonEmptyString(entry))) {
      this.add("INVALID_ORNAMENT", "Ornaments must be an array of non-empty strings", path);
    }
  }

  checkLyrics(value: unknown, path: string): void {
    if (!Array.isArray(value)) {
      this.add("INVALID_LYRIC", "Lyrics must be an array", path);
      return;
    }
    for (const [index, lyric] of value.entries()) {
      if (!isRecord(lyric) || !isNonEmptyString(lyric.verse) || !isNonEmptyString(lyric.text)) {
        this.add("INVALID_LYRIC", "Lyric needs a non-empty verse and text", `${path}[${index}]`);
        continue;
      }
      if (lyric.syllabic !== undefined && !["single", "begin", "middle", "end"].includes(lyric.syllabic as string)) {
        this.add("INVALID_LYRIC", "Lyric syllabic value is not supported", `${path}[${index}]`);
      }
      if (lyric.extend !== undefined && typeof lyric.extend !== "boolean") {
        this.add("INVALID_LYRIC", "Lyric extend must be a boolean", `${path}[${index}]`);
      }
    }
  }

  checkGrace(value: unknown, path: string): value is GraceNote {
    if (!isRecord(value)) {
      this.add("INVALID_GRACE_NOTE", "Grace note must be an object", path);
      return false;
    }
    if (value.slash !== undefined && typeof value.slash !== "boolean") {
      this.add("INVALID_GRACE_NOTE", "Grace slash must be a boolean", path);
      return false;
    }
    for (const key of ["stealTimePrevious", "stealTimeFollowing", "makeTime"] as const) {
      const candidate = value[key];
      if (candidate !== undefined && !this.checkFraction(candidate, `${path}.${key}`)) return false;
      if (candidate !== undefined && (candidate as Fraction).numerator < 0) {
        this.add("INVALID_GRACE_NOTE", `${key} must not be negative`, `${path}.${key}`);
        return false;
      }
    }
    return true;
  }

  checkDirection(value: unknown, path: string, measureLength: Fraction): value is Direction {
    if (!isRecord(value)) {
      this.add("INVALID_DIRECTION", "Direction must be an object", path);
      return false;
    }
    this.checkId(value.id, `${path}.id`);
    if (!this.checkFraction(value.position, `${path}.position`)) return false;
    if (compareFractions(value.position as Fraction, measureLength) > 0) this.add("INVALID_DIRECTION", "Direction position is after the measure end", `${path}.position`);
    if (!DIRECTION_KINDS.has(value.kind as string)) {
      this.add("INVALID_DIRECTION", "Direction kind is not supported", `${path}.kind`);
      return false;
    }
    if (!isNonEmptyString(value.value)) this.add("INVALID_DIRECTION", "Direction value must not be empty", `${path}.value`);
    if (value.placement !== undefined && value.placement !== "above" && value.placement !== "below") this.add("INVALID_DIRECTION", "Direction placement must be above or below", `${path}.placement`);
    if (value.targetId !== undefined && !isNonEmptyString(value.targetId)) this.add("INVALID_DIRECTION", "Direction targetId must not be empty", `${path}.targetId`);
    if (value.beatUnit !== undefined && !BEAT_UNITS.has(value.beatUnit as number)) this.add("INVALID_DIRECTION", "Direction beat unit is not supported", `${path}.beatUnit`);
    if (value.beatUnitDots !== undefined && (!Number.isInteger(value.beatUnitDots) || (value.beatUnitDots as number) < 0 || (value.beatUnitDots as number) > 3)) this.add("INVALID_DIRECTION", "Direction beat-unit dots must be 0-3", `${path}.beatUnitDots`);
    if (value.pedalType !== undefined && !["start", "stop", "change", "continue"].includes(value.pedalType as string)) this.add("INVALID_DIRECTION", "Pedal type is not supported", `${path}.pedalType`);
    if (value.octaveShift !== undefined) {
      const shift = value.octaveShift;
      if (!isRecord(shift) || ![8, 15, 22].includes(shift.size as number) || (shift.direction !== "up" && shift.direction !== "down")) this.add("INVALID_DIRECTION", "Octave shift needs size 8/15/22 and up/down", `${path}.octaveShift`);
    }
    if (value.wedge !== undefined) {
      const wedge = value.wedge;
      if (!isRecord(wedge) || !["crescendo", "diminuendo", "stop"].includes(wedge.type as string)) this.add("INVALID_DIRECTION", "Wedge type is not supported", `${path}.wedge`);
    }
    if (value.kind === "navigation" && value.targetId !== undefined) this.navigationTargets.add(value.targetId as string);
    return true;
  }

  checkChordSymbol(value: unknown, path: string, measureLength: Fraction): value is ChordSymbol {
    if (!isRecord(value)) {
      this.add("INVALID_CHORD_SYMBOL", "Chord symbol must be an object", path);
      return false;
    }
    this.checkId(value.id, `${path}.id`);
    if (!this.checkFraction(value.position, `${path}.position`)) return false;
    if (compareFractions(value.position as Fraction, measureLength) > 0) this.add("INVALID_CHORD_SYMBOL", "Chord symbol position is after the measure end", `${path}.position`);
    if (!isNonEmptyString(value.value)) this.add("INVALID_CHORD_SYMBOL", "Chord symbol value must not be empty", `${path}.value`);
    if (value.degrees !== undefined && (!Array.isArray(value.degrees) || value.degrees.some((entry) => !isNonEmptyString(entry)))) this.add("INVALID_CHORD_SYMBOL", "Chord symbol degrees must be non-empty strings", `${path}.degrees`);
    return true;
  }

  checkBarline(value: unknown, path: string): value is Barline {
    if (!isRecord(value) || !["left", "right", "middle"].includes(value.location as string)) {
      this.add("INVALID_BARLINE", "Barline location must be left, right or middle", path);
      return false;
    }
    if (value.repeat !== undefined) {
      const repeat = value.repeat;
      if (!isRecord(repeat) || (repeat.direction !== "forward" && repeat.direction !== "backward")) {
        this.add("INVALID_REPEAT", "Repeat direction must be forward or backward", `${path}.repeat`);
      } else if (repeat.times !== undefined && !isPositiveInteger(repeat.times)) {
        this.add("INVALID_REPEAT_TIMES", "Repeat times must be a positive integer", `${path}.repeat.times`);
      }
    }
    if (value.ending !== undefined) {
      const ending = value.ending;
      if (!isRecord(ending) || !isNonEmptyString(ending.number) || !["start", "stop", "discontinue"].includes(ending.type as string)) {
        this.add("INVALID_ENDING", "Ending needs a non-empty number and start/stop/discontinue type", `${path}.ending`);
      }
    }
    return true;
  }

  checkNavigation(value: unknown, path: string): value is NavigationControl {
    if (!isRecord(value) || !NAVIGATION_KINDS.has(value.kind as string)) {
      this.add("INVALID_NAVIGATION", "Navigation kind is not supported", path);
      return false;
    }
    if (value.targetId !== undefined) {
      if (!isNonEmptyString(value.targetId)) this.add("INVALID_NAVIGATION", "Navigation targetId must not be empty", `${path}.targetId`);
      else this.pendingNavigationTargets.push({ targetId: value.targetId, path: `${path}.targetId` });
    }
    return true;
  }

  checkEvent(
    value: unknown,
    path: string,
    measureLength: Fraction,
    transposition: Instrument["transposition"] | undefined,
    instrumentIds: Set<string>,
    ties: Map<string, string[]>,
  ): value is ScoreEvent {
    if (!isRecord(value)) {
      this.add("INVALID_DOCUMENT", "Event must be an object", path);
      return false;
    }
    if (!["note", "rest", "chord", "unpitched"].includes(value.kind as string)) {
      this.add("INVALID_EVENT", "Event kind is not supported", `${path}.kind`);
      return false;
    }
    this.checkId(value.id, `${path}.id`);
    const positionOk = this.checkFraction(value.position, `${path}.position`);
    const durationOk = this.checkFraction(value.duration, `${path}.duration`);
    const writtenOk = this.checkWrittenDuration(value.writtenDuration, `${path}.writtenDuration`);
    if (!positionOk || !durationOk || !writtenOk) return false;
    const position = value.position as Fraction;
    const duration = value.duration as Fraction;
    if (position.numerator < 0) this.add("INVALID_POSITION", "Event position must not be negative", `${path}.position`);
    if (duration.numerator <= 0) this.add("INVALID_DURATION", "Event duration must be positive", `${path}.duration`);
    try {
      const expected = writtenDurationToFraction(value.writtenDuration as never);
      if (!fractionEquals(duration, expected)) this.add("DURATION_MISMATCH", `Duration ${duration.numerator}/${duration.denominator} does not match the written duration ${expected.numerator}/${expected.denominator}`, `${path}.duration`);
    } catch {
      this.add("INVALID_WRITTEN_DURATION", "Written duration cannot be converted", `${path}.writtenDuration`);
    }
    const isGrace = value.kind === "note" && value.grace !== undefined;
    if (!isGrace && duration.numerator > 0 && compareFractions(addFractions(position, duration), measureLength) > 0) {
      this.add("MEASURE_OVERFLOW", "Event ends after the measure end", path);
    }
    if (value.kind === "note") {
      const note = value as unknown as NoteEvent;
      if (this.checkPitch(note.pitch, `${path}.pitch`)) {
        this.checkSoundingPitch(note.soundingPitch, note.pitch, transposition, `${path}.soundingPitch`);
      }
      if (note.tie !== undefined) this.checkTie(note.tie, `${path}.tie`);
      if (note.grace !== undefined) this.checkGrace(note.grace, `${path}.grace`);
      if (note.dynamics !== undefined) this.checkDynamics(note.dynamics, `${path}.dynamics`);
      if (note.articulations !== undefined) this.checkArticulations(note.articulations, `${path}.articulations`);
      if (note.ornaments !== undefined) this.checkOrnaments(note.ornaments, `${path}.ornaments`);
      if (note.lyrics !== undefined) this.checkLyrics(note.lyrics, `${path}.lyrics`);
      this.recordTie(note.tie, `pitch:${isValidPitch(note.pitch) ? pitchName(note.pitch) : "unknown"}`, `${path}.tie`, ties);
    } else if (value.kind === "rest") {
      if (value.tie !== undefined) this.add("TIE_ON_REST", "A rest cannot carry a tie", `${path}.tie`);
    } else if (value.kind === "chord") {
      const chord = value as unknown as ChordEvent;
      if (!Array.isArray(chord.tones) || chord.tones.length === 0) {
        this.add("INVALID_CHORD", "A chord needs at least one tone", `${path}.tones`);
      } else {
        for (const [index, tone] of chord.tones.entries()) {
          if (!isRecord(tone)) {
            this.add("INVALID_CHORD", "Chord tone must be an object", `${path}.tones[${index}]`);
            continue;
          }
          this.checkId(tone.id, `${path}.tones[${index}].id`);
          if (this.checkPitch(tone.pitch, `${path}.tones[${index}].pitch`)) {
            this.checkSoundingPitch(tone.soundingPitch, tone.pitch, transposition, `${path}.tones[${index}].soundingPitch`);
          }
          if (tone.tie !== undefined) this.checkTie(tone.tie, `${path}.tones[${index}].tie`);
          this.recordTie(tone.tie, `pitch:${isValidPitch(tone.pitch) ? pitchName(tone.pitch) : "unknown"}`, `${path}.tones[${index}].tie`, ties);
        }
      }
      if (chord.dynamics !== undefined) this.checkDynamics(chord.dynamics, `${path}.dynamics`);
      if (chord.articulations !== undefined) this.checkArticulations(chord.articulations, `${path}.articulations`);
      if (chord.ornaments !== undefined) this.checkOrnaments(chord.ornaments, `${path}.ornaments`);
      if (chord.lyrics !== undefined) this.checkLyrics(chord.lyrics, `${path}.lyrics`);
    } else {
      const unpitched = value as unknown as UnpitchedEvent;
      if (!isNonEmptyString(unpitched.instrumentId)) this.add("MISSING_INSTRUMENT", "Unpitched note needs an instrument identity", `${path}.instrumentId`);
      else if (!instrumentIds.has(unpitched.instrumentId)) this.add("BROKEN_INSTRUMENT_REFERENCE", `Instrument ${unpitched.instrumentId} is not declared`, `${path}.instrumentId`);
      if (unpitched.tie !== undefined) this.checkTie(unpitched.tie, `${path}.tie`);
      this.recordTie(unpitched.tie, `instrument:${unpitched.instrumentId}`, `${path}.tie`, ties);
      if (unpitched.dynamics !== undefined) this.checkDynamics(unpitched.dynamics, `${path}.dynamics`);
      if (unpitched.articulations !== undefined) this.checkArticulations(unpitched.articulations, `${path}.articulations`);
      if (unpitched.ornaments !== undefined) this.checkOrnaments(unpitched.ornaments, `${path}.ornaments`);
      if (unpitched.lyrics !== undefined) this.checkLyrics(unpitched.lyrics, `${path}.lyrics`);
    }
    return true;
  }

  private checkSoundingPitch(value: unknown, written: Pitch, transposition: Instrument["transposition"] | undefined, path: string): void {
    if (value === undefined) {
      if (transposition !== undefined) this.add("MISSING_SOUNDING_PITCH", "A transposing instrument note needs a sounding pitch", path);
      return;
    }
    if (!this.checkPitch(value, path)) return;
    const expected = transposition === undefined ? written : transposePitch(written, transposition);
    if (!samePitch(value, expected)) this.add("SOUNDING_PITCH_MISMATCH", `Sounding pitch should be ${pitchName(expected)}`, path);
  }

  private recordTie(value: unknown, key: string, path: string, ties: Map<string, string[]>): void {
    if (!isRecord(value) || (value.start !== true && value.stop !== true)) return;
    const stack = ties.get(key) ?? [];
    if (value.stop === true) {
      const previous = stack.pop();
      if (previous === undefined) this.add("UNMATCHED_TIE_STOP", "Tie stop has no matching tie start", path);
    }
    if (value.start === true) stack.push(path);
    ties.set(key, stack);
  }

  checkMeasure(
    value: unknown,
    path: string,
    currentTime: TimeSignature,
    transposition: Instrument["transposition"] | undefined,
    instrumentIds: Set<string>,
    pendingTies: Map<string, Map<string, string[]>>,
    endingState: { readonly active: Set<string>; readonly forwardSeen: { value: boolean } },
  ): { readonly time: TimeSignature; readonly length: Fraction } {
    if (!isRecord(value)) {
      this.add("INVALID_DOCUMENT", "Measure must be an object", path);
      return { time: currentTime, length: fraction(currentTime.beats, currentTime.beatUnit) };
    }
    this.checkId(value.id, `${path}.id`);
    if (!isNonEmptyString(value.number)) this.add("INVALID_MEASURE", "Measure number must not be empty", `${path}.number`);
    let time = currentTime;
    if (value.attributes !== undefined) {
      const attributes = value.attributes;
      if (!isRecord(attributes)) this.add("INVALID_ATTRIBUTES", "Measure attributes must be an object", `${path}.attributes`);
      else {
        if (attributes.time !== undefined && this.checkTime(attributes.time, `${path}.attributes.time`)) time = attributes.time;
        if (attributes.clef !== undefined) this.checkClef(attributes.clef, `${path}.attributes.clef`);
        if (attributes.key !== undefined) this.checkKey(attributes.key, `${path}.attributes.key`);
        if (attributes.tempo !== undefined) this.checkTempo(attributes.tempo, `${path}.attributes.tempo`);
      }
    }
    let length = fraction(time.beats, time.beatUnit);
    if (value.length !== undefined) {
      if (this.checkFraction(value.length, `${path}.length`) && (value.length as Fraction).numerator > 0) length = value.length as Fraction;
      else this.add("INVALID_MEASURE_LENGTH", "Measure length must be a positive fraction", `${path}.length`);
    }
    if (!Array.isArray(value.voices)) {
      this.add("INVALID_MEASURE", "Measure voices must be an array", `${path}.voices`);
      return { time, length };
    }
    for (const [voiceIndex, voice] of value.voices.entries()) {
      if (!isRecord(voice)) {
        this.add("INVALID_VOICE", "Voice must be an object", `${path}.voices[${voiceIndex}]`);
        continue;
      }
      this.checkId(voice.id, `${path}.voices[${voiceIndex}].id`);
      if (!isPositiveInteger(voice.number)) this.add("INVALID_VOICE", "Voice number must be a positive integer", `${path}.voices[${voiceIndex}].number`);
      if (!Array.isArray(voice.events)) {
        this.add("INVALID_VOICE", "Voice events must be an array", `${path}.voices[${voiceIndex}].events`);
        continue;
      }
      const tieMap = pendingTies.get(String(voice.number)) ?? new Map<string, string[]>();
      pendingTies.set(String(voice.number), tieMap);
      let previousPosition: Fraction | undefined;
      let previousEnd: Fraction | undefined;
      for (const [eventIndex, event] of voice.events.entries()) {
        const eventPath = `${path}.voices[${voiceIndex}].events[${eventIndex}]`;
        this.checkEvent(event, eventPath, length, transposition, instrumentIds, tieMap);
        if (!isRecord(event) || !isValidFraction(event.position) || !isValidFraction(event.duration)) continue;
        const isGrace = event.kind === "note" && event.grace !== undefined;
        if (isGrace) continue;
        const position = event.position as Fraction;
        if (previousPosition !== undefined && compareFractions(position, previousPosition) < 0) this.add("EVENT_ORDER", "Events must be in position order", `${eventPath}.position`);
        if (previousEnd !== undefined && compareFractions(position, previousEnd) < 0) this.add("VOICE_OVERLAP", "Voice events overlap", `${eventPath}.position`);
        previousPosition = position;
        previousEnd = addFractions(position, event.duration as Fraction);
      }
    }
    if (Array.isArray(value.barlines)) for (const [index, barline] of value.barlines.entries()) {
      this.checkBarline(barline, `${path}.barlines[${index}]`);
      if (isRecord(barline) && isRecord(barline.repeat) && barline.repeat.direction === "backward" && !endingState.forwardSeen.value) this.add("REPEAT_WITHOUT_START", "A backward repeat has no earlier forward repeat", `${path}.barlines[${index}].repeat`);
      if (isRecord(barline) && isRecord(barline.repeat) && barline.repeat.direction === "forward") endingState.forwardSeen.value = true;
      if (isRecord(barline) && isRecord(barline.ending) && isNonEmptyString(barline.ending.number) && (barline.ending.type === "start" || barline.ending.type === "stop" || barline.ending.type === "discontinue")) {
        const number = barline.ending.number;
        if (barline.ending.type === "start") endingState.active.add(number);
        else if (!endingState.active.delete(number)) this.add("ENDING_WITHOUT_START", `Ending ${number} stops without a start`, `${path}.barlines[${index}].ending`);
      }
    }
    if (Array.isArray(value.directions)) for (const [index, direction] of value.directions.entries()) this.checkDirection(direction, `${path}.directions[${index}]`, length);
    if (Array.isArray(value.chordSymbols)) for (const [index, symbol] of value.chordSymbols.entries()) this.checkChordSymbol(symbol, `${path}.chordSymbols[${index}]`, length);
    if (Array.isArray(value.navigation)) for (const [index, control] of value.navigation.entries()) this.checkNavigation(control, `${path}.navigation[${index}]`);
    return { time, length };
  }
}

function validateInstrument(value: unknown, path: string, validator: Validator, instrumentIds: Set<string>): void {
  if (!isRecord(value)) {
    validator.add("INVALID_DOCUMENT", "Instrument must be an object", path);
    return;
  }
  validator.checkId(value.id, `${path}.id`);
  if (isNonEmptyString(value.id)) instrumentIds.add(value.id);
  if (!isNonEmptyString(value.name)) validator.add("INVALID_INSTRUMENT", "Instrument name must not be empty", `${path}.name`);
  if (value.percussion !== undefined && typeof value.percussion !== "boolean") validator.add("INVALID_INSTRUMENT", "Instrument percussion must be a boolean", `${path}.percussion`);
  if (value.transposition !== undefined) {
    if (!isRecord(value.transposition) || !Number.isInteger(value.transposition.chromatic)) {
      validator.add("INVALID_TRANSPOSITION", "Transposition needs an integer chromatic value", `${path}.transposition`);
    } else if (value.transposition.diatonic !== undefined && !Number.isInteger(value.transposition.diatonic)) {
      validator.add("INVALID_TRANSPOSITION", "Transposition diatonic value must be an integer", `${path}.transposition.diatonic`);
    }
  }
}

function validateStaff(value: unknown, path: string, validator: Validator, instrumentIds: Set<string>, transposition: Instrument["transposition"] | undefined): void {
  if (!isRecord(value)) {
    validator.add("INVALID_DOCUMENT", "Staff must be an object", path);
    return;
  }
  validator.checkId(value.id, `${path}.id`);
  if (!isPositiveInteger(value.number)) validator.add("INVALID_STAFF", "Staff number must be a positive integer", `${path}.number`);
  if (value.lines !== undefined && (!Number.isInteger(value.lines) || (value.lines as number) < 1 || (value.lines as number) > 20)) validator.add("INVALID_STAFF", "Staff lines must be 1-20", `${path}.lines`);
  if (!Array.isArray(value.measures)) {
    validator.add("INVALID_STAFF", "Staff measures must be an array", `${path}.measures`);
    return;
  }
  let currentTime: TimeSignature = { beats: 4, beatUnit: 4 };
  let timeSeen = false;
  const pendingTies = new Map<string, Map<string, string[]>>();
  const endingState = { active: new Set<string>(), forwardSeen: { value: false } };
  for (const [index, measure] of value.measures.entries()) {
    if (isRecord(measure) && isRecord(measure.attributes) && measure.attributes.time !== undefined) timeSeen = true;
    const result = validator.checkMeasure(measure, `${path}.measures[${index}]`, currentTime, transposition, instrumentIds, pendingTies, endingState);
    currentTime = result.time;
    if (index === 0 && !timeSeen) validator.add("MISSING_TIME_SIGNATURE", "No time signature; 4/4 is used", `${path}.measures[0]`, "warning");
  }
  if (endingState.active.size > 0) for (const number of endingState.active) validator.add("ENDING_WITHOUT_STOP", `Ending ${number} has no stop`, path);
  for (const [voice, ties] of pendingTies) for (const [key, paths] of ties) for (const tiePath of paths) validator.add("UNMATCHED_TIE_START", `Tie start in voice ${voice} for ${key} has no stop`, tiePath);
}

export function validateScore(score: ScoreDocument): readonly Diagnostic[] {
  const validator = new Validator();
  const root = score as unknown;
  if (!isRecord(root)) {
    validator.add("INVALID_DOCUMENT", "Score must be an object");
    return validator.diagnostics;
  }
  validator.checkId(root.id, "id");
  if (root.schemaVersion !== 1) validator.add("UNSUPPORTED_SCHEMA_VERSION", "Only schema version 1 is supported", "schemaVersion");
  if (!Array.isArray(root.instruments)) {
    validator.add("INVALID_DOCUMENT", "Score instruments must be an array", "instruments");
  }
  const instrumentIds = new Set<string>();
  if (Array.isArray(root.instruments)) for (const [index, instrument] of root.instruments.entries()) validateInstrument(instrument, `instruments[${index}]`, validator, instrumentIds);
  if (!Array.isArray(root.parts)) {
    validator.add("INVALID_DOCUMENT", "Score parts must be an array", "parts");
    return validator.diagnostics;
  }
  for (const [partIndex, part] of root.parts.entries()) {
    const path = `parts[${partIndex}]`;
    if (!isRecord(part)) {
      validator.add("INVALID_DOCUMENT", "Part must be an object", path);
      continue;
    }
    validator.checkId(part.id, `${path}.id`);
    if (!isNonEmptyString(part.name)) validator.add("INVALID_PART", "Part name must not be empty", `${path}.name`);
    let transposition: Instrument["transposition"] | undefined;
    if (part.instrumentId !== undefined) {
      if (!isNonEmptyString(part.instrumentId)) validator.add("INVALID_PART", "Part instrumentId must not be empty", `${path}.instrumentId`);
      else if (!instrumentIds.has(part.instrumentId)) validator.add("BROKEN_INSTRUMENT_REFERENCE", `Instrument ${part.instrumentId} is not declared`, `${path}.instrumentId`);
      else {
        const instrument = (root.instruments as readonly Instrument[]).find((candidate) => candidate.id === part.instrumentId);
        transposition = instrument?.transposition;
      }
    }
    if (!Array.isArray(part.staves)) {
      validator.add("INVALID_PART", "Part staves must be an array", `${path}.staves`);
      continue;
    }
    for (const [staffIndex, staff] of part.staves.entries()) validateStaff(staff, `${path}.staves[${staffIndex}]`, validator, instrumentIds, transposition);
  }
  for (const pending of validator.pendingNavigationTargets) {
    if (!validator.navigationTargets.has(pending.targetId)) validator.add("BROKEN_NAVIGATION_TARGET", `Navigation target ${pending.targetId} is not declared`, pending.path);
  }
  return validator.diagnostics;
}
