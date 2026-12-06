import type { Diagnostic } from "../diagnostics.js";
import { resolveChordQuality } from "../music/chords.js";
import {
  addTimingPositions,
  compareTimingPositions,
  duration,
  durationValue,
  effectiveTimingDuration,
  timingPosition,
  timingPositionValue,
  type Clef,
  type KeySignature,
  type Meter,
  type Pitch,
  type Tempo,
  type TimingPosition,
  type TupletRatio,
  type WrittenDuration,
} from "../music/primitives.js";

const instrumentFamilies = new Set<InstrumentFamily>(["keyboard", "percussion", "plucked", "strings", "woodwind", "brass", "voice", "other"]);
const instrumentConventions = new Set<InstrumentConvention>(["violin", "viola", "cello", "double-bass", "orchestral-strings"]);
const supportedStringTechniques = new Set<StringTechnique>(["up-bow", "down-bow", "natural-harmonic", "snap-pizzicato", "open-string"]);

export interface LyricSyllable {
  readonly verse: string;
  readonly text: string;
  readonly syllabic?: "single" | "begin" | "middle" | "end";
  readonly elision?: string;
  readonly extend?: "start" | "continue" | "stop";
}

export type ArticulationPlacement = "above" | "below";
export type NoteheadShapeName =
  | "normal"
  | "x"
  | "diamond"
  | "triangle"
  | "inverted-triangle"
  | "square"
  | "rectangle"
  | "slash"
  | "circle-x"
  | "circled"
  | "slashed"
  | "back-slashed"
  | "plus"
  | "cluster"
  | "arrow-up"
  | "arrow-down"
  | "shape-do"
  | "shape-re"
  | "shape-mi"
  | "shape-fa"
  | "shape-fa-up"
  | "shape-so"
  | "shape-la"
  | "shape-ti"
  | "none";
export type NoteheadFill = "solid" | "void";
export type StringTechnique = "up-bow" | "down-bow" | "natural-harmonic" | "snap-pizzicato" | "open-string";
export type ChordSymbolDegreeType = "alter" | "add" | "subtract";

export interface ChordSymbolDegree {
  readonly degree: number;
  readonly alter: number;
  /** Omitted means `alter` for backwards-compatible score documents. */
  readonly type?: ChordSymbolDegreeType;
}

export interface GraceNote {
  readonly pitch: Pitch;
  readonly slash?: boolean;
  /** Percentage of the preceding principal note's duration, in MusicXML's 0–100 scale. */
  readonly stealTimePrevious?: number;
  /** Percentage of the following principal note's duration, in MusicXML's 0–100 scale. */
  readonly stealTimeFollowing?: number;
  /** Fixed grace duration in whole-note units; retained as a rational without advancing the score cursor. */
  readonly makeTime?: WrittenDuration;
}

export interface BeamMarker {
  readonly number: number;
  readonly value: "begin" | "continue" | "end" | "forward hook" | "backward hook";
}

export interface TremoloMark {
  readonly marks: 1 | 2 | 3 | 4 | 5;
  readonly type: "single" | "start" | "stop";
}

export type OrnamentName = "trill" | "mordent" | "inverted-mordent" | "turn" | "inverted-turn" | "delayed-turn" | "delayed-inverted-turn" | "vertical-turn" | "shake" | "haydn";

export type FermataType = "normal" | "angled" | "square" | "double-angled" | "double-square" | "double-dot" | "half-curve" | "curlew";

export interface FermataMark {
  readonly type: FermataType;
  readonly placement?: "above" | "below";
}

export interface NoteEvent {
  readonly kind: "note";
  readonly id: string;
  readonly duration: WrittenDuration;
  readonly onset?: number;
  readonly onsetPosition?: TimingPosition;
  readonly pitch: Pitch;
  /** SMuFL notehead shape selected by the file or the mapping layer. */
  readonly notehead?: NoteheadShapeName;
  /** A file-level solid/void override for the duration-derived notehead fill. */
  readonly noteheadFill?: NoteheadFill;
  /** MusicXML beam level retained for explicitly grouped cross-staff beams. */
  readonly beamMarkers?: readonly BeamMarker[];
  /** MusicXML staff number that owns this voice when the notehead is routed elsewhere. */
  readonly crossStaffFrom?: number;
  readonly graceNotes?: readonly GraceNote[];
  readonly tuplet?: TupletRatio;
  readonly fermatas?: readonly FermataMark[];
  readonly ornaments?: readonly OrnamentName[];
  readonly tremolo?: TremoloMark;
  readonly wavyLine?: "start" | "stop" | "continue";
  readonly tieStart?: boolean;
  readonly tieStop?: boolean;
  readonly slurStart?: boolean;
  readonly slurStop?: boolean;
  readonly articulations?: readonly string[];
  readonly articulationPlacement?: ArticulationPlacement;
  readonly stringTechniques?: readonly StringTechnique[];
  readonly lyrics?: readonly string[];
  readonly lyricSyllables?: readonly LyricSyllable[];
  readonly text?: string;
  readonly tablature?: TablaturePosition;
}

export interface RestEvent {
  readonly kind: "rest";
  readonly id: string;
  readonly duration: WrittenDuration;
  readonly onset?: number;
  readonly onsetPosition?: TimingPosition;
  readonly beamMarkers?: readonly BeamMarker[];
  readonly tuplet?: TupletRatio;
  readonly fermatas?: readonly FermataMark[];
}

export interface UnpitchedEvent {
  readonly kind: "unpitched";
  readonly id: string;
  readonly duration: WrittenDuration;
  readonly onset?: number;
  readonly onsetPosition?: TimingPosition;
  readonly displayStep: Pitch["step"];
  readonly displayOctave: number;
  /** SMuFL notehead shape; a file-level shape overrides the percussion mapping. */
  readonly notehead?: NoteheadShapeName;
  /** A file-level solid/void override for the duration-derived notehead fill. */
  readonly noteheadFill?: NoteheadFill;
  readonly instrumentId?: string;
  readonly articulations?: readonly string[];
  readonly articulationPlacement?: ArticulationPlacement;
  readonly tuplet?: TupletRatio;
  readonly fermatas?: readonly FermataMark[];
  readonly ornaments?: readonly OrnamentName[];
  readonly tremolo?: TremoloMark;
  readonly wavyLine?: "start" | "stop" | "continue";
}

export interface ChordEvent {
  readonly kind: "chord";
  readonly id: string;
  readonly duration: WrittenDuration;
  readonly onset?: number;
  readonly onsetPosition?: TimingPosition;
  readonly pitches: readonly Pitch[];
  /** SMuFL notehead shape selected by the file or the mapping layer. */
  readonly notehead?: NoteheadShapeName;
  /** A file-level solid/void override for the duration-derived notehead fill. */
  readonly noteheadFill?: NoteheadFill;
  /** MusicXML beam level retained for explicitly grouped cross-staff beams. */
  readonly beamMarkers?: readonly BeamMarker[];
  /** MusicXML staff number that owns this voice when the notehead is routed elsewhere. */
  readonly crossStaffFrom?: number;
  readonly graceNotes?: readonly GraceNote[];
  readonly pitchTies?: readonly Readonly<{ readonly tieStart?: boolean; readonly tieStop?: boolean }>[];
  readonly slurStart?: boolean;
  readonly slurStop?: boolean;
  readonly tuplet?: TupletRatio;
  readonly fermatas?: readonly FermataMark[];
  readonly ornaments?: readonly OrnamentName[];
  readonly articulations?: readonly string[];
  readonly articulationPlacement?: ArticulationPlacement;
  readonly stringTechniques?: readonly StringTechnique[];
  readonly lyrics?: readonly string[];
  readonly lyricSyllables?: readonly LyricSyllable[];
  readonly text?: string;
  readonly tablaturePositions?: readonly TablaturePosition[];
}

export type ScoreEvent = NoteEvent | RestEvent | UnpitchedEvent | ChordEvent;

export interface DirectionMark {
  readonly id: string;
  readonly kind: "tempo" | "dynamic" | "text" | "navigation" | "pedal" | "ottava";
  readonly value: string;
  readonly placement?: "above" | "below";
  /** Metronome beat-unit denominator (1, 2, 4, 8, 16, 32). */
  readonly beatUnit?: number;
  readonly beatUnitDots?: number;
  /** Optional MusicXML navigation target label for segno/coda marks. */
  readonly targetId?: string;
  /** MusicXML direction onset within the measure. */
  readonly onsetPosition?: TimingPosition;
}

export interface NavigationControl {
  readonly kind: "da-capo" | "dal-segno" | "to-coda" | "fine";
  /** Optional MusicXML target label; omitted labels resolve to the first matching target. */
  readonly targetId?: string;
}

/** A bounded same-measure crescendo or diminuendo span. */
export interface DynamicHairpinSpan {
  readonly id: string;
  readonly number: number;
  readonly type: "crescendo" | "diminuendo";
  readonly startPosition: TimingPosition;
  readonly endPosition: TimingPosition;
  /** Set when the wedge starts in an earlier measure and ends in this measure. */
  readonly startMeasureId?: string;
  readonly placement?: "above" | "below";
}

export interface Voice {
  readonly id: string;
  readonly label?: string;
  readonly events: readonly ScoreEvent[];
}

export interface BarlineMark {
  readonly location: "left" | "middle" | "right";
  readonly repeat?: Readonly<{ readonly direction: "forward" | "backward"; readonly times?: number }>;
  readonly ending?: Readonly<{ readonly number: string; readonly type: "start" | "stop" | "discontinue" }>;
}

export interface ChordSymbol {
  readonly id: string;
  readonly onsetPosition: TimingPosition;
  readonly staffNumber: number;
  readonly root: Readonly<{ readonly step: Pitch["step"]; readonly alter: number }>;
  readonly quality: string;
  readonly alterations?: readonly ChordSymbolDegree[];
  readonly bass?: Readonly<{ readonly step: Pitch["step"]; readonly alter: number }>;
}

export interface Measure {
  readonly id: string;
  readonly number: number;
  readonly meter: Meter;
  readonly clef: Clef;
  readonly keySignature: KeySignature;
  readonly tempo?: Tempo;
  readonly directions?: readonly DirectionMark[];
  readonly navigationControls?: readonly NavigationControl[];
  readonly hairpins?: readonly DynamicHairpinSpan[];
  readonly barlines?: readonly BarlineMark[];
  readonly chordSymbols?: readonly ChordSymbol[];
  readonly voices: readonly Voice[];
}

export interface Staff {
  readonly id: string;
  readonly name: string;
  readonly measures: readonly Measure[];
  readonly notationKind?: "standard" | "tablature";
  /** Tuning is ordered by MusicXML staff line number. */
  readonly tuning?: readonly Pitch[];
}

export interface TablaturePosition {
  readonly string: number;
  readonly fret: number;
  readonly techniques?: readonly ("hammer-on" | "pull-off" | "slide" | "bend")[];
  /** Derived semantic link to the matching standard-notation event. */
  readonly linkedEventId?: string;
}

export type InstrumentFamily = "keyboard" | "percussion" | "plucked" | "strings" | "woodwind" | "brass" | "voice" | "other";

/** Optional instrument facts; transposition is written pitch to concert pitch. */
export type InstrumentConvention = "violin" | "viola" | "cello" | "double-bass" | "orchestral-strings";

export interface InstrumentMetadata {
  readonly name: string;
  readonly family: InstrumentFamily;
  /** Bounded M Sharing convention profile inferred from an owned string-family name subset. */
  readonly convention?: InstrumentConvention;
  /** Optional inclusive written-pitch range; this is policy metadata, not a tablature model. */
  readonly range?: Readonly<{ readonly lowest: Pitch; readonly highest: Pitch }>;
  readonly transposition?: Readonly<{ readonly chromaticSemitones: number; readonly diatonicSteps: number; readonly octaveChange?: number }>;
}

export interface InstrumentDeclaration {
  readonly id: string;
  readonly name: string;
}

export interface Part {
  readonly id: string;
  readonly name: string;
  readonly staves: readonly Staff[];
  readonly instrument?: InstrumentMetadata;
  readonly instrumentDeclarations?: readonly InstrumentDeclaration[];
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

export interface ScoreParseResult {
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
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
  if (document.schemaVersion !== 1) {
    diagnostics.push({
      severity: "error",
      code: "UNSUPPORTED_SCHEMA_VERSION",
      message: `Unsupported score schema version: ${String(document.schemaVersion)}`,
    });
  }
  if (document.id.trim().length === 0) {
    diagnostics.push({ severity: "error", code: "EMPTY_SCORE_ID", message: "Score id must not be empty" });
  }
  if (document.title.trim().length === 0) {
    diagnostics.push({ severity: "warning", code: "EMPTY_SCORE_TITLE", message: "Score title is empty" });
  }
  if (document.parts.length === 0) {
    diagnostics.push({ severity: "error", code: "SCORE_WITHOUT_PART", message: "Score must contain at least one part" });
  }
  for (const part of document.parts) {
    checkUniqueId(part.id, "part", ids, diagnostics);
    const instrumentDeclarationIds = new Set<string>();
    for (const declaration of part.instrumentDeclarations ?? []) {
      if (declaration.id.trim().length === 0) diagnostics.push({ severity: "error", code: "EMPTY_SCORE_INSTRUMENT_ID", message: `Part ${part.id} has an empty score-instrument id` });
      else if (instrumentDeclarationIds.has(declaration.id)) diagnostics.push({ severity: "error", code: "DUPLICATE_SCORE_INSTRUMENT_ID", message: `Part ${part.id} repeats score-instrument id ${declaration.id}` });
      instrumentDeclarationIds.add(declaration.id);
      if (declaration.name.trim().length === 0) diagnostics.push({ severity: "error", code: "EMPTY_SCORE_INSTRUMENT_NAME", message: `Score-instrument ${declaration.id} name must not be empty` });
    }
    if (part.instrument !== undefined) {
      if (part.instrument.name.trim().length === 0) diagnostics.push({ severity: "error", code: "EMPTY_INSTRUMENT_NAME", message: `Part ${part.id} instrument name must not be empty` });
      if (!instrumentFamilies.has(part.instrument.family)) {
        diagnostics.push({ severity: "error", code: "UNSUPPORTED_INSTRUMENT_FAMILY", message: `Part ${part.id} instrument family is unsupported` });
      }
      if (part.instrument.convention !== undefined && !instrumentConventions.has(part.instrument.convention)) {
        diagnostics.push({ severity: "error", code: "UNSUPPORTED_INSTRUMENT_CONVENTION", message: `Part ${part.id} instrument convention is unsupported` });
      }
      if (part.instrument.range !== undefined) {
        validatePitch(part.instrument.range.lowest, `${part.id}-instrument-range-lowest`, diagnostics);
        validatePitch(part.instrument.range.highest, `${part.id}-instrument-range-highest`, diagnostics);
        if (isValidPitch(part.instrument.range.lowest) && isValidPitch(part.instrument.range.highest) && pitchMidi(part.instrument.range.lowest) > pitchMidi(part.instrument.range.highest)) {
          diagnostics.push({ severity: "error", code: "INVALID_INSTRUMENT_RANGE", message: `Part ${part.id} instrument range lowest pitch must not exceed highest pitch` });
        }
      }
      if (part.instrument.transposition !== undefined && (!Number.isInteger(part.instrument.transposition.chromaticSemitones) || !Number.isInteger(part.instrument.transposition.diatonicSteps) || (part.instrument.transposition.octaveChange !== undefined && !Number.isInteger(part.instrument.transposition.octaveChange)))) {
        diagnostics.push({ severity: "error", code: "INVALID_INSTRUMENT_TRANSPOSITION", message: `Part ${part.id} instrument transposition must use integer chromatic, diatonic, and octave intervals` });
      }
      validateInstrumentRange(part, diagnostics);
    }
    if (part.staves.length === 0) {
      diagnostics.push({
        severity: "error",
        code: "PART_WITHOUT_STAFF",
        message: `Part ${part.id} must contain at least one staff`,
      });
    }
    if (part.instrument?.family === "keyboard") {
      if (part.staves.length > 2) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_KEYBOARD_STAFF_LAYOUT", message: `Keyboard part ${part.id} has ${part.staves.length} staves; the supported piano policy is one or two staves` });
      if (part.staves.length === 2 && part.staves[0]?.measures.length !== part.staves[1]?.measures.length) diagnostics.push({ severity: "error", code: "KEYBOARD_STAFF_MEASURE_MISMATCH", message: `Keyboard part ${part.id} requires aligned measure counts across its two staves` });
    }
    for (const staff of part.staves) validateTablatureStaff(staff, diagnostics);
    for (const [staffIndex, staff] of part.staves.entries()) {
      checkUniqueId(staff.id, "staff", ids, diagnostics);
      if (staff.measures.length === 0) {
        diagnostics.push({
          severity: "error",
          code: "STAFF_WITHOUT_MEASURE",
          message: `Staff ${staff.id} must contain at least one measure`,
        });
      }
      const openEndings = new Set<string>();
      for (const measure of staff.measures) {
        checkUniqueId(measure.id, "measure", ids, diagnostics);
        for (const symbol of measure.chordSymbols ?? []) {
          checkUniqueId(symbol.id, "chord symbol", ids, diagnostics);
          if (!isValidTimingPosition(symbol.onsetPosition)) diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_ONSET", message: `Chord symbol ${symbol.id} onset must be a non-negative rational value` });
          if (!Number.isInteger(symbol.staffNumber) || symbol.staffNumber < 1) diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_STAFF", message: `Chord symbol ${symbol.id} staff number must be positive` });
          if (!("ABCDEFG" as string).includes(symbol.root.step) || !Number.isFinite(symbol.root.alter)) diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_ROOT", message: `Chord symbol ${symbol.id} has an invalid root` });
          if (symbol.quality.trim().length === 0) diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_QUALITY", message: `Chord symbol ${symbol.id} quality must not be empty` });
          else if (!resolveChordQuality(symbol.quality).supported) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_CHORD_SYMBOL_QUALITY", message: `Chord symbol ${symbol.id} quality ${symbol.quality} is outside the bounded MusicXML quality registry` });
          if (symbol.bass !== undefined && (!("ABCDEFG" as string).includes(symbol.bass.step) || !Number.isFinite(symbol.bass.alter))) diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_BASS", message: `Chord symbol ${symbol.id} has an invalid bass note` });
          for (const alteration of symbol.alterations ?? []) {
            if (!Number.isInteger(alteration.degree) || alteration.degree < 1 || alteration.degree > 13 || !Number.isFinite(alteration.alter) || (alteration.type !== undefined && !["alter", "add", "subtract"].includes(alteration.type))) diagnostics.push({ severity: "error", code: "INVALID_CHORD_SYMBOL_ALTERATION", message: `Chord symbol ${symbol.id} has an invalid degree alteration` });
          }
        }
        for (const hairpin of measure.hairpins ?? []) {
          checkUniqueId(hairpin.id, "dynamic hairpin", ids, diagnostics);
          if (!Number.isSafeInteger(hairpin.number) || hairpin.number < 1) diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_NUMBER", message: `Hairpin ${hairpin.id} number must be a positive integer` });
          if (hairpin.type !== "crescendo" && hairpin.type !== "diminuendo") diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_TYPE", message: `Hairpin ${hairpin.id} type must be crescendo or diminuendo` });
          if (!isValidTimingPosition(hairpin.startPosition) || !isValidTimingPosition(hairpin.endPosition)) diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_POSITION", message: `Hairpin ${hairpin.id} positions must be non-negative rational values` });
          else if (compareTimingPositions(hairpin.endPosition, hairpin.startPosition) <= 0) diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_SPAN", message: `Hairpin ${hairpin.id} end must follow its start` });
          else if (hairpin.startMeasureId === undefined && Number.isInteger(measure.meter.beats) && measure.meter.beats > 0 && Number.isInteger(measure.meter.beatUnit) && measure.meter.beatUnit > 0 && compareTimingPositions(hairpin.endPosition, timingPosition(measure.meter.beats, measure.meter.beatUnit)) > 0) diagnostics.push({ severity: "error", code: "HAIRPIN_OUTSIDE_MEASURE", message: `Hairpin ${hairpin.id} ends after measure ${measure.id}` });
          if (hairpin.startMeasureId !== undefined && hairpin.startMeasureId.trim().length === 0) diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_START_MEASURE", message: `Hairpin ${hairpin.id} start measure reference must not be empty` });
          if (hairpin.placement !== undefined && hairpin.placement !== "above" && hairpin.placement !== "below") diagnostics.push({ severity: "error", code: "INVALID_HAIRPIN_PLACEMENT", message: `Hairpin ${hairpin.id} placement must be above or below` });
        }
        const hairpins = measure.hairpins ?? [];
        for (let index = 0; index < hairpins.length; index += 1) for (let otherIndex = index + 1; otherIndex < hairpins.length; otherIndex += 1) {
          const first = hairpins[index];
          const second = hairpins[otherIndex];
          if (first === undefined || second === undefined || first.number !== second.number) continue;
          if (![first.startPosition, first.endPosition, second.startPosition, second.endPosition].every(isValidTimingPosition)) continue;
          if (compareTimingPositions(first.endPosition, first.startPosition) <= 0 || compareTimingPositions(second.endPosition, second.startPosition) <= 0) continue;
          if (compareTimingPositions(first.startPosition, second.endPosition) < 0 && compareTimingPositions(second.startPosition, first.endPosition) < 0) diagnostics.push({ severity: "error", code: "OVERLAPPING_HAIRPIN_NUMBER", message: `Overlapping hairpins ${first.id} and ${second.id} reuse wedge number ${first.number}` });
        }
        for (const direction of measure.directions ?? []) {
          checkUniqueId(direction.id, "direction", ids, diagnostics);
          if (direction.kind !== "tempo" && direction.kind !== "dynamic" && direction.kind !== "text" && direction.kind !== "navigation") {
            diagnostics.push({ severity: "error", code: "UNSUPPORTED_DIRECTION_KIND", message: `Direction ${direction.id} kind is unsupported` });
          }
          if (direction.kind === "navigation" && direction.value !== "segno" && direction.value !== "coda") diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_MARK", message: `Navigation mark ${direction.id} must be segno or coda` });
          if (direction.targetId !== undefined && (direction.kind !== "navigation" || direction.targetId.trim().length === 0)) diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_TARGET_ID", message: `Direction ${direction.id} target label requires a navigation mark and non-empty text` });
          if (direction.placement !== undefined && direction.placement !== "above" && direction.placement !== "below") {
            diagnostics.push({ severity: "error", code: "INVALID_DIRECTION_PLACEMENT", message: `Direction ${direction.id} placement is unsupported` });
          }
          if (direction.value.trim().length === 0) {
            diagnostics.push({ severity: "warning", code: "EMPTY_DIRECTION", message: `Direction ${direction.id} is empty` });
          }
        }
        for (const control of measure.navigationControls ?? []) {
          if (!("da-capo" === control.kind || "dal-segno" === control.kind || "to-coda" === control.kind || "fine" === control.kind)) diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_CONTROL", message: `Measure ${measure.id} has an unsupported playback navigation control` });
          if ((control.kind === "dal-segno" || control.kind === "to-coda") && control.targetId !== undefined && control.targetId.trim().length === 0) diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_TARGET_ID", message: `Measure ${measure.id} navigation control target label must not be empty` });
          if ((control.kind === "da-capo" || control.kind === "fine") && control.targetId !== undefined) diagnostics.push({ severity: "error", code: "INVALID_NAVIGATION_TARGET_ID", message: `Measure ${measure.id} ${control.kind} control must not specify a target label` });
        }
        validatePositiveInteger(measure.number, `measure ${measure.id} number`, diagnostics);
        validateMeter(measure.meter, measure.id, diagnostics);
        validateClef(measure.clef, measure.id, diagnostics);
        validateKeySignature(measure.keySignature, measure.id, diagnostics, part.instrument?.family === "percussion" || measure.clef.sign === "percussion");
        for (const barline of measure.barlines ?? []) {
          if (barline.location !== "left" && barline.location !== "middle" && barline.location !== "right") {
            diagnostics.push({ severity: "error", code: "INVALID_BARLINE_LOCATION", message: `Measure ${measure.id} has an unsupported barline location` });
          }
          if (barline.repeat !== undefined) {
            if (barline.repeat.direction !== "forward" && barline.repeat.direction !== "backward") diagnostics.push({ severity: "error", code: "INVALID_REPEAT_DIRECTION", message: `Measure ${measure.id} repeat direction is unsupported` });
            if (barline.repeat.times !== undefined && (!Number.isInteger(barline.repeat.times) || barline.repeat.times < 2)) diagnostics.push({ severity: "error", code: "INVALID_REPEAT_TIMES", message: `Measure ${measure.id} repeat times must be an integer of at least 2` });
          }
          if (barline.ending !== undefined) {
            if (barline.ending.number.trim().length === 0 || !["start", "stop", "discontinue"].includes(barline.ending.type)) {
              diagnostics.push({ severity: "error", code: "INVALID_ENDING_MARK", message: `Measure ${measure.id} has an invalid ending mark` });
            } else if (staffIndex === 0) {
              const key = barline.ending.number.trim();
              if (barline.ending.type === "start") {
                if (openEndings.has(key)) diagnostics.push({ severity: "error", code: "DUPLICATE_ENDING_START", message: `Ending ${key} starts again before it closes in part ${part.id}` });
                openEndings.add(key);
              } else if (!openEndings.delete(key)) {
                diagnostics.push({ severity: "error", code: "ENDING_WITHOUT_START", message: `Ending ${key} closes without a matching start in part ${part.id}` });
              }
            }
          }
        }
        if (measure.tempo !== undefined) {
          validateTempo(measure.tempo, measure.id, diagnostics);
        }
        if (measure.voices.length === 0) {
          diagnostics.push({
            severity: "error",
            code: "MEASURE_WITHOUT_VOICE",
            message: `Measure ${measure.id} must contain at least one voice`,
          });
        }
        for (const voice of measure.voices) {
          checkUniqueId(voice.id, "voice", ids, diagnostics);
          let totalDuration = 0;
          let latestEnd = 0;
          let latestEndPosition: TimingPosition | undefined;
          let previousOnset: number | undefined;
          let previousOnsetPosition: TimingPosition | undefined;
          let hasOnset = false;
          for (const event of voice.events) {
            if (event === null || typeof event !== "object") {
              diagnostics.push({ severity: "error", code: "INVALID_EVENT", message: `Voice ${voice.id} contains a malformed event` });
              continue;
            }
            if (event.kind !== "note" && event.kind !== "rest" && event.kind !== "unpitched" && event.kind !== "chord") {
              diagnostics.push({ severity: "error", code: "UNSUPPORTED_EVENT_KIND", message: `Event ${String((event as { readonly id?: unknown }).id ?? "<unknown>")} kind is unsupported` });
              continue;
            }
            checkUniqueId(event.id, "event", ids, diagnostics);
            if (event.onset !== undefined && (!Number.isFinite(event.onset) || event.onset < 0)) {
              diagnostics.push({ severity: "error", code: "INVALID_EVENT_ONSET", message: `Event ${event.id} onset must be finite and non-negative` });
            }
            validateDuration(event.duration, event.id, diagnostics);
            if (event.kind !== "rest" && event.articulationPlacement !== undefined && event.articulationPlacement !== "above" && event.articulationPlacement !== "below") {
              diagnostics.push({ severity: "error", code: "INVALID_ARTICULATION_PLACEMENT", message: `Event ${event.id} articulation placement must be above or below` });
            }
            if (event.kind === "note" || event.kind === "chord") {
              for (const technique of event.stringTechniques ?? []) {
                if (!supportedStringTechniques.has(technique)) diagnostics.push({ severity: "error", code: "UNSUPPORTED_STRING_TECHNIQUE", message: `Event ${event.id} has an unsupported string technique` });
              }
              if ((event.stringTechniques?.length ?? 0) > 0 && part.instrument !== undefined && part.instrument.family !== "strings") {
                diagnostics.push({ severity: "warning", code: "STRING_TECHNIQUE_ON_NON_STRING_INSTRUMENT", message: `Part ${part.id} uses a string-family technique with declared instrument family ${part.instrument.family}` });
              }
            }
            if (event.duration === undefined || event.duration === null || typeof event.duration !== "object") {
              continue;
            }
            if (event.tuplet !== undefined) {
              validateTuplet(event.tuplet, event.id, diagnostics);
            }
            const eventDuration = durationValue(event.duration);
            totalDuration += eventDuration;
            if (event.onsetPosition !== undefined && !isValidTimingPosition(event.onsetPosition)) {
              diagnostics.push({
                severity: "error",
                code: "INVALID_EVENT_ONSET_POSITION",
                message: `Event ${event.id} onset position must be a non-negative rational value`,
              });
            }
            if (event.onsetPosition !== undefined && isValidTimingPosition(event.onsetPosition)) {
              if (previousOnsetPosition !== undefined && compareTimingPositions(event.onsetPosition, previousOnsetPosition) < 0) {
                diagnostics.push({
                  severity: "warning",
                  code: "EVENT_TIMELINE_OUT_OF_ORDER",
                  message: `Event ${event.id} onset precedes the previous event in voice ${voice.id}`,
                });
              }
              previousOnsetPosition = event.onsetPosition;
              if (isValidDurationShape(event.duration) && isValidTupletShape(event.tuplet)) {
                const eventEnd = addTimingPositions(event.onsetPosition, effectiveTimingDuration(event.duration, event.tuplet));
                if (latestEndPosition === undefined || compareTimingPositions(eventEnd, latestEndPosition) > 0) latestEndPosition = eventEnd;
              }
            }
            if (event.onsetPosition === undefined && event.onset !== undefined && Number.isFinite(event.onset)) {
              hasOnset = true;
              if (previousOnset !== undefined && event.onset < previousOnset) {
                diagnostics.push({
                  severity: "warning",
                  code: "EVENT_TIMELINE_OUT_OF_ORDER",
                  message: `Event ${event.id} onset precedes the previous event in voice ${voice.id}`,
                });
              }
              previousOnset = event.onset;
              if (Number.isFinite(eventDuration)) latestEnd = Math.max(latestEnd, event.onset + eventDuration);
            }
            if (event.kind === "note" || event.kind === "chord") {
              if (event.crossStaffFrom !== undefined && (!Number.isInteger(event.crossStaffFrom) || event.crossStaffFrom <= 0)) diagnostics.push({ severity: "error", code: "INVALID_CROSS_STAFF_SOURCE", message: `Event ${event.id} cross-staff source must be a positive staff number` });
              else if (event.crossStaffFrom !== undefined && event.crossStaffFrom > part.staves.length) diagnostics.push({ severity: "error", code: "CROSS_STAFF_SOURCE_OUT_OF_RANGE", message: `Event ${event.id} cross-staff source ${event.crossStaffFrom} does not exist in part ${part.id}` });
              for (const beam of event.beamMarkers ?? []) {
                if (!Number.isInteger(beam.number) || beam.number <= 0 || !["begin", "continue", "end", "forward hook", "backward hook"].includes(beam.value)) diagnostics.push({ severity: "error", code: "INVALID_BEAM_MARKER", message: `Event ${event.id} has an invalid beam marker` });
              }
              for (const [graceIndex, grace] of (event.graceNotes ?? []).entries()) {
                validatePitch(grace.pitch, `${event.id}-grace-${graceIndex + 1}`, diagnostics);
                if (grace.slash !== undefined && typeof grace.slash !== "boolean") diagnostics.push({ severity: "error", code: "INVALID_GRACE_NOTE_SLASH", message: `Event ${event.id} grace note slash flag must be boolean` });
                for (const field of ["stealTimePrevious", "stealTimeFollowing"] as const) {
                  const percentage = grace[field];
                  if (percentage !== undefined && (!Number.isFinite(percentage) || percentage < 0 || percentage > 100)) diagnostics.push({ severity: "error", code: "INVALID_GRACE_STEAL_PERCENTAGE", message: `Event ${event.id} grace note ${field} must be a finite percentage from 0 to 100` });
                }
                if (grace.makeTime !== undefined) validateDuration(grace.makeTime, `${event.id}-grace-${graceIndex + 1}`, diagnostics);
              }
              for (const lyric of event.lyricSyllables ?? []) {
                if (lyric.verse.trim().length === 0 || lyric.text.trim().length === 0) diagnostics.push({ severity: "error", code: "INVALID_LYRIC_TEXT", message: `Event ${event.id} lyric verse and text must not be empty` });
                if (lyric.syllabic !== undefined && !["single", "begin", "middle", "end"].includes(lyric.syllabic)) diagnostics.push({ severity: "error", code: "INVALID_LYRIC_SYLLABIC", message: `Event ${event.id} lyric syllabic value is unsupported` });
                if (lyric.extend !== undefined && !["start", "continue", "stop"].includes(lyric.extend)) diagnostics.push({ severity: "error", code: "INVALID_LYRIC_EXTEND", message: `Event ${event.id} lyric extension value is unsupported` });
              }
            }
            if (event.kind === "rest") {
              for (const beam of event.beamMarkers ?? []) {
                if (!Number.isInteger(beam.number) || beam.number <= 0 || !["begin", "continue", "end", "forward hook", "backward hook"].includes(beam.value)) diagnostics.push({ severity: "error", code: "INVALID_BEAM_MARKER", message: `Event ${event.id} has an invalid beam marker` });
              }
            }
            if (event.kind === "unpitched") {
              if (!("ABCDEFG" as string).includes(event.displayStep)) diagnostics.push({ severity: "error", code: "INVALID_UNPITCHED_DISPLAY_STEP", message: `Event ${event.id} display step must be A through G` });
              if (!Number.isInteger(event.displayOctave)) diagnostics.push({ severity: "error", code: "INVALID_UNPITCHED_DISPLAY_OCTAVE", message: `Event ${event.id} display octave must be an integer` });
              if (event.instrumentId !== undefined && event.instrumentId.trim().length === 0) diagnostics.push({ severity: "error", code: "INVALID_PERCUSSION_INSTRUMENT_ID", message: `Event ${event.id} percussion instrument id must not be empty` });
              else if (event.instrumentId !== undefined && !instrumentDeclarationIds.has(event.instrumentId)) diagnostics.push({ severity: "error", code: "UNDECLARED_PERCUSSION_INSTRUMENT_ID", message: `Event ${event.id} references undeclared score-instrument id ${event.instrumentId}` });
            } else if (event.kind === "note") {
              validatePitch(event.pitch, event.id, diagnostics);
            } else if (event.kind === "chord") {
              if (event.pitches.length === 0) {
                diagnostics.push({
                  severity: "error",
                  code: "EMPTY_CHORD",
                  message: `Chord ${event.id} must contain at least one pitch`,
                });
              }
              for (const pitch of event.pitches) {
                validatePitch(pitch, event.id, diagnostics);
              }
              if (event.pitchTies !== undefined && (event.pitchTies.length !== event.pitches.length || event.pitchTies.some((ties) => (ties.tieStart !== undefined && typeof ties.tieStart !== "boolean") || (ties.tieStop !== undefined && typeof ties.tieStop !== "boolean")))) {
                diagnostics.push({ severity: "error", code: "INVALID_CHORD_TIES", message: `Chord ${event.id} tie flags must align with its pitches` });
              }
            }
          }
          const expectedDuration = measure.meter.beats / measure.meter.beatUnit;
          const occupiedDuration = hasOnset ? latestEnd : totalDuration;
          const exactMeasureOverflow = latestEndPosition !== undefined
            && compareTimingPositions(latestEndPosition, timingPosition(measure.meter.beats, measure.meter.beatUnit)) > 0;
          if (exactMeasureOverflow || (latestEndPosition === undefined && Number.isFinite(occupiedDuration) && occupiedDuration > expectedDuration + Number.EPSILON)) {
            const occupiedLabel = latestEndPosition === undefined ? occupiedDuration : timingPositionValue(latestEndPosition);
            diagnostics.push({
              severity: "error",
              code: "MEASURE_OVERFULL",
              message: `Voice ${voice.id} exceeds measure ${measure.id} duration at onset ${occupiedLabel}`,
            });
          }
        }
      }
      if (staffIndex === 0) for (const ending of openEndings) diagnostics.push({ severity: "error", code: "UNCLOSED_ENDING", message: `Ending ${ending} is not closed in part ${part.id}` });
    }
  }
  return diagnostics;
}

export function serializeScore(document: ScoreDocument): string {
  return JSON.stringify(document);
}

export function parseScore(source: string): ScoreParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source) as unknown;
  } catch (error: unknown) {
    return {
      document: null,
      diagnostics: [{
        severity: "error",
        code: "MALFORMED_SCORE_JSON",
        message: error instanceof Error ? error.message : "Score JSON is malformed",
      }],
    };
  }

  if (!isScoreRootShape(parsed)) {
    return {
      document: null,
      diagnostics: [{
        severity: "error",
        code: "INVALID_SCORE_DOCUMENT",
        message: "Serialized score must contain a schemaVersion, id, title, and parts array",
      }],
    };
  }

  const document = parsed as ScoreDocument;
  return { document, diagnostics: validateScore(document) };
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

function validateClef(clef: Clef, measureId: string, diagnostics: Diagnostic[]): void {
  if (clef.line !== undefined) {
    validatePositiveInteger(clef.line, `measure ${measureId} clef line`, diagnostics);
  }
  if (clef.octaveChange !== undefined && !Number.isInteger(clef.octaveChange)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_CLEF_OCTAVE_CHANGE",
      message: `Measure ${measureId} clef octave change must be an integer`,
    });
  }
}

function validateKeySignature(
  keySignature: KeySignature,
  measureId: string,
  diagnostics: Diagnostic[],
  allowNoKey: boolean,
): void {
  if (!Number.isInteger(keySignature.fifths)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_KEY_SIGNATURE",
      message: `Measure ${measureId} key signature fifths must be an integer`,
    });
  }
  if (keySignature.mode !== "major" && keySignature.mode !== "minor" && !(allowNoKey && keySignature.mode === "none")) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_KEY_SIGNATURE",
      message: `Measure ${measureId} key signature mode is unsupported`,
    });
  }
}

function validateTempo(tempo: Tempo, measureId: string, diagnostics: Diagnostic[]): void {
  if (!Number.isFinite(tempo.beatsPerMinute) || tempo.beatsPerMinute <= 0) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_TEMPO",
      message: `Measure ${measureId} tempo must be finite and positive`,
    });
  }
  validatePositiveInteger(tempo.beatUnit, `measure ${measureId} tempo beat unit`, diagnostics);
}

function validateTuplet(tuplet: TupletRatio, eventId: string, diagnostics: Diagnostic[]): void {
  if (!Number.isInteger(tuplet.actual) || tuplet.actual <= 0 || !Number.isInteger(tuplet.normal) || tuplet.normal <= 0) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_TUPLET_RATIO",
      message: `Event ${eventId} tuplet ratio must contain positive integers`,
    });
  }
}

function validateTablatureStaff(staff: Staff, diagnostics: Diagnostic[]): void {
  if (staff.notationKind !== "tablature") {
    if (staff.tuning !== undefined) diagnostics.push({ severity: "error", code: "TAB_TUNING_ON_STANDARD_STAFF", message: `Staff ${staff.id} has tuning metadata but is not a tablature staff` });
    return;
  }
  const tuning = staff.tuning ?? [];
  if (tuning.length < 1 || tuning.length > 12) diagnostics.push({ severity: "error", code: "INVALID_TAB_TUNING", message: `Tablature staff ${staff.id} must have between 1 and 12 tuned strings` });
  tuning.forEach((pitch, index) => validatePitch(pitch, `${staff.id}-string-${index + 1}`, diagnostics));
  for (const measure of staff.measures) for (const voice of measure.voices) for (const event of voice.events) {
    const positions = event.kind === "note" ? (event.tablature === undefined ? [] : [event.tablature]) : event.kind === "chord" ? event.tablaturePositions ?? [] : [];
    if ((event.kind === "note" || event.kind === "chord") && positions.length === 0) diagnostics.push({ severity: "warning", code: "TAB_EVENT_WITHOUT_POSITION", message: `Tablature event ${event.id} has no string/fret position` });
    for (const position of positions) {
      if (!Number.isInteger(position.string) || position.string < 1 || position.string > tuning.length) diagnostics.push({ severity: "error", code: "INVALID_TAB_STRING", message: `Tablature event ${event.id} references string ${String(position.string)} outside tuning` });
      if (!Number.isInteger(position.fret) || position.fret < 0 || position.fret >  fretsForStaff(staff)) diagnostics.push({ severity: "error", code: "INVALID_TAB_FRET", message: `Tablature event ${event.id} has an invalid fret` });
      if (position.linkedEventId !== undefined && position.linkedEventId.trim().length === 0) diagnostics.push({ severity: "error", code: "INVALID_TAB_LINK", message: `Tablature event ${event.id} has an empty linked standard-note id` });
      for (const technique of position.techniques ?? []) if (!["hammer-on", "pull-off", "slide", "bend"].includes(technique)) diagnostics.push({ severity: "error", code: "UNSUPPORTED_TAB_TECHNIQUE", message: `Tablature event ${event.id} has an unsupported technique` });
    }
  }
}

function fretsForStaff(_staff: Staff): number { return 36; }

function validateInstrumentRange(part: Part, diagnostics: Diagnostic[]): void {
  const range = part.instrument?.range;
  if (range === undefined || !isValidPitch(range.lowest) || !isValidPitch(range.highest)) return;
  for (const staff of part.staves) for (const measure of staff.measures) for (const voice of measure.voices) for (const event of voice.events) {
    const pitches = event.kind === "note" ? [event.pitch] : event.kind === "chord" ? event.pitches : [];
    for (const pitch of pitches) {
      if (!isValidPitch(pitch)) continue;
      if (pitchMidi(pitch) < pitchMidi(range.lowest) || pitchMidi(pitch) > pitchMidi(range.highest)) diagnostics.push({ severity: "warning", code: "INSTRUMENT_RANGE_EXCEEDED", message: `Part ${part.id} event ${event.id} is outside the declared written range` });
    }
  }
}

function isValidPitch(pitch: Pitch): boolean {
  return pitch !== null && typeof pitch === "object" && ["A", "B", "C", "D", "E", "F", "G"].includes(pitch.step) && Number.isInteger(pitch.octave) && Number.isFinite(pitch.alter);
}

function pitchMidi(pitch: Pitch): number {
  const natural: Readonly<Record<Pitch["step"], number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return (pitch.octave + 1) * 12 + natural[pitch.step] + pitch.alter;
}

function validatePitch(pitch: Pitch, eventId: string, diagnostics: Diagnostic[]): void {
  if (!("ABCDEFG" as string).includes(pitch.step)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_PITCH_STEP",
      message: `Event ${eventId} pitch step is unsupported`,
    });
  }
  if (!Number.isFinite(pitch.alter)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_PITCH_ALTER",
      message: `Event ${eventId} pitch alter must be finite`,
    });
  }
  if (!Number.isInteger(pitch.octave)) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_PITCH_OCTAVE",
      message: `Event ${eventId} pitch octave must be an integer`,
    });
  }
}

function isValidTimingPosition(value: TimingPosition): boolean {
  return Number.isInteger(value.numerator)
    && value.numerator >= 0
    && Number.isInteger(value.denominator)
    && value.denominator > 0;
}

function isValidDurationShape(value: WrittenDuration): boolean {
  return Number.isInteger(value.numerator) && value.numerator > 0 && Number.isInteger(value.denominator) && value.denominator > 0;
}

function isValidTupletShape(value: TupletRatio | undefined): boolean {
  return value === undefined
    || (Number.isInteger(value.actual) && value.actual > 0 && Number.isInteger(value.normal) && value.normal > 0);
}

function validateDuration(
  value: WrittenDuration | undefined,
  eventId: string,
  diagnostics: Diagnostic[],
): void {
  if (value === undefined || value === null || typeof value !== "object") {
    diagnostics.push({ severity: "error", code: "INVALID_DURATION", message: `Event ${eventId} has invalid duration` });
    return;
  }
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

function isScoreRootShape(value: unknown): value is Pick<ScoreDocument, "schemaVersion" | "id" | "title" | "parts"> {
  if (value === null || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return "schemaVersion" in candidate
    && typeof candidate.id === "string"
    && typeof candidate.title === "string"
    && Array.isArray(candidate.parts);
}
