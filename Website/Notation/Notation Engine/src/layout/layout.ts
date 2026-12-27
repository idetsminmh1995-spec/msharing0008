import { addFractions, compareFractions, fraction, fractionToNumber, type Fraction } from "../fraction.js";
import { writtenDurationToFraction } from "../duration.js";
import type { AccidentalDisplay, Clef, ClefChange, Diagnostic, KeySignature, LayoutSpacing, Measure, MeasureAttributes, NavigationControl, ScoreDocument, ScoreEvent, StaffDisplay, Tempo, TimeSignature } from "../model.js";
import { pitchName, type Pitch } from "../pitch.js";
import { singleLineText } from "../text.js";
import { BRAVURA_METADATA } from "../smufl/bravura.js";
import { endingSpans } from "../repeats.js";
import { CHORD_FRAME_SPACING, CHORD_MARKER_ROW, CHORD_NAME_ASCENT, CHORD_NAME_DESCENT, CHORD_NAME_GAP, chordFrameHeight, chordFrameWidth, chordFrameTop, chordSymbolNameY, chordSymbolTextWidth } from "../chord-frame.js";
import { GUITAR_MARK_BASE, GUITAR_MARK_LANE_GAP, GUITAR_MARK_MAX_LANES, GUITAR_TEXT_SIZE, bendHeight, bendLabel, guitarGlyphScale, guitarMarkLane, guitarMarkLaneY, guitarTechniqueText, guitarTextWidth } from "./guitar-marks.js";
import { drumDisplayFor, drumDisplayForPitch, percussionKeyForNote } from "../mapping/drums.js";
import { STEM_THICKNESS, flagAttachmentFor, stemAttachmentFor, stemHeadFor } from "./stem-anchor.js";
import {
  accidentalGlyph, clefGlyph, flagGlyph, keyAlterForStep, keySignatureCancellationGlyphs, keySignatureGlyphs, noteheadGlyphFor, restGlyph, staffStep, staffY,
} from "./pitch.js";
import type {
  AccidentalLayout, BeamLayout, BeamSegment, ChordSymbolLayout, DotLayout, EndingLayout, EventLayout, FiguredBassLayout, FlagLayout, GlyphMetrics, GlyphMetricsSource, HairpinLayout, LayoutOptions, LayoutResult, NavigationLayout,
  LedgerLineLayout, LyricLayout, MarkLayout, MeasureLayout, NoteheadLayout, PageLayout, SpanLayout, StaffLayout,
  FretTextLayout, PartGroupLayout, StemLayout, SymbolLayout, SystemLayout, TupletLayout,
} from "./types.js";

const TAB_STEM_LENGTH = 3.5;
const LEGER_LINE_EXTENSION = Number(BRAVURA_METADATA.engravingDefaults.legerLineExtension);
const TAB_CLEF_TIME_GAP = 1.05;
const SETUP_TEXT_SIZE = 1.1;
const SETUP_TEXT_LINE_HEIGHT = 1.35;
const SETUP_TEXT_CLEARANCE = 0.8;
const TAB_TIME_ROW_GAP = 0.15;
// House style: SMuFL states no header clearance; 0.75 keeps a natural off a 4/4 digit.
const HEADER_ACCIDENTAL_GAP = 0.75;
const HEADER_NOTE_GAP = 0.5;
const ACCIDENTAL_COLUMN_CLEARANCE = 2.8;
const GUITAR_TECHNIQUE_SPANS = new Set(["hammer-on", "pull-off", "slide", "tap", "palm-mute", "let-ring", "vibrato"]);

const DEFAULT_OPTIONS = {
  pageWidth: 80,
  pageHeight: 110,
  margin: 4,
  staffHeight: 4,
  staffGap: 4,
  systemGap: 6,
  minMeasureWidth: 9,
  noteSpacing: 2.2,
  maxMeasuresPerSystem: 8,
} as const;

function layoutSpacingAt(score: ScoreDocument, measureIndex: number): LayoutSpacing | undefined {
  const measure = score.parts.flatMap((part) => part.staves).map((staff) => staff.measures[measureIndex]).find((candidate) => candidate !== undefined);
  const base = score.layout;
  const own = measure?.spacing;
  if (base === undefined && own === undefined) return undefined;
  const staffDistances = { ...(base?.staffDistances ?? {}), ...(own?.staffDistances ?? {}) };
  const systemDistance = own?.systemDistance ?? base?.systemDistance;
  const topSystemDistance = own?.topSystemDistance ?? base?.topSystemDistance;
  return {
    ...(systemDistance === undefined ? {} : { systemDistance }),
    ...(topSystemDistance === undefined ? {} : { topSystemDistance }),
    ...(Object.keys(staffDistances).length === 0 ? {} : { staffDistances }),
  };
}

const DURATION_SPACING_SCALE = 8;
const DIRECTION_STACK_GAP = 2;
const DYNAMIC_STANDARD_GAP = 1.5;
const DYNAMIC_COLLISION_STEP = 1.2;
const DYNAMIC_MAX_DISPLACEMENT = 6;
const NAVIGATION_STACK_GAP = 4;
const SPACING_POWER = 0.6;
const NOTE_SPACING_BY_DURATION: readonly (readonly [number, number])[] = [
  [1 / 128, 2.2],
  [1 / 64, 2.4],
  [1 / 32, 2.6],
  [1 / 16, 2.8],
  [1 / 8, 3.0],
  [1 / 4, 3.2],
  [1 / 2, 3.6],
  [1, 4.0],
];

function minimumSpacingForDelta(delta: number, floor: number): number {
  for (const [duration, spacing] of NOTE_SPACING_BY_DURATION) {
    if (delta <= duration + 1e-9) return Math.max(floor, spacing);
  }
  const longest = NOTE_SPACING_BY_DURATION[NOTE_SPACING_BY_DURATION.length - 1];
  return Math.max(floor, longest?.[1] ?? floor);
}

function spacingGap(delta: number, floor: number): number {
  if (delta <= 0) return 0;
  return Math.max(minimumSpacingForDelta(delta, floor), Math.pow(delta, SPACING_POWER) * DURATION_SPACING_SCALE);
}

const MAX_SLUR_HEIGHT = 12;

function spanCurveHeight(x1: number, y1: number, x2: number, y2: number, base: number, below: boolean): number {
  const distance = Math.hypot(x2 - x1, y2 - y1);
  const height = Math.min(3.6, Math.max(base, base + distance * 0.075 + Math.abs(y2 - y1) * 0.1));
  return below ? -height : height;
}

function noteheadLeftEdge(head: NoteheadLayout): number {
  return head.x + head.bBox.bBoxSW[0];
}

function noteheadRightEdge(head: NoteheadLayout): number {
  return head.x + head.bBox.bBoxNE[0];
}

function engravingPaddingForMeasure(staffEntries: readonly StaffEntry[], measureIndex: number): number {
  let lyricWidth = 0;
  let dynamicWidth = 0;
  let accidentalColumns = 0;
  let clefChanges = 0;
  for (const entry of staffEntries) {
    const measure = entry.measures[measureIndex];
    if (measure === undefined) continue;
    clefChanges = Math.max(clefChanges, entry.attributes[measureIndex]?.clefChanges?.length ?? 0);
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        for (const lyric of event.kind === "rest" ? [] : event.lyrics ?? []) lyricWidth = Math.max(lyricWidth, lyric.text.length * 0.62);
        for (const dynamic of event.kind === "rest" ? [] : event.dynamics ?? []) dynamicWidth = Math.max(dynamicWidth, dynamic.value.length * 0.58);
        const tones = event.kind === "note" ? [event.pitch] : event.kind === "chord" ? event.tones.map((tone) => tone.pitch) : [];
        accidentalColumns = Math.max(accidentalColumns, tones.filter((pitch) => pitch.alter !== 0).length);
      }
    }
  }
  return Math.max(0, lyricWidth - 2.1, dynamicWidth - 1.4, (accidentalColumns - 1) * 0.9, clefChanges * 2.5);
}

function engravingPaddingAt(staffEntries: readonly StaffEntry[], measureIndex: number, position: Fraction): number {
  let lyricWidth = 0;
  let dynamicWidth = 0;
  let accidentalColumns = 0;
  let clefChange = 0;
  for (const entry of staffEntries) {
    const measure = entry.measures[measureIndex];
    if (measure === undefined) continue;
    if (entry.attributes[measureIndex]?.clefChanges?.some((change) => compareFractions(change.position, position) === 0)) clefChange = 2.5;
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        if (compareFractions(event.position, position) !== 0) continue;
        for (const lyric of event.kind === "rest" ? [] : event.lyrics ?? []) lyricWidth = Math.max(lyricWidth, lyric.text.length * 0.62);
        for (const dynamic of event.kind === "rest" ? [] : event.dynamics ?? []) dynamicWidth = Math.max(dynamicWidth, dynamic.value.length * 0.58);
        const tones = event.kind === "note" ? [event.pitch] : event.kind === "chord" ? event.tones.map((tone) => tone.pitch) : [];
        accidentalColumns = Math.max(accidentalColumns, tones.filter((pitch) => pitch.alter !== 0).length);
      }
    }
  }
  return Math.max(0, lyricWidth - 2.1, dynamicWidth - 1.4, (accidentalColumns - 1) * 0.9, clefChange);
}

function rhythmicWidth(onsets: readonly Fraction[], length: Fraction, minimum: number): number {
  const points = [...onsets, length].sort(compareFractions);
  const seen = new Set<string>();
  let total = 0;
  let previous = 0;
  for (const point of points) {
    const key = fractionKey(point);
    if (seen.has(key)) continue;
    seen.add(key);
    const value = fractionToNumber(point);
    total += spacingGap(value - previous, minimum);
    previous = value;
  }
  return total;
}

function samePitchForClef(left: Pitch, right: Pitch): boolean {
  return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
}

/** A sounding pitch uses the clef's octave shift; a written pitch already includes it. */
function clefForPitchBasis(clef: Clef | undefined, pitch: Pitch, soundingPitch: Pitch): Clef | undefined {
  if (clef?.octaveChange === undefined || clef.octaveChange === 0) return clef;
  return samePitchForClef(pitch, soundingPitch) ? clef : { sign: clef.sign, ...(clef.line === undefined ? {} : { line: clef.line }) };
}

function clefAtPosition(measure: Measure | undefined, clef: Clef | undefined, position: Fraction, changes: readonly ClefChange[] | undefined = measure?.attributes?.clefChanges): Clef | undefined {
  if (changes === undefined) return clef;
  let active = clef;
  for (const change of changes) {
    if (compareFractions(change.position, position) > 0) break;
    active = change.clef;
  }
  return active;
}

function topmostNoteY(measure: Measure | undefined, clef: Clef | undefined, staffTop: number, staffHeight: number, changes: readonly ClefChange[] | undefined = measure?.attributes?.clefChanges): number {
  let top = Number.POSITIVE_INFINITY;
  if (measure === undefined) return top;
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      if (event.kind === "rest") continue;
      const eventClef = clefAtPosition(measure, clef, event.position, changes);
      if (event.kind === "note") {
        top = Math.min(top, staffY(event.pitch, clefForPitchBasis(eventClef, event.pitch, event.soundingPitch), staffTop, staffHeight));
      } else {
        for (const tone of event.tones) top = Math.min(top, staffY(tone.pitch, clefForPitchBasis(eventClef, tone.pitch, tone.soundingPitch), staffTop, staffHeight));
      }
    }
  }
  return top;
}

const ARTICULATION_GLYPHS: Readonly<Record<string, string>> = {
  staccato: "articStaccatoAbove",
  staccatissimo: "articStaccatissimoAbove",
  spiccato: "articStaccatissimoStrokeAbove",
  accent: "articAccentAbove",
  marcato: "articMarcatoAbove",
  tenuto: "articTenutoAbove",
  "detached-legato": "articTenutoStaccatoAbove",
  "strong-accent": "articMarcatoAbove",
  stress: "articStressAbove",
  unstress: "articUnstressAbove",
  "soft-accent": "articSoftAccentAbove",
  "down-bow": "stringsDownBow",
  "up-bow": "stringsUpBow",
  scoop: "brassScoop",
  plop: "brassPlop",
  doit: "brassDoitMedium",
  falloff: "brassFallSmoothMedium",
  fermata: "fermataAbove",
  "fermata-very-short": "fermataVeryShortAbove",
  "fermata-short": "fermataShortAbove",
  "fermata-long": "fermataLongAbove",
  "fermata-very-long": "fermataVeryLongAbove",
  "breath-mark": "breathMarkComma",
  "breath-mark-tick": "breathMarkTick",
  "breath-mark-upbow": "breathMarkUpbow",
  "breath-mark-salzedo": "breathMarkSalzedo",
  caesura: "caesura",
  "open-hi-hat": "pictOpen",
};

interface HiHatMarker {
  readonly value: string;
  readonly glyphName: string;
  readonly scale: number;
}

const HI_HAT_MARKERS: Readonly<Record<string, HiHatMarker>> = Object.freeze({
  "x-open": { value: "open-hi-hat", glyphName: "pictOpen", scale: 0.35 },
  "x-half-open": { value: "half-open-hi-hat", glyphName: "pictHalfOpen1", scale: 0.35 },
  "x-half-open-2": { value: "half-open-hi-hat-2", glyphName: "pictHalfOpen2", scale: 0.35 },
  "x-closed": { value: "closed-hi-hat", glyphName: "brassMuteClosed", scale: 0.35 },
});

const HI_HAT_MARKER_VALUES: ReadonlySet<string> = new Set(Object.values(HI_HAT_MARKERS).map((marker) => marker.value));
// Convention: the open ring is centred over the notehead, not the stem-side edge.
// It sits 1.5 spaces above the head and 4.2 above the staff when beamed; both
// leave the documented 0.2-space clearance the percussion tests measure.

const ARTICULATION_GLYPHS_BELOW: Readonly<Record<string, string>> = {
  staccato: "articStaccatoBelow",
  staccatissimo: "articStaccatissimoBelow",
  spiccato: "articStaccatissimoStrokeBelow",
  accent: "articAccentBelow",
  marcato: "articMarcatoBelow",
  tenuto: "articTenutoBelow",
  "detached-legato": "articTenutoStaccatoBelow",
  "strong-accent": "articMarcatoBelow",
  stress: "articStressBelow",
  unstress: "articUnstressBelow",
  "soft-accent": "articSoftAccentBelow",
  "down-bow": "stringsDownBow",
  "up-bow": "stringsUpBow",
  scoop: "brassScoop",
  plop: "brassPlop",
  doit: "brassDoitMedium",
  falloff: "brassFallSmoothMedium",
  fermata: "fermataBelow",
  "fermata-very-short": "fermataVeryShortBelow",
  "fermata-short": "fermataShortBelow",
  "fermata-long": "fermataLongBelow",
  "fermata-very-long": "fermataVeryLongBelow",
  "breath-mark": "breathMarkComma",
  "breath-mark-tick": "breathMarkTick",
  "breath-mark-upbow": "breathMarkUpbow",
  "breath-mark-salzedo": "breathMarkSalzedo",
  caesura: "caesura",
};

const ORNAMENT_GLYPHS: Readonly<Record<string, string>> = {
  trill: "ornamentTrill",
  turn: "ornamentTurn",
  "turn-slash": "ornamentTurnSlash",
  "inverted-turn": "ornamentTurnInverted",
  "delayed-turn": "ornamentTurn",
  "delayed-inverted-turn": "ornamentTurnInverted",
  "vertical-turn": "ornamentTurnUp",
  "inverted-vertical-turn": "ornamentTurnUpS",
  mordent: "ornamentMordent",
  "inverted-mordent": "ornamentShortTrill",
  "upper-mordent": "ornamentShortTrill",
  "lower-mordent": "ornamentMordent",
  schleifer: "ornamentSchleifer",
  tremblement: "ornamentTremblement",
  haydn: "ornamentHaydn",
  shake: "ornamentShake3",
};

const DYNAMIC_GLYPHS: Readonly<Record<string, string>> = {
  p: "dynamicPiano",
  pp: "dynamicPP",
  ppp: "dynamicPPP",
  pppp: "dynamicPPPP",
  ppppp: "dynamicPPPPP",
  pppppp: "dynamicPPPPPP",
  f: "dynamicForte",
  ff: "dynamicFF",
  fff: "dynamicFFF",
  ffff: "dynamicFFFF",
  fffff: "dynamicFFFFF",
  ffffff: "dynamicFFFFFF",
  mp: "dynamicMP",
  mf: "dynamicMF",
  fp: "dynamicFortePiano",
  pf: "dynamicPF",
  sf: "dynamicSforzando",
  sfz: "dynamicSforzando1",
  sfp: "dynamicSforzandoPiano",
  sfpp: "dynamicSforzandoPianissimo",
  sff: "dynamicSforzato",
  sffz: "dynamicSforzatoFF",
  fz: "dynamicForzando",
  rf: "dynamicRinforzando",
  rfz: "dynamicRinforzando1",
  n: "dynamicNiente",
  z: "dynamicZ",
};

function fallbackMetrics(): GlyphMetrics {
  return { bBox: { bBoxNE: [1, 1], bBoxSW: [0, -1] }, advanceWidth: 1, anchors: {} };
}

function defaultGlyphSource(name: string): GlyphMetrics | undefined {
  const bBox = BRAVURA_METADATA.glyphBBoxes[name];
  const advanceWidth = BRAVURA_METADATA.glyphAdvanceWidths[name];
  if (bBox === undefined || advanceWidth === undefined) return undefined;
  return { bBox, advanceWidth, anchors: BRAVURA_METADATA.glyphsWithAnchors[name] ?? {} };
}

function measureDuration(measure: Measure, attributes: MeasureAttributes | undefined): Fraction {
  if (measure.length !== undefined) return measure.length;
  const time = attributes?.time;
  if (time !== undefined && Number.isInteger(time.beats) && Number.isInteger(time.beatUnit) && time.beats > 0 && time.beatUnit > 0) {
    return fraction(time.beats, time.beatUnit);
  }
  let end = fraction(0, 1);
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      const eventEnd = addFractions(event.position, event.duration);
      if (compareFractions(eventEnd, end) > 0) end = eventEnd;
    }
  }
  return end;
}

function measureOnsetPoints(entries: readonly StaffEntry[], index: number): Fraction[] {
  const seen = new Set<string>();
  const points: Fraction[] = [];
  for (const entry of entries) {
    const measure = entry.measures[index];
    if (measure === undefined) continue;
    for (const change of entry.attributes[index]?.clefChanges ?? []) {
      const key = fractionKey(change.position);
      if (seen.has(key)) continue;
      seen.add(key);
      points.push(change.position);
    }
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        const key = fractionKey(event.position);
        if (seen.has(key)) continue;
        seen.add(key);
        points.push(event.position);
      }
    }
  }
  return points;
}

function sameClef(left: Clef | undefined, right: Clef | undefined): boolean {
  return left?.sign === right?.sign && left?.line === right?.line && left?.octaveChange === right?.octaveChange;
}

function sameKey(left: KeySignature | undefined, right: KeySignature | undefined): boolean {
  return left?.fifths === right?.fifths && left?.mode === right?.mode;
}

function sameNumberList(left: readonly number[] | undefined, right: readonly number[] | undefined): boolean {
  if (left === undefined || right === undefined) return left === right;
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function sameTime(left: TimeSignature | undefined, right: TimeSignature | undefined): boolean {
  return left?.beats === right?.beats && left?.beatUnit === right?.beatUnit && left?.symbol === right?.symbol && sameNumberList(left?.beatsDisplay, right?.beatsDisplay);
}

function sameTempo(left: Tempo | undefined, right: Tempo | undefined): boolean {
  return left?.beatsPerMinute === right?.beatsPerMinute && left?.beatUnit === right?.beatUnit && left?.dots === right?.dots;
}

function tempoText(value: number): string {
  return String(Math.round(value));
}

function metronomeGlyph(beatUnit: number): string | undefined {
  switch (beatUnit) {
    case 1: return "metNoteWhole";
    case 2: return "metNoteHalfUp";
    case 4: return "metNoteQuarterUp";
    case 8: return "metNote8thUp";
    case 16: return "metNote16thUp";
    case 32: return "metNote32ndUp";
    case 64: return "metNote64thUp";
    case 128: return "metNote128thUp";
    default: return undefined;
  }
}

function fractionKey(value: Fraction): string {
  return `${value.numerator}/${value.denominator}`;
}

interface StaffEntry {
  readonly partId: string;
  readonly partName: string;
  readonly setupText?: string;
  readonly staffId: string;
  readonly staffNumber: number;
  readonly lines: number;
  readonly measures: readonly Measure[];
  readonly attributes: readonly MeasureAttributes[];
  readonly clefs: readonly (Clef | undefined)[];
  readonly endClefs: readonly (Clef | undefined)[];
  readonly keys: readonly (KeySignature | undefined)[];
  readonly times: readonly (TimeSignature | undefined)[];
  readonly percussion: boolean;
  readonly display: StaffDisplay;
}

interface EventRecord {
  readonly event: ScoreEvent;
  readonly partId: string;
  readonly staffId: string;
  readonly measureId: string;
  readonly voiceId: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly measureIndex: number;
  readonly percussion: boolean;
  readonly time?: TimeSignature;
}

function drumLike(record: EventRecord): boolean {
  return record.percussion || (record.event.kind === "note" && record.event.notehead === "x");
}

/** A percussion notehead the file did not state comes from its lane and sounding key. */
function percussionNotehead(percussion: boolean, pitch: Pitch, statedNotehead: string | undefined, soundingPitch?: Pitch): string | undefined {
  if (!percussion || statedNotehead !== undefined) return statedNotehead;
  const resolved = percussionKeyForNote({ pitch, ...(soundingPitch === undefined ? {} : { soundingPitch }) });
  return (resolved === undefined ? undefined : drumDisplayFor(resolved.key)?.notehead) ?? drumDisplayForPitch(pitch)?.notehead;
}

/** A percussion stem the file did not state comes from the same lane table. */
function percussionStem(percussion: boolean, pitch: Pitch, statedNotehead: string | undefined, soundingPitch?: Pitch): "up" | "down" | undefined {
  if (!percussion) return undefined;
  const resolved = percussionKeyForNote({ pitch, ...(statedNotehead === undefined ? {} : { notehead: statedNotehead }), ...(soundingPitch === undefined ? {} : { soundingPitch }) });
  return (resolved === undefined ? undefined : drumDisplayFor(resolved.key)?.stem) ?? drumDisplayForPitch(pitch, statedNotehead)?.stem;
}

function autoBeamUnit(time: TimeSignature | undefined): Fraction {
  const beats = time?.beats ?? 4;
  const beatUnit = time?.beatUnit ?? 4;
  if (beatUnit >= 8 && beats <= 2) return fraction(beats, beatUnit);
  const group = beatUnit >= 8 && beats >= 3 && beats % 3 === 0 ? 3 : 1;
  return fraction(group, beatUnit);
}

function irregularBeamPattern(time: TimeSignature | undefined): readonly number[] | undefined {
  if (time?.beatUnit !== 8) return undefined;
  if (time.beatsDisplay !== undefined && time.beatsDisplay.length > 1) return time.beatsDisplay;
  if (time.beats === 5) return [2, 3];
  if (time.beats === 7) return [2, 2, 3];
  if (time.beats === 8) return [3, 3, 2];
  return undefined;
}

function autoBeamGroupKey(time: TimeSignature | undefined, position: Fraction): string {
  const pattern = irregularBeamPattern(time);
  if (pattern !== undefined) {
    let boundary = 0;
    for (const [index, beats] of pattern.entries()) {
      boundary += beats;
      if (position.numerator * 8 < boundary * position.denominator) return `irregular:${index}`;
    }
  }
  const unit = autoBeamUnit(time);
  return `beat:${Math.floor(fractionToNumber(position) / fractionToNumber(unit) + 1e-9)}`;
}

function standardClefFor(name: string): Clef {
  return /bass/i.test(name) ? { sign: "F", line: 4 } : { sign: "G", line: 2 };
}

function clefForDisplay(clef: Clef | undefined, display: StaffDisplay, partName: string): Clef | undefined {
  if (display === "tab") return { sign: "TAB", line: 5 };
  if (clef?.sign !== "TAB") return clef;
  return standardClefFor(partName);
}

const NUMBERED_LETTER_INDEX: Readonly<Record<string, number>> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const SHARP_MAJOR_TONICS = ["C", "G", "D", "A", "E", "B", "F", "C"] as const;
const FLAT_MAJOR_TONICS = ["C", "F", "B", "E", "A", "D", "G", "C"] as const;

function numberedTonic(fifths: number): string {
  if (fifths >= 0) return SHARP_MAJOR_TONICS[Math.min(7, fifths)]!;
  return FLAT_MAJOR_TONICS[Math.min(7, -fifths)]!;
}

function numberedPitch(pitch: Pitch, fifths: number): { readonly text: string; readonly octaveDots: number } {
  const tonic = numberedTonic(fifths);
  const degree = ((NUMBERED_LETTER_INDEX[pitch.step]! - NUMBERED_LETTER_INDEX[tonic]! + 7) % 7) + 1;
  const keyAlter = keyAlterForStep(pitch.step, fifths);
  const difference = pitch.alter - keyAlter;
  const accidental = difference > 0 ? "#".repeat(difference) : "b".repeat(-difference);
  return { text: `${degree}${accidental}`, octaveDots: Math.max(-3, Math.min(3, pitch.octave - 4)) };
}

function guitarSetupLabel(part: { readonly name: string; readonly stringSetup?: { readonly capo?: number; readonly tuning: readonly Pitch[] } }): string {
  const setup = part.stringSetup;
  if (setup === undefined) return part.name;
  const details = [
    ...(setup.capo === undefined || setup.capo === 0 ? [] : [`Capo ${setup.capo}`]),
    ...(setup.tuning.length === 0 ? [] : [setup.tuning.map(pitchName).join(" ")]),
  ];
  return details.length === 0 ? part.name : `${part.name} · ${details.join(" · ")}`;
}

function wrapSetupText(text: string, maxWidth: number, maxLines = 3): { lines: string[]; wrapped: boolean } {
  const perCharacter = SETUP_TEXT_SIZE * 0.62;
  const maxCharacters = Math.max(4, Math.floor(maxWidth / perCharacter));
  if (text.length <= maxCharacters) return { lines: [text], wrapped: false };
  const words = text.split(/\s+/).filter((word) => word.length > 0);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line.length === 0 ? word : `${line} ${word}`;
    if (candidate.length <= maxCharacters) line = candidate;
    else if (line.length > 0) { lines.push(line); line = word; }
    else { lines.push(word.slice(0, Math.max(1, maxCharacters - 1)) + "…"); line = ""; }
    if (lines.length === maxLines) break;
  }
  if (line.length > 0 && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) lines[maxLines - 1] = `${lines[maxLines - 1]!.slice(0, Math.max(1, maxCharacters - 1))}…`;
  return { lines: lines.length === 0 ? [text] : lines, wrapped: true };
}

function collectStaffEntries(score: ScoreDocument, displayOverride?: StaffDisplay): StaffEntry[] {
  const entries: StaffEntry[] = [];
  const instrumentById = new Map(score.instruments.map((instrument) => [instrument.id, instrument]));
  for (const part of score.parts) {
    const partInstrument = part.instrumentId === undefined ? undefined : instrumentById.get(part.instrumentId);
    const percussion = partInstrument?.percussion === true || /drum|percussion/i.test(part.name);
    for (const staff of part.staves) {
      const statedTablature = staff.measures.some((measure) => measure.attributes?.clef?.sign === "TAB");
      const display = displayOverride ?? staff.display ?? (statedTablature ? "tab" : "standard");
      let clef: Clef | undefined;
      let key: KeySignature | undefined;
      let time: TimeSignature | undefined;
      const clefs: (Clef | undefined)[] = [];
      const endClefs: (Clef | undefined)[] = [];
      const keys: (KeySignature | undefined)[] = [];
      const times: (TimeSignature | undefined)[] = [];
      const attributes: MeasureAttributes[] = [];
      for (const measure of staff.measures) {
        const stated = measure.attributes?.clef;
        if (stated !== undefined) clef = clefForDisplay(stated, display, part.name);
        if (clef === undefined && display === "tab") clef = clefForDisplay(undefined, display, part.name);
        if (measure.attributes?.key !== undefined) key = measure.attributes.key;
        if (measure.attributes?.time !== undefined) time = measure.attributes.time;
        clefs.push(clef);
        keys.push(key);
        times.push(time);
        const clefChanges = measure.attributes?.clefChanges?.map((change) => ({ ...change, clef: clefForDisplay(change.clef, display, part.name) ?? change.clef }));
        endClefs.push(clefChanges?.at(-1)?.clef ?? clef);
        attributes.push({
          ...(clef === undefined ? {} : { clef }),
          ...(clefChanges === undefined || clefChanges.length === 0 ? {} : { clefChanges }),
          ...(key === undefined ? {} : { key }),
          ...(time === undefined ? {} : { time }),
          ...(measure.attributes?.tempo === undefined ? {} : { tempo: measure.attributes.tempo }),
        });
      }
      const staffPercussion = percussion || staff.measures.some((measure) => measure.attributes?.clef?.sign === "percussion");
      const lines = display === "tab"
        ? (part.stringSetup?.count ?? (statedTablature ? staff.lines : undefined) ?? 6)
        : statedTablature ? 5 : (staff.lines ?? 5);
      const setupText = guitarSetupLabel(part) === part.name ? undefined : guitarSetupLabel(part).slice(part.name.length + 3);
      entries.push({ partId: part.id, partName: part.name, ...(setupText === undefined ? {} : { setupText }), staffId: staff.id, staffNumber: staff.number, lines, measures: staff.measures, attributes, clefs, endClefs, keys, times, percussion: staffPercussion, display });
    }
  }
  return entries;
}


interface GuitarMarkBox {
  readonly mark: MarkLayout;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function guitarMarkBox(mark: MarkLayout, lineSpacing: number): GuitarMarkBox | undefined {
  if (mark.kind !== "technique" && mark.kind !== "fingering") return undefined;
  if (mark.shape !== undefined) {
    if (mark.value.length === 0) return undefined;
    const width = guitarTextWidth(mark.value);
    const left = mark.labelX ?? (mark.x2 ?? mark.x) + 0.25;
    const baseline = mark.labelY ?? (mark.y2 ?? mark.y) + 0.35;
    return { mark, left, right: left + width, top: baseline - GUITAR_TEXT_SIZE, bottom: baseline + GUITAR_TEXT_SIZE * 0.25 };
  }
  if (mark.glyphName !== undefined) {
    const box = defaultGlyphSource(mark.glyphName)?.bBox ?? { bBoxNE: [1, 1] as const, bBoxSW: [0, -1] as const };
    const scale = mark.glyphScale ?? 1;
    return { mark, left: mark.x + box.bBoxSW[0] * scale, right: mark.x + box.bBoxNE[0] * scale, top: mark.y - box.bBoxNE[1] * scale, bottom: mark.y - box.bBoxSW[1] * scale };
  }
  const width = guitarTextWidth(mark.value);
  return { mark, left: mark.x, right: mark.x + width, top: mark.y - GUITAR_TEXT_SIZE, bottom: mark.y + GUITAR_TEXT_SIZE * 0.25 };
}

function shiftGuitarMark(mark: MarkLayout, dx: number): MarkLayout {
  if (mark.shape !== undefined) {
    return { ...mark, labelX: (mark.labelX ?? (mark.x2 ?? mark.x) + 0.25) + dx };
  }
  return { ...mark, x: mark.x + dx };
}

/**
 * Text marks that share a note column are stacked by lane. When a bend label
 * reaches into a neighbouring lane, push the later mark sideways instead of
 * letting the two labels overlap.
 */
function separateGuitarMarkText(marks: MarkLayout[], lineSpacing: number, maxX: number): void {
  for (let pass = 0; pass < 8; pass += 1) {
    const boxes = marks.map((mark) => guitarMarkBox(mark, lineSpacing)).filter((box): box is GuitarMarkBox => box !== undefined);
    let moved = false;
    for (let left = 0; left < boxes.length; left += 1) {
      for (let right = left + 1; right < boxes.length; right += 1) {
        const a = boxes[left]!;
        const b = boxes[right]!;
        const overlaps = a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01;
        if (!overlaps) continue;
        const pushRight = a.right - b.left + 0.2;
        const target = b.right + pushRight <= maxX ? b.mark : a.mark;
        const dx = target === b.mark ? pushRight : -(b.right - a.left + 0.2);
        const index = marks.indexOf(target);
        if (index >= 0) marks[index] = shiftGuitarMark(target, dx);
        moved = true;
      }
    }
    if (!moved) return;
  }
}


function alignChordGrids(chords: ChordSymbolLayout[]): void {
  const groups = new Map<string, number[]>();
  for (const [index, chord] of chords.entries()) {
    if (chord.frame === undefined || (chord.placement ?? "above") === "below") continue;
    const key = `${chord.pageIndex}:${chord.systemIndex}`;
    const indexes = groups.get(key) ?? [];
    indexes.push(index);
    groups.set(key, indexes);
  }
  for (const indexes of groups.values()) {
    const tops = indexes.map((index) => {
      const chord = chords[index]!;
      return chordFrameTop(chord.y, chord.frame!, chord.placement);
    });
    const commonTop = Math.min(...tops);
    for (const index of indexes) {
      const chord = chords[index]!;
      const y = commonTop + chordFrameHeight(chord.frame!);
      chords[index] = { ...chord, y, nameY: chordSymbolNameY(y, chord.frame!, chord.placement) };
    }
  }
}

export function layoutScore(score: ScoreDocument, options: LayoutOptions = {}): LayoutResult {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics: Diagnostic[] = [];
  const glyphSource: GlyphMetricsSource = options.glyphs ?? defaultGlyphSource;
  const metrics = (name: string): GlyphMetrics => {
    const value = glyphSource(name);
    if (value === undefined) {
      diagnostics.push({ code: "MISSING_GLYPH", severity: "warning", message: `No Bravura metrics for ${name}` });
      return fallbackMetrics();
    }
    return value;
  };
  type InkBox = { readonly x1: number; readonly x2: number; readonly y1: number; readonly y2: number };
  const boxesOverlap = (left: InkBox, right: InkBox): boolean => left.x1 < right.x2 - 1e-9 && right.x1 < left.x2 - 1e-9 && left.y1 < right.y2 - 1e-9 && right.y1 < left.y2 - 1e-9;
  const glyphBox = (name: string, x: number, y: number, scale = 1): InkBox => {
    const bBox = metrics(name).bBox;
    return { x1: x + bBox.bBoxSW[0] * scale, x2: x + bBox.bBoxNE[0] * scale, y1: y - bBox.bBoxNE[1] * scale, y2: y - bBox.bBoxSW[1] * scale };
  };
  const placeDynamic = (
    glyphName: string,
    x: number,
    placement: "above" | "below",
    staffTop: number,
    staffBottom: number,
    occupied: InkBox[],
    sourceId: string | undefined,
  ): number => {
    const bBox = metrics(glyphName).bBox;
    const baseY = placement === "above"
      ? staffTop - DYNAMIC_STANDARD_GAP + bBox.bBoxSW[1]
      : staffBottom + DYNAMIC_STANDARD_GAP + bBox.bBoxNE[1];
    let y = baseY;
    let displacement = 0;
    let box = glyphBox(glyphName, x, y);
    while (occupied.some((other) => boxesOverlap(box, other)) && displacement < DYNAMIC_MAX_DISPLACEMENT) {
      y += placement === "above" ? -DYNAMIC_COLLISION_STEP : DYNAMIC_COLLISION_STEP;
      displacement += DYNAMIC_COLLISION_STEP;
      box = glyphBox(glyphName, x, y);
    }
    if (occupied.some((other) => boxesOverlap(box, other))) {
      diagnostics.push({ code: "DYNAMIC_PLACEMENT_DISPLACED", severity: "warning", message: `Dynamic ${glyphName} could not clear nearby ink within ${DYNAMIC_MAX_DISPLACEMENT} staff spaces`, ...(sourceId === undefined ? {} : { path: sourceId }) });
    }
    occupied.push(box);
    return y;
  };
  const timeSignatureDigits = (value: number): readonly string[] => [...String(Math.max(0, Math.trunc(value)))].map((digit) => `timeSig${digit}`);
  const timeSignatureNumerator = (time: TimeSignature): readonly string[] => {
    const groups = time.beatsDisplay;
    if (groups === undefined || groups.length < 2) return timeSignatureDigits(time.beats);
    return groups.flatMap((group, index) => [...(index === 0 ? [] : ["timeSigPlus"]), ...timeSignatureDigits(group)]);
  };
  const timeSignatureGlyphScale = (name: string, targetHeight: number): number => {
    const bBox = metrics(name).bBox;
    const height = bBox.bBoxNE[1] - bBox.bBoxSW[1];
    return height > 0 ? targetHeight / height : 1;
  };
  const timeSignatureRowWidth = (names: readonly string[], targetHeight: number): number => names.reduce((sum, name, index) => {
    const glyphMetrics = metrics(name);
    const scale = timeSignatureGlyphScale(name, targetHeight);
    let width = sum + glyphMetrics.advanceWidth * scale;
    if (index === 0) width -= glyphMetrics.bBox.bBoxSW[0] * scale;
    if (index === names.length - 1) width -= (glyphMetrics.advanceWidth - glyphMetrics.bBox.bBoxNE[0]) * scale;
    return width;
  }, 0);
  const timeSignatureRowLeftBearing = (names: readonly string[], targetHeight: number): number => {
    const first = names[0];
    return first === undefined ? 0 : metrics(first).bBox.bBoxSW[0] * timeSignatureGlyphScale(first, targetHeight);
  };
  const staffEntries = collectStaffEntries(score, settings.staffDisplay);
  const measureCount = Math.max(0, ...staffEntries.map((entry) => entry.measures.length));
  const lineSpacing = settings.staffHeight / 4;
  const noteSpacing = Number.isFinite(settings.noteSpacing) && settings.noteSpacing >= 0
    ? settings.noteSpacing
    : DEFAULT_OPTIONS.noteSpacing;
  const measureWidths = Array.from({ length: measureCount }, (_, index) => {
    let duration = fraction(0, 1);
    let multiMeasureRest = 0;
    for (const entry of staffEntries) {
      const measure = entry.measures[index];
      if (measure !== undefined) {
        const current = measureDuration(measure, entry.attributes[index]);
        if (compareFractions(current, duration) > 0) duration = current;
        multiMeasureRest = Math.max(multiMeasureRest, measure.multiMeasureRest ?? 0);
      }
    }
    if (multiMeasureRest > 1) return settings.minMeasureWidth + Math.min(24, multiMeasureRest * 2.5);
    const rhythmic = Math.max(
      fractionToNumber(duration) * DURATION_SPACING_SCALE,
      rhythmicWidth(measureOnsetPoints(staffEntries, index), duration, noteSpacing),
    );
    return settings.minMeasureWidth + rhythmic + engravingPaddingForMeasure(staffEntries, index);
  });
  const layoutBreaks = Array.from({ length: measureCount }, (_, index) => {
    let value: "system" | "page" | undefined;
    for (const entry of staffEntries) {
      const stated = entry.measures[index]?.layoutBreak;
      if (stated === "page") return "page" as const;
      if (stated === "system") value = "system";
    }
    return value;
  });

  const pages: PageLayout[] = [];
  const systems: SystemLayout[] = [];
  const staves: StaffLayout[] = [];
  const measures: MeasureLayout[] = [];
  const events: EventLayout[] = [];
  const slurHeightFor = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    below: boolean,
    partId: string,
    staffNumber: number,
    voiceNumber: number,
    systemIndex: number,
    excluded: ReadonlySet<string>,
  ): number => {
    let height = Math.abs(spanCurveHeight(x1, y1, x2, y2, 1.5, below));
    if (x2 - x1 > 1e-6) {
      const base = below ? Math.max(y1, y2) : Math.min(y1, y2);
      for (const other of events) {
        if (excluded.has(other.sourceId) || other.noteheads.some((head) => excluded.has(head.sourceId))) continue;
        if (other.partId !== partId || other.staffNumber !== staffNumber || other.voiceNumber !== voiceNumber || other.systemIndex !== systemIndex) continue;
        const head = other.noteheads[0];
        if (head === undefined) continue;
        const center = head.x + (head.bBox.bBoxNE[0] + head.bBox.bBoxSW[0]) / 2;
        if (!(center > x1 && center < x2)) continue;
        const t = (center - x1) / (x2 - x1);
        // A note this close to an endpoint is cleared by the endpoint edge itself;
        // raising the whole curve for it would need an unbounded height.
        if (!(t > 0.02 && t < 0.98)) continue;
        const inkTop = Math.min(...other.noteheads.map((notehead) => notehead.y - notehead.bBox.bBoxNE[1]));
        const inkBottom = Math.max(...other.noteheads.map((notehead) => notehead.y - notehead.bBox.bBoxSW[1]));
        const required = below ? inkBottom + 0.6 : inkTop - 0.6;
        for (let attempt = 0; attempt < 8; attempt += 1) {
          const control = below ? base + height : base - height;
          const curve = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * control + t ** 2 * y2;
          const delta = below ? required - curve : curve - required;
          if (delta <= 1e-6) break;
          height = Math.min(MAX_SLUR_HEIGHT, height + delta / (2 * t * (1 - t)) + 0.05);
          if (height >= MAX_SLUR_HEIGHT - 1e-9) break;
        }
      }
    }
    if (height >= MAX_SLUR_HEIGHT - 1e-9) {
      height = MAX_SLUR_HEIGHT;
      const path = [...excluded][0];
      diagnostics.push({ code: "SLUR_HEIGHT_CLAMPED", severity: "warning", message: `Slur height clamped to ${MAX_SLUR_HEIGHT} staff spaces`, ...(path === undefined ? {} : { path }) });
    }
    return below ? -height : height;
  };
  const symbols: SymbolLayout[] = [];
  const chordSymbols: ChordSymbolLayout[] = [];
  const figuredBass: FiguredBassLayout[] = [];
  const hairpins: HairpinLayout[] = [];
  const endings: EndingLayout[] = [];
  const navigations: NavigationLayout[] = [];
  const beams: BeamLayout[] = [];
  const spans: SpanLayout[] = [];
  const tuplets: TupletLayout[] = [];
  const partGroups: PartGroupLayout[] = [];
  const marks: MarkLayout[] = [];
  const lyrics: LyricLayout[] = [];
  const eventLayouts = new Map<string, EventLayout>();
  const eventModels = new Map<string, EventRecord>();
  const beamBuckets = new Map<string, string[]>();
  const crossBeamCandidates = new Map<string, string[]>();
  const beamGroupState = new Map<string, { serial: number; closed: boolean }>();
  const shownPartNames = new Set<string>();

  const continuous = settings.layoutMode === "continuous";
  const groups: number[][] = [];
  // A clef, key or time is drawn only at the score's start and where it changes.
  const headerAllowance = 5.5;
  const headerWidths = Array.from({ length: measureCount }, (_, index) => {
    if (index === 0) return headerAllowance;
    for (const entry of staffEntries) {
      if (!sameClef(entry.clefs[index], entry.endClefs[index - 1]) || !sameKey(entry.keys[index], entry.keys[index - 1]) || !sameTime(entry.times[index], entry.times[index - 1])) {
        return headerAllowance;
      }
    }
    return 0;
  });
  const pageWidth = continuous
    ? settings.margin * 2 + measureWidths.reduce((sum, width, index) => sum + Math.max(settings.minMeasureWidth, width) + (headerWidths[index] ?? 0), 0)
    : settings.pageWidth;
  const showPartNames = score.parts.length > 1 || score.parts.some((part) => part.staves.length > 1);
  const partNameWidth = showPartNames ? Math.max(0, ...score.parts.map((part) => singleLineText(part.name ?? "").length * 0.8)) : 0;
  const partNameGutter = partNameWidth > 0 ? partNameWidth + 2 : 0;
  const availableWidth = pageWidth - settings.margin * 2 - partNameGutter;
  const setupLinesByEntry = new Map<string, readonly string[]>();
  const setupWidth = Math.max(8, availableWidth);
  for (const entry of staffEntries) {
    if (entry.setupText === undefined) continue;
    const wrapped = wrapSetupText(entry.setupText, setupWidth);
    setupLinesByEntry.set(`${entry.partId}:${entry.staffNumber}`, wrapped.lines);
    if (wrapped.wrapped) {
      diagnostics.push({ code: "GUITAR_SETUP_TEXT_WRAPPED", severity: "warning", message: `Guitar setup text "${entry.setupText}" was wrapped to ${wrapped.lines.length} lines to fit the page` });
    }
  }
  let group: number[] = [];
  let groupWidth = 0;
  // A measure's natural width is its readable width; pack by that, not by the
  // much smaller absolute floor, so a system is not squeezed to fit extra bars.
  const packingTolerance = 1.08;
  for (let index = 0; index < measureCount; index += 1) {
    const preferredWidth = Math.max(settings.minMeasureWidth, measureWidths[index] ?? settings.minMeasureWidth) + (headerWidths[index] ?? 0);
    if (group.length > 0 && !continuous && (layoutBreaks[index] !== undefined || group.length >= settings.maxMeasuresPerSystem || groupWidth + preferredWidth > availableWidth * packingTolerance)) {
      groups.push(group);
      group = [];
      groupWidth = 0;
    }
    group.push(index);
    groupWidth += preferredWidth;
  }
  if (group.length > 0) groups.push(group);

  let pageIndex = 0;
  const title = score.title?.trim();
  const subtitle = score.subtitle?.trim();
  const composer = score.composer?.trim();
  const lyricist = score.lyricist?.trim();
  const copyright = score.copyright?.trim();
  const headerVisible = settings.includeHeader !== false && [title, subtitle, composer, lyricist, copyright].some((value) => (value?.length ?? 0) > 0);
  const headerHeight = headerVisible ? 12 : 0;
  const firstMeasure = staffEntries[0]?.measures[0];
  const firstClef = staffEntries[0]?.clefs[0];
  const hasInitialTempo = firstMeasure?.attributes?.tempo !== undefined
    || firstMeasure?.directions?.some((direction) => direction.kind === "tempo") === true;
  const hasTempoDirection = firstMeasure?.directions?.some((direction) => direction.kind === "tempo") === true;
  const firstTopNoteY = topmostNoteY(firstMeasure, firstClef, 0, settings.staffHeight);
  const initialTempoFloor = Math.min(hasTempoDirection ? -8 : -6, Number.isFinite(firstTopNoteY) ? firstTopNoteY - 3 : -6);
  // Keep the first tempo below the composer/lyricist line as well as inside the page.
  const tempoTopPadding = hasInitialTempo ? Math.max(6, Math.ceil(headerHeight - 2 - initialTempoFloor)) : 0;
  const initialSpacing = layoutSpacingAt(score, 0);
  const minimumCursorY = settings.margin + Math.max(headerHeight, tempoTopPadding);
  let cursorY = minimumCursorY;
  if (initialSpacing?.topSystemDistance !== undefined) {
    cursorY = Math.max(minimumCursorY, initialSpacing.topSystemDistance - 2);
  }
  const currentPage = (): PageLayout => {
    const existing = pages[pageIndex];
    if (existing !== undefined) return existing;
    const created: PageLayout = { index: pageIndex, width: pageWidth, height: settings.pageHeight, systemIndexes: [] };
    pages[pageIndex] = created;
    return created;
  };
  if (headerVisible) {
    currentPage();
    const titleX = continuous ? settings.margin + 20 : pageWidth / 2;
    const composerX = continuous ? settings.margin + 55 : pageWidth - settings.margin;
    const copyrightX = continuous ? settings.margin + 20 : pageWidth / 2;
    if ((title?.length ?? 0) > 0) {
      symbols.push({ kind: "title", partId: "", staffNumber: 0, measureIndex: 0, systemIndex: 0, pageIndex: 0, x: titleX, y: settings.margin + 3.2, text: title ?? "" });
    }
    if ((subtitle?.length ?? 0) > 0) {
      symbols.push({ kind: "subtitle", partId: "", staffNumber: 0, measureIndex: 0, systemIndex: 0, pageIndex: 0, x: titleX, y: settings.margin + 5.8, text: subtitle ?? "" });
    }
    if ((lyricist?.length ?? 0) > 0) {
      symbols.push({ kind: "lyricist", partId: "", staffNumber: 0, measureIndex: 0, systemIndex: 0, pageIndex: 0, x: settings.margin, y: settings.margin + 8.4, text: lyricist ?? "" });
    }
    if ((composer?.length ?? 0) > 0) {
      symbols.push({ kind: "composer", partId: "", staffNumber: 0, measureIndex: 0, systemIndex: 0, pageIndex: 0, x: composerX, y: settings.margin + 8.4, text: composer ?? "" });
    }
    if ((copyright?.length ?? 0) > 0) {
      symbols.push({ kind: "copyright", partId: "", staffNumber: 0, measureIndex: 0, systemIndex: 0, pageIndex: 0, x: copyrightX, y: settings.pageHeight - settings.margin + 0.5, text: copyright ?? "" });
    }
  }

  const entryHeight = (entry: StaffEntry): number => Math.max(4, (entry.lines ?? 5) - 1) * lineSpacing;
  const lyricExtents = (entry: StaffEntry): { above: number; below: number } => {
    const staffHeight = entryHeight(entry);
    let above = 0;
    let below = staffHeight;
    for (const [measureIndex, measure] of entry.measures.entries()) {
      const clef = entry.clefs[measureIndex];
      for (const voice of measure.voices) {
        for (const event of voice.events) {
          if (event.kind === "rest") continue;
          const eventClef = clefAtPosition(measure, clef, event.position, entry.attributes[measureIndex]?.clefChanges);
          const eventYs = event.kind === "note"
            ? [staffY(event.pitch, clefForPitchBasis(eventClef, event.pitch, event.soundingPitch), 0, staffHeight)]
            : event.tones.map((tone) => staffY(tone.pitch, clefForPitchBasis(eventClef, tone.pitch, tone.soundingPitch), 0, staffHeight));
          if (eventYs.length === 0) continue;
          const eventTop = Math.min(0, ...eventYs);
          const lyrics = event.lyrics ?? [];
          // Assume the worst articulation/ornament stack for an above lyric; over-reserving is safe.
          const aboveMarks = (event.articulations?.length ?? 0) > 0
            ? Math.min(eventTop - 1.5 * lineSpacing, eventTop - (2 + (event.articulations?.length ?? 0) * 1.2) * lineSpacing)
            : eventTop - (2 + (event.ornaments?.length ?? 0) * 1.2) * lineSpacing;
          const aboveBase = Math.min(eventTop - 6.2 * lineSpacing, aboveMarks - 2.4 * lineSpacing);
          lyrics.forEach((lyric, verseIndex) => {
            if (lyric.placement === "above") {
              above = Math.max(above, -(aboveBase - verseIndex * 1.6 * lineSpacing - 1.5 * lineSpacing));
            } else {
              below = Math.max(below, staffHeight + (4.2 + verseIndex * 1.6 + 1.5) * lineSpacing);
            }
          });
        }
      }
    }
    return { above, below };
  };
  // Staff spacing includes below-staff lyrics and the above lyrics of the next staff.
  const tabStemExtent = (entry: StaffEntry): number => entry.display === "tab" ? TAB_STEM_LENGTH * lineSpacing : 0;
  const entryBodyHeights = staffEntries.map(entryHeight);
  const entryLayoutHeights = staffEntries.map((entry) => entryHeight(entry) + tabStemExtent(entry));
  const lyricExtentsByEntry = staffEntries.map(lyricExtents);
  const entryHeights = staffEntries.map((entry, index) => {
    const own = lyricExtentsByEntry[index]!;
    const nextAbove = lyricExtentsByEntry[index + 1]?.above ?? 0;
    return Math.max(entryLayoutHeights[index]!, own.below + nextAbove);
  });
  const entryTopsFor = (
    spacing: LayoutSpacing | undefined,
    minimumTop = 0,
    heights: readonly number[] = entryHeights,
    firstAbove = lyricExtentsByEntry[0]?.above ?? 0,
  ): { tops: number[]; total: number } => {
    const tops: number[] = [];
    const topPad = Math.max(firstAbove, minimumTop);
    let nextEntryTop = topPad;
    let total = topPad;
    for (const [index, height] of heights.entries()) {
      tops.push(nextEntryTop);
      const gap = spacing?.staffDistances?.[String(staffEntries[index]!.staffNumber)] ?? settings.staffGap;
      if (index < heights.length - 1) total += gap;
      nextEntryTop += height + gap;
    }
    return { tops, total };
  };
  const entryHeightByKey = new Map<string, number>();
  for (const [index, entry] of staffEntries.entries()) entryHeightByKey.set(`${entry.partId}:${entry.staffNumber}`, entryBodyHeights[index]!);
  const tempoRelativeY = (measure: Measure, clef: Clef | undefined, entry: StaffEntry, measureIndex: number): number => {
    const floor = -(entry.percussion ? 5 : 6) * lineSpacing;
    const topNoteY = topmostNoteY(measure, clef, 0, entryHeight(entry), entry.attributes[measureIndex]?.clefChanges);
    return Number.isFinite(topNoteY) ? Math.min(floor, topNoteY - 3 * lineSpacing) : floor;
  };
  const uniqueNavigations = (measure: Measure): readonly NavigationControl[] => {
    const seen = new Set<string>();
    return (measure.navigation ?? []).filter((navigation) => {
      const key = `${navigation.kind}:${navigation.position === undefined ? "0/1" : fractionKey(navigation.position)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  const markExtentsByEntry = staffEntries.map((entry) => entry.measures.map((measure, measureIndex) => {
    const staffHeight = entryHeight(entry);
    let above = 0;
    let below = 0;
    if (entry.staffNumber === 1) {
      const aboveDirections = new Map<string, number>();
      const belowDirections = new Map<string, number>();
      for (const direction of measure.directions ?? []) {
        if (direction.kind === "hairpin" || direction.kind === "ottava" || direction.kind === "pedal") continue;
        if (direction.kind === "tempo") {
          const relative = tempoRelativeY(measure, entry.clefs[measureIndex], entry, measureIndex);
          above = Math.max(above, -relative + 1.9);
          continue;
        }
        const placement = direction.placement ?? (direction.kind === "dynamic" ? "below" : "above");
        const key = fractionKey(direction.position);
        if (placement === "above") {
          const stack = aboveDirections.get(key) ?? 0;
          aboveDirections.set(key, stack + 1);
          above = Math.max(above, (7.8 + stack * DIRECTION_STACK_GAP) * lineSpacing + 1.8);
        } else {
          const stack = belowDirections.get(key) ?? 0;
          belowDirections.set(key, stack + 1);
          below = Math.max(below, staffHeight + (4.2 + stack * DIRECTION_STACK_GAP) * lineSpacing + 1.5);
        }
      }
      const navigationStacks = new Map<string, number>();
      for (const navigation of uniqueNavigations(measure)) {
        const key = navigation.position === undefined ? "0/1" : fractionKey(navigation.position);
        const stack = navigationStacks.get(key) ?? 0;
        navigationStacks.set(key, stack + 1);
        const height = navigation.kind === "segno" ? 3.04 : navigation.kind === "coda" ? 3.6 : 1.35;
        above = Math.max(above, (6.8 + stack * NAVIGATION_STACK_GAP) * lineSpacing + height);
      }
    }
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        if (event.kind === "rest") continue;
        const guitarMarks = (event.guitarTechniques ?? []).filter((technique) => technique.kind !== "dead-note" && technique.kind !== "ghost-note" && !(technique.type === "start" || technique.type === "stop"));
        if (guitarMarks.length > 0) above = Math.max(above, 6 * lineSpacing);
        if ((event.fingering?.length ?? 0) > 0) above = Math.max(above, (2.4 + (event.fingering!.length - 1) * 1.2 + 1.2) * lineSpacing);
      }
    }
    const clef = entry.clefs[measureIndex];
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        if (event.kind === "rest" || (event.dynamics ?? []).length === 0) continue;
        const eventClef = clefAtPosition(measure, clef, event.position, entry.attributes[measureIndex]?.clefChanges);
        const eventYs = event.kind === "note"
          ? [staffY(event.pitch, clefForPitchBasis(eventClef, event.pitch, event.soundingPitch), 0, staffHeight)]
          : event.tones.map((tone) => staffY(tone.pitch, clefForPitchBasis(eventClef, tone.pitch, tone.soundingPitch), 0, staffHeight));
        if (eventYs.length === 0) continue;
        const eventTop = Math.min(0, ...eventYs);
        const aboveDynamics = (event.dynamics ?? []).filter((dynamic) => (dynamic.placement ?? "below") === "above").length;
        const belowDynamics = (event.dynamics ?? []).filter((dynamic) => (dynamic.placement ?? "below") !== "above").length;
        if (aboveDynamics > 0) above = Math.max(above, -eventTop + (3 + (aboveDynamics - 1) * 1.2) * lineSpacing + 1.8);
        if (belowDynamics > 0) below = Math.max(below, staffHeight + (2.2 + (belowDynamics - 1) * 1.2) * lineSpacing + 1.5);
      }
    }
    if (entry.display === "tab") above = Math.max(above, 0.8 * lineSpacing);
    return { above, below };
  }));
  const chordRelativeY = (measure: Measure, clef: Clef | undefined, entry: StaffEntry, measureIndex: number): number =>
    Math.min(-8 * lineSpacing, tempoRelativeY(measure, clef, entry, measureIndex) - 2 * lineSpacing);
  const chordAboveExtents = staffEntries.map((entry) => {
    if (entry.staffNumber !== 1) return 0;
    let above = 0;
    for (const [measureIndex, measure] of entry.measures.entries()) {
      const chordRelative = chordRelativeY(measure, entry.clefs[measureIndex], entry, measureIndex);
      for (const chord of measure.chordSymbols ?? []) {
        if ((chord.placement ?? "above") === "below") continue;
        const top = chordRelative - (chord.frame === undefined ? 1.4 : chordFrameHeight(chord.frame) + CHORD_MARKER_ROW + CHORD_NAME_ASCENT + CHORD_NAME_DESCENT + CHORD_NAME_GAP);
        above = Math.max(above, -top);
      }
    }
    return above;
  });

  const lastTempoByStaff = new Map<string, Tempo>();
  const octaveStarts = new Map<string, { x: number; y: number; pageIndex: number; systemIndex: number; size: number; direction: "up" | "down"; sourceId: string }>();
  const pedalStarts = new Map<string, { x: number; y: number; pageIndex: number; systemIndex: number; sourceId: string }>();

  for (const [groupIndex, measureIndexes] of groups.entries()) {
    const firstMeasureIndex = measureIndexes[0];
    const systemSpacing = layoutSpacingAt(score, firstMeasureIndex ?? 0);
    const chordTopExtent = chordAboveExtents[0] ?? 0;
    const systemMarkAbove = staffEntries.map((_, index) =>
      Math.max(0, ...measureIndexes.map((measureIndex) => markExtentsByEntry[index]?.[measureIndex]?.above ?? 0)));
    const systemMarkBelow = staffEntries.map((_, index) =>
      Math.max(0, ...measureIndexes.map((measureIndex) => markExtentsByEntry[index]?.[measureIndex]?.below ?? 0)));
    const systemEntryHeights = staffEntries.map((entry, index) => {
      const ownBelow = Math.max(lyricExtentsByEntry[index]?.below ?? 0, systemMarkBelow[index] ?? 0);
      const nextAbove = Math.max(lyricExtentsByEntry[index + 1]?.above ?? 0, systemMarkAbove[index + 1] ?? 0);
      return Math.max(entryLayoutHeights[index] ?? entryHeight(entry), ownBelow + nextAbove);
    });
    let systemEntryTops: number[] = [];
    let systemStaffGapTotal = 0;
    let systemHeight = 0;
    const chordMinimumTop = chordTopExtent === 0 ? 0 : Math.max(0, settings.margin + chordTopExtent - (cursorY + 2) + 0.01);
    const firstEntry = staffEntries[0];
    const setupLines = systems.length === 0 && firstEntry !== undefined
      ? setupLinesByEntry.get(`${firstEntry.partId}:${firstEntry.staffNumber}`)
      : undefined;
    const setupHeight = (setupLines?.length ?? 0) * SETUP_TEXT_LINE_HEIGHT;
    const contentAbove = Math.max(systemMarkAbove[0] ?? 0, chordTopExtent);
    const setupTopPad = setupLines === undefined ? 0 : contentAbove + SETUP_TEXT_CLEARANCE + setupHeight;
    const computeSystemGeometry = (): void => {
      const minimumTop = Math.max(chordMinimumTop, setupTopPad);
      const geometry = entryTopsFor(systemSpacing, minimumTop, systemEntryHeights, systemMarkAbove[0] ?? 0);
      systemEntryTops = geometry.tops;
      systemStaffGapTotal = geometry.total;
      systemHeight = systemEntryHeights.reduce((sum, height) => sum + height, 0) + systemStaffGapTotal + 4;
    };
    computeSystemGeometry();
    const previousSystem = systems.at(-1);
    if (!continuous && firstMeasureIndex !== undefined && layoutBreaks[firstMeasureIndex] === "page" && previousSystem !== undefined && previousSystem.pageIndex === pageIndex) {
      pageIndex += 1;
      cursorY = settings.margin;
    }
    const systemsOnPage = pages[pageIndex]?.systemIndexes.length ?? 0;
    if (!continuous && settings.maxSystemsPerPage !== undefined && systemsOnPage >= settings.maxSystemsPerPage && cursorY > settings.margin) {
      pageIndex += 1;
      cursorY = settings.margin;
    } else if (!continuous && cursorY + systemHeight + settings.margin > settings.pageHeight && cursorY > settings.margin) {
      pageIndex += 1;
      cursorY = settings.margin;
    }
    computeSystemGeometry();
    const systemIndex = systems.length;
    const naturalWidths = measureIndexes.map((index, positionInSystem) => {
      const statedHeader = headerWidths[index] ?? 0;
      const systemHeader = positionInSystem === 0 ? Math.max(headerAllowance, statedHeader) : statedHeader;
      return (measureWidths[index] ?? settings.minMeasureWidth) + systemHeader;
    });
    const baseWidth = naturalWidths.reduce((sum, width) => sum + width, 0);
    const systemWidth = availableWidth;
    const widthScale = baseWidth > 0 ? systemWidth / baseWidth : 1;
    const widthFor = (index: number): number => {
      const positionInSystem = measureIndexes.indexOf(index);
      return (naturalWidths[positionInSystem] ?? settings.minMeasureWidth) * widthScale;
    };
    const system: SystemLayout = {
      index: systemIndex,
      pageIndex,
      x: settings.margin + partNameGutter,
      y: cursorY,
      width: systemWidth,
      height: systemHeight,
      measureIndexes,
    };
    systems.push(system);
    const page = currentPage();
    pages[pageIndex] = { ...page, systemIndexes: [...page.systemIndexes, systemIndex], height: Math.max(page.height, cursorY + systemHeight + settings.margin) };

    const systemStaffTops = new Map<string, number>();
    for (const [entryIndex, entry] of staffEntries.entries()) {
      const top = cursorY + 2 + systemEntryTops[entryIndex]!;
      systemStaffTops.set(`${entry.partId}:${entry.staffNumber}`, top);
      staves.push({
        partId: entry.partId,
        staffId: entry.staffId,
        staffNumber: entry.staffNumber,
        systemIndex,
        pageIndex,
        x: settings.margin + partNameGutter,
        y: top,
        width: systemWidth,
        height: entryBodyHeights[entryIndex]!,
        lineSpacing,
        lines: entry.lines,
        ...(entry.display === "standard" ? {} : { display: entry.display }),
      });
    }

    let measureX = settings.margin + partNameGutter;
    for (const [positionInSystem, measureIndex] of measureIndexes.entries()) {
      const width = positionInSystem === measureIndexes.length - 1
        ? settings.margin + partNameGutter + systemWidth - measureX
        : widthFor(measureIndex);
      for (const entry of staffEntries) {
        const measure = entry.measures[measureIndex];
        if (measure === undefined) continue;
        const staffTop = systemStaffTops.get(`${entry.partId}:${entry.staffNumber}`) ?? cursorY + 2;
        const staffHeight = entryHeightByKey.get(`${entry.partId}:${entry.staffNumber}`) ?? settings.staffHeight;
        const clef = entry.clefs[measureIndex];
        const key = entry.keys[measureIndex];
        const time = entry.times[measureIndex];
        const previousClef = measureIndex === 0 ? undefined : entry.endClefs[measureIndex - 1];
        const previousKey = measureIndex === 0 ? undefined : entry.keys[measureIndex - 1];
        const previousTime = measureIndex === 0 ? undefined : entry.times[measureIndex - 1];
        // Every system restates its clef and key; a time signature is restated only when it changes.
        const systemStart = positionInSystem === 0;
        const clefChanged = systemStart || measureIndex === 0 || !sameClef(clef, previousClef);
        const keyChanged = systemStart || measureIndex === 0 || !sameKey(key, previousKey);
        const timeChanged = measureIndex === 0 || !sameTime(time, previousTime);
        const measureLayout: MeasureLayout = {
          index: measureIndex,
          number: measure.number,
          partId: entry.partId,
          measureId: measure.id,
          staffId: entry.staffId,
          staffNumber: entry.staffNumber,
          systemIndex,
          pageIndex,
          x: measureX,
          y: staffTop,
          width,
          height: staffHeight,
          barlines: measure.barlines ?? [],
          ...(measure.multiMeasureRest === undefined ? {} : { multiMeasureRest: measure.multiMeasureRest }),
          ...(entry.display === "standard" ? {} : { display: entry.display }),
        };
        measures.push(measureLayout);
        const keyAlterForPitch = (pitch: Pitch): number => key?.fifths === undefined ? 0 : keyAlterForStep(pitch.step, key.fifths);
        const accidentalState = new Map<string, number>();
        const accidentalNeeds = new Map<string, boolean>();
        const accidentalOrder: { position: Fraction; pitch: Pitch; sourceId: string; display?: AccidentalDisplay; tied?: boolean }[] = [];
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            if (event.kind === "rest") continue;
            const tones = event.kind === "note"
              ? [{ pitch: event.pitch, sourceId: event.id, ...(event.accidentalDisplay === undefined ? {} : { display: event.accidentalDisplay }), ...(event.tie?.stop === true ? { tied: true } : {}) }]
              : event.tones.map((tone) => ({ pitch: tone.pitch, sourceId: tone.id, ...(tone.accidentalDisplay === undefined ? {} : { display: tone.accidentalDisplay }), ...(tone.tie?.stop === true ? { tied: true } : {}) }));
            for (const tone of tones) accidentalOrder.push({ position: event.position, ...tone });
          }
        }
        accidentalOrder.sort((left, right) => compareFractions(left.position, right.position));
        for (const tone of accidentalOrder) {
          const accidentalKey = `${tone.pitch.step}${tone.pitch.octave}`;
          const previousAlter = accidentalState.get(accidentalKey) ?? keyAlterForPitch(tone.pitch);
          accidentalState.set(accidentalKey, tone.pitch.alter);
          accidentalNeeds.set(tone.sourceId, tone.display !== undefined || (tone.tied !== true && tone.pitch.alter !== previousAlter));
        }

        const clefYFor = (value: Clef | undefined): number => {
          const line = value?.line !== undefined && value.line > 0
            ? value.line
            : value?.sign === "F" ? 4 : value?.sign === "C" ? 3 : 2;
          return value?.sign === "G" || value?.sign === "F" || value?.sign === "C"
            ? staffTop + (entry.lines - Math.min(entry.lines, line)) * lineSpacing
            : staffTop + ((entry.lines - 1) / 2) * lineSpacing;
        };
        let symbolX = measureX + 1;
        let headerRight = symbolX;
        const tablatureClef = entry.display === "tab" && clef?.sign === "TAB";
        if (clefChanged) {
          const glyphName = clefGlyph(clef, entry.lines);
          if (glyphName !== undefined) {
            const clefMetrics = metrics(glyphName);
            const staffHeight = Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing;
            const inkHeight = clefMetrics.bBox.bBoxNE[1] - clefMetrics.bBox.bBoxSW[1];
            const scale = tablatureClef && inkHeight > 0 ? staffHeight / inkHeight : 1;
            const centerOffset = tablatureClef ? (clefMetrics.bBox.bBoxNE[1] + clefMetrics.bBox.bBoxSW[1]) / 2 * scale : 0;
            symbols.push({ kind: "clef", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: symbolX, y: clefYFor(clef) + centerOffset, glyphName, ...(scale === 1 ? {} : { scale }) });
            headerRight = Math.max(headerRight, symbolX + clefMetrics.bBox.bBoxNE[0] * scale);
            symbolX += clefMetrics.advanceWidth * scale + (tablatureClef ? TAB_CLEF_TIME_GAP : 0.5);
          }
        }
        if (keyChanged && key !== undefined && entry.display !== "tab" && clef?.sign !== "percussion" && clef?.sign !== "none") {
          if (previousKey !== undefined) {
            for (const cancellation of keySignatureCancellationGlyphs(previousKey.fifths, key.fifths, clef)) {
              const y = staffTop + 4 * lineSpacing - cancellation.staffStep * lineSpacing;
              symbols.push({ kind: "key", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: symbolX, y, glyphName: cancellation.glyphName });
              headerRight = Math.max(headerRight, symbolX + metrics(cancellation.glyphName).bBox.bBoxNE[0]);
              symbolX += metrics(cancellation.glyphName).advanceWidth + 0.15;
            }
            if (previousKey.fifths !== key.fifths && previousKey.fifths !== 0) symbolX += 0.4;
          }
          for (const signature of keySignatureGlyphs(key.fifths, clef)) {
            const y = staffTop + 4 * lineSpacing - signature.staffStep * lineSpacing;
            symbols.push({ kind: "key", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: symbolX, y, glyphName: signature.glyphName });
            headerRight = Math.max(headerRight, symbolX + metrics(signature.glyphName).bBox.bBoxNE[0]);
            symbolX += metrics(signature.glyphName).advanceWidth + 0.15;
          }
          if (key.fifths !== 0) symbolX += 0.4;
        }
        if (timeChanged && time !== undefined) {
          const staffCenter = staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing / 2;
          if (time.symbol === "common" || time.symbol === "cut") {
            const glyphName = time.symbol === "common" ? "timeSigCommon" : "timeSigCutCommon";
            const bBox = metrics(glyphName).bBox;
            const glyphCenter = (bBox.bBoxNE[1] + bBox.bBoxSW[1]) / 2;
            symbols.push({ kind: "time", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: symbolX, y: staffCenter + glyphCenter, glyphName });
            headerRight = Math.max(headerRight, symbolX + bBox.bBoxNE[0]);
            symbolX += metrics(glyphName).advanceWidth + 0.5;
          } else {
            const numerator = timeSignatureNumerator(time);
            const denominator = timeSignatureDigits(time.beatUnit);
            const staffHeight = Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing;
            const tablatureTime = entry.display === "tab";
            const targetHeight = tablatureTime
              ? Math.max(lineSpacing, (staffHeight - TAB_TIME_ROW_GAP * lineSpacing) / 2)
              : 2 * lineSpacing;
            const columnWidth = Math.max(timeSignatureRowWidth(numerator, targetHeight), timeSignatureRowWidth(denominator, targetHeight));
            const rowOffset = tablatureTime ? targetHeight / 2 + (TAB_TIME_ROW_GAP / 2) * lineSpacing : lineSpacing;
            const pushRow = (names: readonly string[], centerY: number): void => {
              let x = symbolX + (columnWidth - timeSignatureRowWidth(names, targetHeight)) / 2 - timeSignatureRowLeftBearing(names, targetHeight);
              for (const glyphName of names) {
                const scale = timeSignatureGlyphScale(glyphName, targetHeight);
                const bBox = metrics(glyphName).bBox;
                const glyphCenter = (bBox.bBoxNE[1] + bBox.bBoxSW[1]) / 2;
                symbols.push({ kind: "time", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x, y: centerY + glyphCenter * scale, glyphName, scale });
                headerRight = Math.max(headerRight, x + bBox.bBoxNE[0] * scale);
                x += metrics(glyphName).advanceWidth * scale;
              }
            };
            pushRow(numerator, staffCenter - rowOffset);
            pushRow(denominator, staffCenter + rowOffset);
            symbolX += columnWidth + 0.5;
          }
        }
        if (entry.staffNumber === 1) {
          if (showPartNames && entry.partName.trim().length > 0 && !shownPartNames.has(entry.partId)) {
            shownPartNames.add(entry.partId);
            const partStaves = staves.filter((staff) => staff.systemIndex === systemIndex && staff.partId === entry.partId);
            const partTop = partStaves.length === 0 ? staffTop : Math.min(...partStaves.map((staff) => staff.y));
            const partBottom = partStaves.length === 0 ? staffTop : Math.max(...partStaves.map((staff) => staff.y + staff.height));
            symbols.push({ kind: "part", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: settings.margin, y: (partTop + partBottom) / 2 + 0.5, text: singleLineText(entry.partName) });
          }
          if (entry === staffEntries[0] && positionInSystem === 0 && measureIndex > 0) {
            symbols.push({ kind: "measureNumber", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: measureX, y: staffTop - 3.6 * lineSpacing, text: measure.number });
          }
        }
        if (positionInSystem === 0 && systemIndex === 0 && entry === firstEntry && setupLines !== undefined) {
          const bottomY = staffTop - contentAbove - SETUP_TEXT_CLEARANCE;
          setupLines.forEach((line, lineIndex) => {
            symbols.push({ kind: "text", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: measureX, y: bottomY - (setupLines.length - 1 - lineIndex) * SETUP_TEXT_LINE_HEIGHT, text: line });
          });
        }
        const tempoKey = `${entry.partId}:${entry.staffNumber}`;
        const previousTempo = lastTempoByStaff.get(tempoKey);
        const tempo = measure.attributes?.tempo;
        const tempoDirection = measure.directions?.find((direction) => direction.kind === "tempo");
        const pushTempo = (value: number, beatUnit: number, dots = 0, position?: Fraction): void => {
          const x = position === undefined ? Math.max(measureX + 4, symbolX + 0.4) : measureX + 4 + fractionToNumber(position) * Math.max(1, width - 5);
          const y = staffTop + tempoRelativeY(measure, clef, entry, measureIndex);
          const glyphName = metronomeGlyph(beatUnit);
          const advance = glyphName === undefined ? 0 : metrics(glyphName).advanceWidth;
          symbols.push({
            kind: "tempo", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x, y,
            text: `= ${tempoText(value)}`,
            ...(glyphName === undefined ? {} : { glyphName, textX: x + advance + 0.35 + dots * 0.5 }),
          });
          if (glyphName !== undefined) {
            for (let dot = 0; dot < dots; dot += 1) {
              symbols.push({ kind: "tempo", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: x + advance + 0.15 + dot * 0.5, y, glyphName: "augmentationDot" });
            }
          }
        };
        if (entry.staffNumber === 1 && tempoDirection !== undefined) {
          const value = Number(tempoDirection.value);
          if (Number.isFinite(value) && value > 0) pushTempo(value, tempo?.beatUnit ?? 4, tempo?.dots ?? 0, tempoDirection.position);
          else symbols.push({ kind: "tempo", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: measureX + 4 + fractionToNumber(tempoDirection.position) * Math.max(1, width - 5), y: staffTop + tempoRelativeY(measure, clef, entry, measureIndex), text: tempoDirection.value });
          if (tempo !== undefined) lastTempoByStaff.set(tempoKey, tempo);
        } else if (entry.staffNumber === 1 && tempo !== undefined && !sameTempo(tempo, previousTempo)) {
          pushTempo(tempo.beatsPerMinute, tempo.beatUnit, tempo.dots ?? 0);
          lastTempoByStaff.set(tempoKey, tempo);
        }
        const measureLength = measure.length ?? (time === undefined ? fraction(1, 1) : fraction(time.beats, time.beatUnit));
        const onsetKeys = new Set<string>();
        for (const voice of measure.voices) for (const event of voice.events) onsetKeys.add(fractionKey(event.position));
        const onsetPoints = [...onsetKeys]
          .map((key) => key.split("/").map(Number) as [number, number])
          .filter(([numerator, denominator]) => Number.isInteger(numerator) && Number.isInteger(denominator) && denominator > 0)
          .map(([numerator, denominator]) => fraction(numerator, denominator))
          .sort(compareFractions);
        const spacingPoints = [...onsetPoints, measureLength].sort(compareFractions);
        const spacingFractions = new Map<string, number>();
        let spacingTotal = 0;
        let spacingPrevious = 0;
        for (const point of spacingPoints) {
          const delta = Math.max(0, fractionToNumber(point) - spacingPrevious);
          spacingTotal += spacingGap(delta, noteSpacing);
          if (onsetKeys.has(fractionKey(point))) {
            spacingFractions.set(fractionKey(point), spacingTotal);
            spacingTotal += engravingPaddingAt(staffEntries, measureIndex, point);
          }
          spacingPrevious = fractionToNumber(point);
        }
        if (spacingTotal > 0) {
          for (const [key, value] of spacingFractions) spacingFractions.set(key, value / spacingTotal);
        }
        const spacingFraction = (position: Fraction): number => spacingFractions.get(fractionKey(position)) ?? fractionToNumber(position);

        const pendingDynamics: { readonly target: "symbol" | "mark"; readonly sourceId?: string; readonly value: string; readonly glyphName: string; readonly x: number; readonly placement: "above" | "below"; readonly order: number }[] = [];
        const directionStackAbove = new Map<string, number>();
        const directionStackBelow = new Map<string, number>();
        for (const direction of entry.staffNumber === 1 ? measure.directions ?? [] : []) {
          if (direction.kind === "tempo" || direction.kind === "hairpin") continue;
          const directionX = measureX + 1 + spacingFraction(direction.position) * Math.max(1, width - 2);
          if (direction.kind === "ottava" && direction.octaveShift !== undefined) {
            const shift = direction.octaveShift;
            const number = shift.number ?? 1;
            const key = `${entry.partId}:${number}`;
            if (shift.type === "up" || shift.type === "down") {
              octaveStarts.set(key, {
                x: directionX,
                y: shift.type === "up" ? staffTop - 4 * lineSpacing : staffTop + 8 * lineSpacing,
                pageIndex,
                systemIndex,
                size: shift.size,
                direction: shift.type,
                sourceId: direction.id,
              });
            } else if (shift.type === "stop") {
              const start = octaveStarts.get(key);
              if (start === undefined) {
                diagnostics.push({ code: "UNMATCHED_OCTAVE_SHIFT_STOP", severity: "warning", message: "An octave shift stop has no matching start" });
              } else {
                octaveStarts.delete(key);
                const label = start.size >= 15 ? (start.direction === "up" ? "15ma" : "15mb") : (start.direction === "up" ? "8va" : "8vb");
                spans.push({
                  kind: "ottava", text: label, pageIndex: start.pageIndex,
                  fromSourceId: start.sourceId, toSourceId: direction.id,
                  x1: start.x, y1: start.y, x2: directionX, y2: start.y, height: 0,
                  fromSystemIndex: start.systemIndex, toSystemIndex: systemIndex,
                });
              }
            }
            continue;
          }
          if (direction.kind === "pedal" && direction.pedal !== undefined) {
            const pedal = direction.pedal;
            const number = pedal.number ?? 1;
            const key = `${entry.partId}:${number}`;
            const pedalY = staffTop + 9 * lineSpacing;
            if (pedal.type === "start" || pedal.type === "change") {
              const previous = pedalStarts.get(key);
              if (pedal.type === "change" && previous !== undefined) {
                spans.push({
                  kind: "pedal", text: "Ped.", pageIndex: previous.pageIndex,
                  fromSourceId: previous.sourceId, toSourceId: direction.id,
                  x1: previous.x, y1: previous.y, x2: directionX, y2: previous.y, height: 0,
                  fromSystemIndex: previous.systemIndex, toSystemIndex: systemIndex,
                });
              }
              pedalStarts.set(key, { x: directionX, y: pedalY, pageIndex, systemIndex, sourceId: direction.id });
            } else if (pedal.type === "stop") {
              const start = pedalStarts.get(key);
              if (start === undefined) {
                diagnostics.push({ code: "UNMATCHED_PEDAL_STOP", severity: "warning", message: "A pedal stop has no matching start" });
              } else {
                pedalStarts.delete(key);
                spans.push({
                  kind: "pedal", text: "Ped.", pageIndex: start.pageIndex,
                  fromSourceId: start.sourceId, toSourceId: direction.id,
                  x1: start.x, y1: start.y, x2: directionX, y2: start.y, height: 0,
                  fromSystemIndex: start.systemIndex, toSystemIndex: systemIndex,
                });
              }
            }
            continue;
          }
          const glyphName = direction.kind === "dynamic" ? DYNAMIC_GLYPHS[direction.value] : undefined;
          const placement = direction.placement ?? (direction.kind === "dynamic" ? "below" : "above");
          if (direction.kind === "dynamic" && glyphName !== undefined) {
            pendingDynamics.push({ target: "symbol", sourceId: direction.id, value: direction.value, glyphName, x: directionX, placement, order: pendingDynamics.length });
            continue;
          }
          const directionKey = fractionKey(direction.position);
          const stacks = placement === "below" ? directionStackBelow : directionStackAbove;
          const stack = stacks.get(directionKey) ?? 0;
          stacks.set(directionKey, stack + 1);
          symbols.push({
            kind: direction.kind === "dynamic" && glyphName !== undefined ? "dynamic" : "text",
            partId: entry.partId,
            staffNumber: entry.staffNumber,
            measureIndex,
            systemIndex,
            pageIndex,
            x: measureX + 1 + spacingFraction(direction.position) * Math.max(1, width - 2),
            y: placement === "below"
              ? staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing + (4.2 + stack * DIRECTION_STACK_GAP) * lineSpacing
              : staffTop - (7.8 + stack * DIRECTION_STACK_GAP) * lineSpacing,
            placement,
            ...(glyphName === undefined ? { text: direction.value } : { glyphName }),
          });
        }
        const eventLeft = symbolX + 0.5;
        const contentWidth = Math.max(1, measureX + width - eventLeft - 1);
        const clefChangeEntries: { change: ClefChange; glyphName: string | undefined; advance: number; offsetBefore: number }[] = [...(entry.attributes[measureIndex]?.clefChanges ?? [])]
          .sort((left, right) => compareFractions(left.position, right.position))
          .map((change) => {
            const glyphName = clefGlyph(change.clef, entry.lines);
            return { change, glyphName, advance: glyphName === undefined ? 0 : metrics(glyphName).advanceWidth + 0.5, offsetBefore: 0 };
          });
        let clefOffset = 0;
        for (const entryChange of clefChangeEntries) {
          entryChange.offsetBefore = clefOffset;
          clefOffset += entryChange.advance;
        }
        const clefShiftAt = (position: Fraction): number => {
          let shift = 0;
          for (const entryChange of clefChangeEntries) {
            if (compareFractions(entryChange.change.position, position) > 0) break;
            shift += entryChange.advance;
          }
          return shift;
        };
        for (const entryChange of clefChangeEntries) {
          if (entryChange.glyphName === undefined) continue;
          symbols.push({
            kind: "clef", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex,
            x: eventLeft + spacingFraction(entryChange.change.position) * contentWidth + entryChange.offsetBefore,
            y: clefYFor(entryChange.change.clef),
            glyphName: entryChange.glyphName,
          });
        }
        let lastChordSlotRight = Number.NEGATIVE_INFINITY;
        for (const chord of entry.staffNumber === 1 ? measure.chordSymbols ?? [] : []) {
          const placement = chord.placement ?? "above";
          const x = eventLeft + spacingFraction(chord.position) * contentWidth;
          const frameWidth = chord.frame === undefined ? 0 : chordFrameWidth(chord.frame);
          const slotWidth = Math.max(frameWidth, chordSymbolTextWidth(chord.value));
          const desiredSlotLeft = x + Math.max(3.2, slotWidth + 0.8);
          const slotLeft = Math.max(
            x + 1.2,
            lastChordSlotRight + 0.6,
            Math.min(settings.pageWidth - settings.margin - slotWidth, desiredSlotLeft),
          );
          lastChordSlotRight = slotLeft + slotWidth;
          const frameX = slotLeft + (slotWidth - frameWidth) / 2;
          const aboveText = (measure.directions ?? []).some((direction) => direction.placement !== "below" && (direction.kind === "tempo" || direction.kind === "rehearsal" || direction.kind === "text"));
          const slotHeight = chord.frame === undefined ? 1.4 : chordFrameHeight(chord.frame) + CHORD_MARKER_ROW + CHORD_NAME_ASCENT + CHORD_NAME_DESCENT + CHORD_NAME_GAP;
          const chordY = placement === "below"
            ? staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing + 10.5 * lineSpacing
            : Math.max(settings.margin + 1, staffTop + chordRelativeY(measure, clef, entry, measureIndex));
          const y = Math.max(settings.margin + 1 + slotHeight, aboveText && placement !== "below" ? Math.min(chordY, staffTop - 10.5 * lineSpacing) : chordY);
          const nameX = chord.frame === undefined ? x : frameX + frameWidth / 2;
          const nameY = chord.frame === undefined ? y : chordSymbolNameY(y, chord.frame, placement);
          chordSymbols.push({
            sourceId: chord.id,
            value: chord.value,
            partId: entry.partId,
            staffNumber: entry.staffNumber,
            measureIndex,
            systemIndex,
            pageIndex,
            x,
            y,
            nameX,
            nameY,
            slotWidth,
            placement,
            ...(chord.frame === undefined ? {} : { frame: chord.frame, frameX }),
          });
        }
        for (const figured of entry.staffNumber === 1 ? measure.figuredBass ?? [] : []) {
          const placement = figured.placement ?? "below";
          figuredBass.push({
            sourceId: figured.id,
            value: figured.value,
            partId: entry.partId,
            staffNumber: entry.staffNumber,
            measureIndex,
            systemIndex,
            pageIndex,
            x: eventLeft + spacingFraction(figured.position) * contentWidth,
            y: placement === "above" ? Math.max(settings.margin + 1, staffTop - 10 * lineSpacing) : staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing + 12.5 * lineSpacing,
            placement,
          });
        }
        const navigationStacks = new Map<string, number>();
        for (const [navigationIndex, navigation] of (entry.staffNumber === 1 ? uniqueNavigations(measure) : []).entries()) {
          const glyphName = navigation.kind === "segno" ? "segno" : navigation.kind === "coda" ? "coda" : undefined;
          const text = navigation.kind === "da-capo" ? "D.C." : navigation.kind === "dal-segno" ? "D.S." : navigation.kind === "to-coda" ? "To Coda" : navigation.kind === "fine" ? "Fine" : undefined;
          const navigationKey = navigation.position === undefined ? "0/1" : fractionKey(navigation.position);
          const stack = navigationStacks.get(navigationKey) ?? 0;
          navigationStacks.set(navigationKey, stack + 1);
          navigations.push({
            sourceId: `navigation-${measureIndex + 1}-${navigationIndex}`,
            kind: navigation.kind,
            pageIndex,
            systemIndex,
            x: eventLeft + (navigation.position === undefined ? 0 : spacingFraction(navigation.position) * contentWidth),
            y: Math.max(settings.margin + 1, staffTop - (6.8 + stack * NAVIGATION_STACK_GAP) * lineSpacing),
            ...(glyphName === undefined ? {} : { glyphName }),
            ...(text === undefined ? {} : { text }),
          });
        }

        if (measure.multiMeasureRest === undefined && measure.voices.every((voice) => voice.events.length === 0)) {
          const emptyVoice = measure.voices[0];
          if (emptyVoice !== undefined) {
            const restId = `measure-rest-${measure.id}`;
            const restEvent = {
              kind: "rest", id: restId, position: fraction(0, 1), duration: measureLength, writtenDuration: { base: 1, dots: 0 },
            } as ScoreEvent;
            eventModels.set(restId, {
              event: restEvent, partId: entry.partId, staffId: entry.staffId, measureId: measure.id, voiceId: emptyVoice.id,
              staffNumber: entry.staffNumber, voiceNumber: emptyVoice.number, measureIndex, percussion: entry.percussion,
              ...(time === undefined ? {} : { time }),
            });
            const restLayout: EventLayout = {
              sourceId: restId, eventId: restId, kind: "rest", partId: entry.partId, staffId: entry.staffId, measureId: measure.id,
              voiceId: emptyVoice.id, staffNumber: entry.staffNumber, voiceNumber: emptyVoice.number, measureIndex, systemIndex, pageIndex,
              x: eventLeft + contentWidth / 2, y: staffTop + 2 * lineSpacing, noteheads: [], restGlyph: "restWhole",
              flags: [], dots: [], ledgerLines: [], articulations: [], dynamics: [], lyrics: [],
              ...(entry.display === "standard" ? {} : { display: entry.display }),
            };
            events.push(restLayout);
            eventLayouts.set(restId, restLayout);
          }
        }
        const eventRightExtent = (event: ScoreEvent, display: StaffDisplay | undefined): number => {
          const base = event.writtenDuration.base;
          if (event.kind === "rest") return metrics(restGlyph(base)).bBox.bBoxNE[0];
          if (display === "tab") return 1.6;
          if (display === "slash" || display === "numbered") return 1.2;
          const glyphs = event.kind === "note"
            ? [noteheadGlyphFor(base, percussionNotehead(entry.percussion, event.pitch, event.notehead, event.soundingPitch))]
            : event.tones.map((tone) => noteheadGlyphFor(base, percussionNotehead(entry.percussion, tone.pitch, tone.notehead, tone.soundingPitch)));
          if (glyphs.length === 0) return 1.2;
          let right = Math.max(...glyphs.map((glyph) => metrics(glyph).bBox.bBoxNE[0]));
          const dots = event.writtenDuration.dots ?? 0;
          if (dots > 0) {
            const headRight = Math.max(...glyphs.map((glyph) => metrics(glyph).bBox.bBoxNE[0]));
            right = Math.max(right, headRight + 0.4 + (dots - 1) * 0.5 + metrics("augmentationDot").bBox.bBoxNE[0]);
          }
          return right;
        };
        const voicePositions = new Map<string, Set<number>>();
        const voiceRanks = new Map<number, number>();
        [...measure.voices].sort((left, right) => left.number - right.number).forEach((voice, index) => voiceRanks.set(voice.number, index));
        const voiceWidths = new Map<string, Map<number, number>>();
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            const key = fractionKey(event.position);
            const voices = voicePositions.get(key) ?? new Set<number>();
            voices.add(voice.number);
            voicePositions.set(key, voices);
            const widths = voiceWidths.get(key) ?? new Map<number, number>();
            widths.set(voice.number, Math.max(widths.get(voice.number) ?? 0, eventRightExtent(event, entry.display)));
            voiceWidths.set(key, widths);
          }
        }
        const voiceOffsets = new Map<string, Map<number, number>>();
        for (const [key, widths] of voiceWidths) {
          const ordered = [...widths.entries()].sort((left, right) => left[0] - right[0]);
          const offsets = new Map<number, number>();
          let cursor = 0;
          for (const [index, [voiceNumber, width]] of ordered.entries()) {
            const offset = index === 0 ? 0 : Math.max(cursor + 0.17, index * 1.35);
            offsets.set(voiceNumber, offset);
            cursor = offset + width;
          }
          voiceOffsets.set(key, offsets);
        }
        for (const voice of measure.voices) {
          const sorted = [...voice.events].sort((left, right) => compareFractions(left.position, right.position));
          let graceOffset = 0;
          let lastGraceX: number | undefined;
          let previousLetRing = false;
          for (const event of sorted) {
            const baseX = eventLeft + spacingFraction(event.position) * contentWidth + clefShiftAt(event.position);
            if (event.grace === true) graceOffset += 1;
            else graceOffset = 0;
            const onsetKey = fractionKey(event.position);
            const voicesAtOnset = voicePositions.get(onsetKey)?.size ?? 1;
            const voiceCollision = entry.percussion !== true && voicesAtOnset > 1;
            const voiceRank = voiceRanks.get(voice.number) ?? 0;
            const computedOffset = (voiceOffsets.get(onsetKey)?.get(voice.number) ?? 0) * lineSpacing;
            const voiceOffset = voicesAtOnset <= 1
              ? 0
              : entry.percussion
                ? event.kind === "rest" ? (voiceRank === 0 ? -1.35 * lineSpacing : computedOffset) : 0
                : computedOffset;
            const display = entry.display;
            const tablature = display === "tab";
            const eventClef = clefAtPosition(measure, clef, event.position, entry.attributes[measureIndex]?.clefChanges);
            const eventAccidentalTones: { pitch: Pitch; soundingPitch: Pitch; sourceId: string; display?: AccidentalDisplay }[] = display === "slash" || display === "numbered" || eventClef?.sign === "percussion" || eventClef?.sign === "none" ? [] : event.kind === "note"
              ? [{ pitch: event.pitch, soundingPitch: event.soundingPitch, sourceId: event.id, ...(event.accidentalDisplay === undefined ? {} : { display: event.accidentalDisplay }) }]
              : event.kind === "chord"
                ? event.tones.map((tone) => ({ pitch: tone.pitch, soundingPitch: tone.soundingPitch, sourceId: tone.id, ...(tone.accidentalDisplay === undefined ? {} : { display: tone.accidentalDisplay }) }))
                : [];
            const eventAccidentalY = (tone: { readonly pitch: Pitch; readonly soundingPitch: Pitch }): number => staffY(tone.pitch, clefForPitchBasis(eventClef, tone.pitch, tone.soundingPitch), staffTop, staffHeight);
            const accidentalInk = (() => {
              const columns: number[] = [];
              let ink = 0;
              for (const tone of [...eventAccidentalTones].filter((candidate) => accidentalNeeds.get(candidate.sourceId) === true).sort((left, right) => eventAccidentalY(left) - eventAccidentalY(right))) {
                const glyphName = accidentalGlyph(tone.pitch.alter);
                if (glyphName === undefined) continue;
                const toneY = eventAccidentalY(tone);
                let column = 0;
                while (columns[column] !== undefined && Math.abs(columns[column]! - toneY) < ACCIDENTAL_COLUMN_CLEARANCE * lineSpacing) column += 1;
                columns[column] = toneY;
                const glyphMetrics = metrics(glyphName);
                const width = glyphMetrics.bBox.bBoxNE[0] - glyphMetrics.bBox.bBoxSW[0];
                const parenthesisWidth = tone.display !== undefined && tone.display !== "normal" ? 0.78 + metrics("accidentalParensRight").advanceWidth : 0;
                ink = Math.max(ink, 0.3 + width + column * 1.1 + parenthesisWidth);
              }
              return ink;
            })();
            let accidentalBoundary = headerRight;
            for (const entryChange of clefChangeEntries) {
              if (compareFractions(entryChange.change.position, event.position) > 0) break;
              if (entryChange.glyphName === undefined) continue;
              const changeX = eventLeft + spacingFraction(entryChange.change.position) * contentWidth + entryChange.offsetBefore;
              accidentalBoundary = Math.max(accidentalBoundary, changeX + metrics(entryChange.glyphName).bBox.bBoxNE[0]);
            }
            const headerGap = accidentalInk > 0 ? HEADER_ACCIDENTAL_GAP : HEADER_NOTE_GAP;
            const headerFloor = accidentalBoundary + headerGap * lineSpacing + accidentalInk * lineSpacing;
            let x = Math.max(baseX - (event.grace === true ? graceOffset * 1.1 : 0), headerFloor) + voiceOffset;
            if (event.grace === true) {
              lastGraceX = x;
            } else if (lastGraceX !== undefined) {
              x = Math.max(x, lastGraceX + 1.1);
              lastGraceX = undefined;
            }
            if (voiceRank > 0 && !(entry.percussion === true && event.kind !== "rest")) {
              let earlierRight = Number.NEGATIVE_INFINITY;
              for (const other of eventLayouts.values()) {
                if (other.measureId !== measure.id || other.voiceNumber === voice.number) continue;
                const otherPosition = eventModels.get(other.eventId)?.event.position;
                if (otherPosition === undefined || compareFractions(otherPosition, event.position) !== 0) continue;
                earlierRight = Math.max(earlierRight, other.x + 1.2, ...other.noteheads.map((head) => head.x + head.bBox.bBoxNE[0] * (head.scale ?? 1)));
                if (other.stem !== undefined) earlierRight = Math.max(earlierRight, other.stem.x + other.stem.thickness / 2);
              }
              if (Number.isFinite(earlierRight)) x = Math.max(x, earlierRight + 0.3);
            }
            if (accidentalInk > 0) x = Math.max(x, headerFloor);
            const base = event.writtenDuration.base;
            const eventId = event.id;
            eventModels.set(eventId, { event, partId: entry.partId, staffId: entry.staffId, measureId: measure.id, voiceId: voice.id, staffNumber: entry.staffNumber, voiceNumber: voice.number, measureIndex, percussion: entry.percussion, ...(time === undefined ? {} : { time }) });
            if (event.kind === "rest") {
              const glyphName = restGlyph(base);
              const staffMiddle = staffTop + Math.max(0, (entry.lines ?? 5) - 1) / 2 * lineSpacing;
              const restY = tablature
                ? staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing + 1.8 * lineSpacing
                : event.displayPitch === undefined
                  ? glyphName === "restWhole" && (entry.lines ?? 5) >= 4 ? staffTop + Math.max(0, (entry.lines ?? 5) - 4) * lineSpacing : staffMiddle
                  : staffY(event.displayPitch, eventClef, staffTop, staffHeight);
              const restMetrics = metrics(glyphName);
              if (voiceRank > 0 && entry.percussion !== true) {
                for (const other of eventLayouts.values()) {
                  if (other.measureId !== measure.id || other.voiceNumber === voice.number) continue;
                  const otherPosition = eventModels.get(other.eventId)?.event.position;
                  if (otherPosition === undefined || compareFractions(otherPosition, event.position) !== 0) continue;
                  for (const flag of other.flags ?? []) {
                    const flagBox = metrics(flag.glyphName).bBox;
                    const flagLeft = flag.x + flagBox.bBoxSW[0] * (flag.scale ?? 1);
                    const flagRight = flag.x + flagBox.bBoxNE[0] * (flag.scale ?? 1);
                    const flagTop = flag.y - flagBox.bBoxNE[1] * (flag.scale ?? 1);
                    const flagBottom = flag.y - flagBox.bBoxSW[1] * (flag.scale ?? 1);
                    const restLeft = x + restMetrics.bBox.bBoxSW[0];
                    const restRight = x + restMetrics.bBox.bBoxNE[0];
                    const restTop = restY - restMetrics.bBox.bBoxNE[1];
                    const restBottom = restY - restMetrics.bBox.bBoxSW[1];
                    if (restLeft < flagRight - 0.01 && flagLeft < restRight - 0.01 && restTop < flagBottom - 0.01 && flagTop < restBottom - 0.01) {
                      x = Math.max(x, flagRight + 0.3);
                    }
                  }
                }
              }
              const restDots: DotLayout[] = Array.from({ length: event.writtenDuration.dots ?? 0 }, (_, dot) => ({
                glyphName: "augmentationDot",
                x: x + (restMetrics.advanceWidth + 0.4 + dot * 0.5) * lineSpacing,
                y: restY,
              }));
              const eventLayout: EventLayout = {
                sourceId: event.id, eventId, kind: "rest", partId: entry.partId, staffId: entry.staffId, measureId: measure.id, voiceId: voice.id,
                staffNumber: entry.staffNumber, voiceNumber: voice.number, measureIndex, systemIndex, pageIndex, x, y: restY, noteheads: [], restGlyph: glyphName,
                flags: [], dots: restDots, ledgerLines: [], articulations: [], dynamics: [], lyrics: [],
                ...(tablature ? { tablature: true } : {}),
                ...(display === "standard" ? {} : { display }),
              };
              events.push(eventLayout);
              eventLayouts.set(event.id, eventLayout);
              continue;
            }
            const pitches = event.kind === "note" ? [event.pitch] : event.tones.map((tone) => tone.pitch);
            const headPitch = event.kind === "note" ? event.pitch : event.tones[0]?.pitch;
            const headStated = event.kind === "note" ? event.notehead : event.tones[0]?.notehead;
            const cueScale = event.noteSize ?? (event.grace === true || event.cue === true ? 0.7 : 1);
            const harmonic = (event.guitarTechniques ?? []).some((technique) => technique.kind === "harmonic");
            const deadTechnique = (event.guitarTechniques ?? []).some((technique) => technique.kind === "dead-note");
            const ghostTechnique = (event.guitarTechniques ?? []).some((technique) => technique.kind === "ghost-note");
            const noteheads: NoteheadLayout[] = pitches.map((pitchValue, index) => {
              const stringNumber = event.kind === "note" ? event.string : event.tones[index]?.string;
              const statedNotehead = event.kind === "note" ? event.notehead : event.tones[index]?.notehead;
              const toneNotehead = harmonic && (statedNotehead === undefined || statedNotehead === "normal")
                ? "harmonic"
                : deadTechnique && (statedNotehead === undefined || statedNotehead === "normal") ? "x" : statedNotehead;
              const toneParentheses = ghostTechnique || (event.kind === "note" ? event.noteheadParentheses : event.tones[index]?.noteheadParentheses);
              const laneNotehead = percussionNotehead(entry.percussion, pitchValue, toneNotehead, event.kind === "note" ? event.soundingPitch : event.tones[index]?.soundingPitch);
              const toneGlyph = display === "slash"
                ? noteheadGlyphFor(base, "slash")
                : noteheadGlyphFor(base, display === "numbered" ? undefined : laneNotehead);
              const toneClef = event.kind === "note" ? clefForPitchBasis(eventClef, event.pitch, event.soundingPitch) : clefForPitchBasis(eventClef, event.tones[index]!.pitch, event.tones[index]!.soundingPitch);
              const y = tablature && stringNumber !== undefined
                ? staffTop + Math.min(Math.max(0, stringNumber - 1), (entry.lines ?? 6) - 1) * lineSpacing
                : display === "slash" ? staffTop + 2 * lineSpacing
                  : staffY(pitchValue, toneClef, staffTop, staffHeight);
              const numbered = display === "numbered" ? numberedPitch(pitchValue, key?.fifths ?? 0) : undefined;
              return {
                sourceId: event.kind === "note" ? event.id : event.tones[index]!.id,
                pitch: `${pitchValue.step}${pitchValue.alter >= 0 ? "#".repeat(pitchValue.alter) : "b".repeat(-pitchValue.alter)}${pitchValue.octave}`,
                glyphName: toneGlyph,
                x,
                y,
                bBox: metrics(toneGlyph).bBox,
                ...(cueScale === 1 ? {} : { scale: cueScale }),
                ...(toneParentheses === true ? { parentheses: true } : {}),
                ...(numbered === undefined ? {} : { text: numbered.text, octaveDots: numbered.octaveDots }),
              };
            });
            const headsByY = [...noteheads].sort((left, right) => left.y - right.y);
            for (let index = 1; index < headsByY.length; index += 1) {
              if (Math.abs(headsByY[index]!.y - headsByY[index - 1]!.y) >= lineSpacing) continue;
              Object.assign(headsByY[index]!, { x: x + metrics(headsByY[index]!.glyphName).bBox.bBoxNE[0] * (headsByY[index]!.scale ?? 1) * lineSpacing });
            }
            const tabText = (fret: number): string => {
              const dead = (event.guitarTechniques ?? []).some((technique) => technique.kind === "dead-note");
              const ghost = (event.guitarTechniques ?? []).some((technique) => technique.kind === "ghost-note");
              const value = dead ? "x" : String(fret);
              return ghost ? `(${value})` : value;
            };
            const tabBase = Math.max(
              staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing + 1.8 * lineSpacing,
              Math.max(...noteheads.map((notehead) => notehead.y)) + 1.2 * lineSpacing,
            );
            const fretTexts: FretTextLayout[] = tablature || display === "both"
              ? event.kind === "note"
                ? event.fret === undefined ? [] : [{ text: tabText(event.fret), x, y: tablature ? noteheads[0]!.y : tabBase, ...(event.tie?.stop === true ? { tied: true } : {}) }]
                : event.tones.flatMap((tone, index) => tone.fret === undefined ? [] : [{
                  text: tabText(tone.fret), x,
                  y: tablature ? noteheads[index]!.y : tabBase + index * 1.35 * lineSpacing,
                  ...(tone.tie?.stop === true ? { tied: true } : {}),
                }])
              : [];
            if (entry.percussion) {
              const tones = event.kind === "note"
                ? [{ id: event.id, pitch: event.pitch, soundingPitch: event.soundingPitch, notehead: event.notehead }]
                : event.tones.map((tone) => ({ id: tone.id, pitch: tone.pitch, soundingPitch: tone.soundingPitch, notehead: tone.notehead }));
              for (const tone of tones) {
                if (tone.notehead !== undefined) continue;
                const resolved = percussionKeyForNote({ pitch: tone.pitch, ...(tone.soundingPitch === undefined ? {} : { soundingPitch: tone.soundingPitch }) });
                if (resolved !== undefined && drumDisplayFor(resolved.key)?.notehead !== undefined) {
                  diagnostics.push({ code: "PERC_FIELD_DERIVED", severity: "info", message: `${tone.id} notehead derived from ${resolved.source === "explicit" ? "the sounding key" : "the lane table"}` });
                } else {
                  diagnostics.push({ code: "PERC_FIELD_MISSING", severity: "warning", message: `${tone.id} has no notehead and no lane entry` });
                }
              }
              if (event.stem === undefined) {
                const first = tones[0];
                const resolved = first === undefined ? undefined : percussionKeyForNote({ pitch: first.pitch, ...(first.notehead === undefined ? {} : { notehead: first.notehead }), ...(first.soundingPitch === undefined ? {} : { soundingPitch: first.soundingPitch }) });
                if (resolved !== undefined && drumDisplayFor(resolved.key)?.stem !== undefined) {
                  diagnostics.push({ code: "PERC_FIELD_DERIVED", severity: "info", message: `${event.id} stem derived from ${resolved.source === "explicit" ? "the sounding key" : "the lane table"}` });
                } else {
                  diagnostics.push({ code: "PERC_FIELD_MISSING", severity: "warning", message: `${event.id} has no stem and no lane entry` });
                }
              }
            }
            const topY = Math.min(...noteheads.map((notehead) => notehead.y));
            const bottomY = Math.max(...noteheads.map((notehead) => notehead.y));
            const middle = staffTop + 2 * lineSpacing;
            const voiceDirection = voiceCollision ? (voiceRank % 2 === 0 ? "up" : "down") : undefined;
            const aboveDistance = middle - topY;
            const belowDistance = bottomY - middle;
            const laneStem = entry.percussion
              ? event.kind === "note"
                ? percussionStem(true, event.pitch, event.notehead, event.soundingPitch)
                : event.tones.map((tone) => percussionStem(true, tone.pitch, tone.notehead, tone.soundingPitch)).find((stem) => stem !== undefined)
              : undefined;
            const direction: "up" | "down" = tablature ? "down" : event.stem ?? laneStem ?? voiceDirection ?? (aboveDistance + 1e-9 >= belowDistance && aboveDistance >= 0 ? "down" : "up");
            const stemThickness = STEM_THICKNESS * lineSpacing * cueScale;
            const stemHead = tablature ? undefined : stemHeadFor(noteheads, direction);
            const stemAttachment = stemHead === undefined ? undefined : stemAttachmentFor(stemHead, metrics(stemHead.glyphName).anchors, direction, stemThickness, lineSpacing);
            if (stemAttachment !== undefined && !stemAttachment.anchored) {
              diagnostics.push({ code: "STEM_ANCHOR_FALLBACK", severity: "warning", message: `${stemHead?.glyphName ?? "notehead"} has no ${direction === "up" ? "stemUpSE" : "stemDownNW"} anchor; the stem uses its bounding-box edge` });
            }
            const stemLength = (tablature ? TAB_STEM_LENGTH : 3.5) * lineSpacing * cueScale;
            const tablatureBottom = staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing;
            const stem: StemLayout | undefined = base === 1 ? undefined : tablature
              ? { direction: "down", x, y1: tablatureBottom, y2: tablatureBottom + stemLength, thickness: stemThickness }
              : stemAttachment === undefined
                ? undefined
                : direction === "up"
                  ? { direction, x: stemAttachment.x, y1: stemAttachment.y - stemLength, y2: stemAttachment.y, thickness: stemThickness }
                  : { direction, x: stemAttachment.x, y1: stemAttachment.y, y2: stemAttachment.y + stemLength, thickness: stemThickness };
            const flags: FlagLayout[] = [];
            if (stem !== undefined && (event.beam === undefined || entry.percussion)) {
              const flagName = flagGlyph(base, direction);
              if (flagName !== undefined) {
                const flagScale = cueScale;
                const flagAttachment = flagAttachmentFor(metrics(flagName).anchors, direction, stem.x + stem.thickness / 2, direction === "up" ? stem.y1 : stem.y2, flagScale, lineSpacing);
                flags.push({ glyphName: flagName, x: flagAttachment.x, y: flagAttachment.y, ...(flagScale === 1 ? {} : { scale: flagScale }) });
              }
            }
            const dots: DotLayout[] = [];
            const dotKeys = new Set<string>();
            for (const notehead of noteheads) {
              const headScale = notehead.scale ?? 1;
              const headRight = notehead.x + notehead.bBox.bBoxNE[0] * headScale;
              const staffOffset = (notehead.y - staffTop) / lineSpacing;
              const dotY = tablature ? notehead.y : Math.abs(staffOffset - Math.round(staffOffset)) <= 0.01 ? notehead.y - 0.5 * lineSpacing : notehead.y;
              const dotStart = tablature ? notehead.x + 1.0 * lineSpacing : headRight + 0.4 * lineSpacing;
              for (let dot = 0; dot < (event.writtenDuration.dots ?? 0); dot += 1) {
                const key = `${dotY}:${dot}`;
                if (dotKeys.has(key)) continue;
                dotKeys.add(key);
                dots.push({ glyphName: "augmentationDot", x: dotStart + dot * 0.5 * lineSpacing, y: dotY });
              }
            }
            const accidentalTones = eventAccidentalTones;
            const accidentals: AccidentalLayout[] = [];
            const accidentalColumns: number[] = [];
            const accidentalY = (tone: { readonly pitch: Pitch; readonly soundingPitch: Pitch }): number => staffY(tone.pitch, clefForPitchBasis(eventClef, tone.pitch, tone.soundingPitch), staffTop, staffHeight);
            for (const tone of [...accidentalTones].sort((left, right) => accidentalY(left) - accidentalY(right))) {
              if (accidentalNeeds.get(tone.sourceId) !== true) continue;
              const glyphName = accidentalGlyph(tone.pitch.alter);
              if (glyphName === undefined) continue;
              const toneY = accidentalY(tone);
              let column = 0;
              while (accidentalColumns[column] !== undefined && Math.abs(accidentalColumns[column]! - toneY) < ACCIDENTAL_COLUMN_CLEARANCE * lineSpacing) column += 1;
              accidentalColumns[column] = toneY;
              const parenthesized = tone.display !== undefined && tone.display !== "normal";
              const accidentalWidth = metrics(glyphName).bBox.bBoxNE[0] - metrics(glyphName).bBox.bBoxSW[0];
              const parenthesisWidth = parenthesized ? 0.78 + metrics("accidentalParensRight").advanceWidth : 0;
              accidentals.push({ glyphName, x: x - (0.3 + accidentalWidth + column * 1.1 + parenthesisWidth) * lineSpacing, y: toneY, sourceId: tone.sourceId, ...(tone.display === undefined ? {} : { display: tone.display }) });
            }
            const ledgerExtents = new Map<number, { x1: number; x2: number }>();
            const addLedgerLine = (lineY: number, left: number, right: number): void => {
              const key = Math.round(lineY * 1e6) / 1e6;
              const previous = ledgerExtents.get(key);
              ledgerExtents.set(key, previous === undefined ? { x1: left, x2: right } : { x1: Math.min(previous.x1, left), x2: Math.max(previous.x2, right) });
            };
            const staffBottom = staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing;
            for (const notehead of noteheads) {
              const scale = notehead.scale ?? 1;
              const left = notehead.x + notehead.bBox.bBoxSW[0] * scale - LEGER_LINE_EXTENSION * lineSpacing;
              const right = notehead.x + notehead.bBox.bBoxNE[0] * scale + LEGER_LINE_EXTENSION * lineSpacing;
              if (notehead.y < staffTop - 0.01) {
                for (let lineY = staffTop - lineSpacing; lineY >= notehead.y - 0.01; lineY -= lineSpacing) addLedgerLine(lineY, left, right);
              } else if (notehead.y > staffBottom + 0.01) {
                for (let lineY = staffBottom + lineSpacing; lineY <= notehead.y + 0.01; lineY += lineSpacing) addLedgerLine(lineY, left, right);
              }
            }
            const ledgerLines: LedgerLineLayout[] = [...ledgerExtents.entries()]
              .sort((left, right) => left[0] - right[0])
              .map(([y, extent]) => ({ x1: extent.x1, x2: extent.x2, y }));
            const lyricTop = Math.min(...noteheads.map((notehead) => notehead.y));
            const lyricBottom = staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing;
            const safeTop = Math.min(topY, staffTop);
            const articulations = [...(event.articulations ?? [])];
            const hiHatTone = event.kind === "note"
              ? (() => {
                const lane = percussionNotehead(entry.percussion, event.pitch, event.notehead, event.soundingPitch);
                return lane !== undefined && HI_HAT_MARKERS[lane] !== undefined ? { notehead: lane, index: 0 } : undefined;
              })()
              : event.tones.map((tone, index) => {
                const lane = percussionNotehead(entry.percussion, tone.pitch, tone.notehead, tone.soundingPitch);
                return lane !== undefined && HI_HAT_MARKERS[lane] !== undefined ? { notehead: lane, index } : undefined;
              }).find((tone) => tone !== undefined);
            const hiHatMarker = hiHatTone === undefined ? undefined : HI_HAT_MARKERS[hiHatTone.notehead];
            if (hiHatMarker !== undefined && !articulations.includes(hiHatMarker.value)) articulations.push(hiHatMarker.value);
            const aboveArticulations = articulations.filter((articulation) => {
              const alwaysAbove = articulation === "breath-mark" || articulation === "caesura" || HI_HAT_MARKER_VALUES.has(articulation);
              return (event.articulationPlacements?.[articulation] ?? (alwaysAbove ? "above" : direction === "up" ? "below" : "above")) === "above";
            }).length;
            const aboveOrnaments = (event.ornaments ?? []).filter((ornament) => (event.ornamentPlacements?.[ornament] ?? "above") === "above").length;
            const aboveMarkTop = Math.min(
              aboveArticulations > 0 ? safeTop - 1.5 * lineSpacing : Number.POSITIVE_INFINITY,
              aboveOrnaments > 0 ? safeTop - (2 + aboveArticulations * 1.2) * lineSpacing : Number.POSITIVE_INFINITY,
            );
            const lyricAboveBase = Number.isFinite(aboveMarkTop)
              ? Math.min(lyricTop - 6.2 * lineSpacing, aboveMarkTop - 2.4 * lineSpacing)
              : lyricTop - 6.2 * lineSpacing;
            const eventLyrics: LyricLayout[] = (event.lyrics ?? []).map((lyric, verseIndex) => ({
              pageIndex, text: lyric.text, verse: lyric.verse, x,
              y: lyric.placement === "above" ? (lyricAboveBase - verseIndex * 1.6) * lineSpacing : lyricBottom + (4.2 + verseIndex * 1.6) * lineSpacing,
              ...(lyric.syllabic === undefined ? {} : { syllabic: lyric.syllabic }),
              ...(lyric.extend === undefined ? {} : { extend: lyric.extend }),
              ...(lyric.placement === undefined ? {} : { placement: lyric.placement }),
            }));
            const arpeggio = event.arpeggio;
            const tremolo = event.tremolo;
            const arpeggioLayout = arpeggio === undefined ? undefined : {
              direction: arpeggio.direction ?? "up",
              x: x - 2.6 * lineSpacing,
              y1: Math.min(...noteheads.map((head) => head.y)) - 0.8,
              y2: Math.max(...noteheads.map((head) => head.y)) + 0.8,
            };
            const nonArpeggiateLayout = event.nonArpeggiate === undefined ? undefined : {
              direction: event.nonArpeggiate.direction ?? "up",
              x: x - 2.6 * lineSpacing,
              y1: Math.min(...noteheads.map((head) => head.y)) - 0.8,
              y2: Math.max(...noteheads.map((head) => head.y)) + 0.8,
            };
            const tremoloLayout = tremolo === undefined ? undefined : {
              marks: tremolo.marks,
              type: tremolo.type,
              x: stem?.x ?? x,
              y: stem === undefined ? noteheads[0]!.y : (stem.y1 + stem.y2) / 2,
            };
            const eventLayout: EventLayout = {
              sourceId: event.id, eventId, kind: event.kind, partId: entry.partId, staffId: entry.staffId, measureId: measure.id, voiceId: voice.id,
              staffNumber: entry.staffNumber, voiceNumber: voice.number, measureIndex, systemIndex, pageIndex, x, y: noteheads[0]!.y, noteheads, ...(stem === undefined ? {} : { stem }), flags, dots,
              ...(accidentals.length === 0 ? {} : { accidental: accidentals[0]!, accidentals }), ledgerLines,
              articulations, dynamics: event.dynamics?.map((dynamic) => dynamic.value) ?? [],
              lyrics: eventLyrics,
              ...(tablature ? { tablature: true } : {}),
              ...(entry.percussion ? { percussion: true } : {}),
              ...(display === "standard" ? {} : { display }),
              ...(fretTexts.length === 0 ? {} : { fretTexts }),
              ...(event.graceSlash === true ? { graceSlash: true } : {}),
              ...(arpeggioLayout === undefined ? {} : { arpeggio: arpeggioLayout }),
              ...(nonArpeggiateLayout === undefined ? {} : { nonArpeggiate: nonArpeggiateLayout }),
              ...(tremoloLayout === undefined ? {} : { tremolo: tremoloLayout }),
            };
            events.push(eventLayout);
            eventLayouts.set(event.id, eventLayout);
            let aboveArticulationIndex = 0;
            let belowArticulationIndex = 0;
            for (const articulation of articulations) {
              const alwaysAbove = articulation === "breath-mark" || articulation === "caesura" || HI_HAT_MARKER_VALUES.has(articulation);
              const placement = event.articulationPlacements?.[articulation] ?? (alwaysAbove ? "above" : direction === "up" ? "below" : "above");
              if (HI_HAT_MARKER_VALUES.has(articulation)) continue;
              const glyphName = (placement === "below" ? ARTICULATION_GLYPHS_BELOW : ARTICULATION_GLYPHS)[articulation];
              const stackIndex = placement === "below" ? belowArticulationIndex++ : aboveArticulationIndex++;
              const stack = placement === "below"
                ? bottomY + (1.5 + stackIndex * 1.2) * lineSpacing
                : safeTop - (1.5 + stackIndex * 1.2) * lineSpacing;
              let markX = x;
              if (glyphName !== undefined && stem !== undefined) {
                const markMetrics = metrics(glyphName);
                const markLeft = markX + markMetrics.bBox.bBoxSW[0];
                const markRight = markX + markMetrics.bBox.bBoxNE[0];
                const markTop = stack - markMetrics.bBox.bBoxNE[1];
                const markBottom = stack - markMetrics.bBox.bBoxSW[1];
                const stemLeft = stem.x - stem.thickness / 2;
                const stemRight = stem.x + stem.thickness / 2;
                const stemTop = Math.min(stem.y1, stem.y2);
                const stemBottom = Math.max(stem.y1, stem.y2);
                if (markLeft < stemRight && markRight > stemLeft && markTop < stemBottom && markBottom > stemTop) {
                  markX += stem.x < (markLeft + markRight) / 2 ? stemRight + 0.2 - markLeft : stemLeft - 0.2 - markRight;
                }
              }
              marks.push({ kind: "articulation", pageIndex, value: articulation, x: markX, y: stack, placement, ...(glyphName === undefined ? {} : { glyphName }) });
            }
            if (hiHatMarker !== undefined) {
              const head = noteheads[hiHatTone?.index ?? 0] ?? noteheads[0]!;
              const markMetrics = metrics(hiHatMarker.glyphName);
              const markX = head.x + (head.bBox.bBoxNE[0] - markMetrics.bBox.bBoxNE[0] * hiHatMarker.scale) / 2 * lineSpacing;
              const aboveBeam = event.beam !== undefined || base >= 8;
              const markY = safeTop - (aboveBeam ? 4.2 : 1.5) * lineSpacing;
              marks.push({
                kind: "articulation", pageIndex, sourceId: event.id, value: hiHatMarker.value,
                x: markX, y: markY, placement: "above",
                glyphName: hiHatMarker.glyphName, glyphScale: hiHatMarker.scale,
              });
            }
            const markFrets = eventLayout.fretTexts ?? [];
            const markAnchor = eventLayout.tablature === true && markFrets.length > 0
              ? markFrets[0]!
              : eventLayout.noteheads[0] ?? markFrets[0] ?? { x: eventLayout.x, y: eventLayout.y };
            const fingerings = event.fingering ?? [];
            for (const [fingerIndex, finger] of fingerings.entries()) {
              const width = guitarTextWidth(finger);
              marks.push({
                kind: "fingering", pageIndex, value: finger, lane: fingerIndex,
                x: markAnchor.x - width / 2, y: guitarMarkLaneY(topY, fingerIndex, lineSpacing), placement: "above",
              });
            }
            const hasLetRing = (event.guitarTechniques ?? []).some((technique) => technique.kind === "let-ring");
            const markTechniques = (event.guitarTechniques ?? [])
              .filter((technique) => technique.kind !== "dead-note" && technique.kind !== "ghost-note")
              .filter((technique) => !(technique.kind === "let-ring" && previousLetRing))
              .filter((technique) => !((technique.type === "start" || technique.type === "stop") && GUITAR_TECHNIQUE_SPANS.has(technique.kind)))
              .map((technique, index) => ({ technique, index }))
              .sort((left, right) => guitarMarkLane(left.technique.kind) - guitarMarkLane(right.technique.kind) || left.index - right.index);
            for (const [markIndex, { technique }] of markTechniques.entries()) {
              const placement = technique.placement ?? "above";
              const neededLetRingLane = technique.kind === "let-ring"
                ? Math.ceil((topY - (staffTop - GUITAR_TEXT_SIZE) - GUITAR_MARK_BASE * lineSpacing) / (GUITAR_MARK_LANE_GAP * lineSpacing))
                : 0;
              const lane = Math.max(fingerings.length + markIndex, neededLetRingLane);
              if (lane >= GUITAR_MARK_MAX_LANES) {
                diagnostics.push({ code: "GUITAR_MARK_LANE_OVERFLOW", severity: "warning", message: `${technique.kind} on ${event.id} needs lane ${lane + 1}, above the ${GUITAR_MARK_MAX_LANES}-lane limit` });
              }
              const markY = placement === "below"
                ? bottomY + (2.4 + lane * 0.9) * lineSpacing
                : guitarMarkLaneY(topY, lane, lineSpacing);
              if (technique.kind === "bend" || technique.kind === "whammy-bar") {
                const height = bendHeight(technique.alter, lineSpacing);
                const down = technique.direction === "down" || (technique.alter ?? 0) < 0;
                const direction = placement === "below" ? 1 : -1;
                const targetY = markAnchor.y + direction * (down ? -height : height);
                const targetX = markAnchor.x + 1.6 * lineSpacing;
                const label = technique.kind === "bend" ? bendLabel(technique.alter) : "whammy";
                marks.push({
                  kind: "technique", pageIndex, sourceId: event.id, value: label, technique: technique.kind, shape: technique.kind === "bend" ? "bend" : "whammy",
                  x: markAnchor.x, y: markAnchor.y, x2: targetX, y2: targetY, placement, lane,
                  labelX: targetX - guitarTextWidth(label) - 0.2 * lineSpacing,
                  labelY: targetY + (placement === "below" ? 0.9 : 0.35) * lineSpacing,
                  ...(technique.kind === "bend" ? { bendType: technique.bendType ?? "bend" } : {}),
                });
                continue;
              }
              if (technique.kind === "vibrato") {
                const wide = /wide/i.test(technique.text ?? "");
                const glyphName = "guitarVibratoStroke";
                const box = metrics(glyphName).bBox;
                const scale = guitarGlyphScale(box);
                const center = ((box.bBoxNE[0] + box.bBoxSW[0]) / 2) * scale;
                marks.push({ kind: "technique", pageIndex, sourceId: event.id, value: wide ? "wide-vibrato" : "vibrato", technique: "vibrato", glyphName, glyphScale: scale, x: markAnchor.x - center, y: markY, placement, lane });
                continue;
              }
              if (technique.kind === "tap") {
                const glyphName = technique.hand === "left" ? "guitarLeftHandTapping" : "guitarRightHandTapping";
                const box = metrics(glyphName).bBox;
                const scale = guitarGlyphScale(box);
                const center = ((box.bBoxNE[0] + box.bBoxSW[0]) / 2) * scale;
                marks.push({ kind: "technique", pageIndex, sourceId: event.id, value: "tap", technique: "tap", glyphName, glyphScale: scale, x: markAnchor.x - center, y: markY, placement, lane });
                continue;
              }
              const label = guitarTechniqueText(technique);
              const width = guitarTextWidth(label);
              marks.push({
                kind: "technique", pageIndex, sourceId: event.id, value: label, technique: technique.kind, lane,
                x: markAnchor.x - width / 2, y: markY, placement,
              });
            }
            let aboveOrnamentIndex = 0;
            let belowOrnamentIndex = 0;
            for (const ornament of event.ornaments ?? []) {
              const glyphName = ORNAMENT_GLYPHS[ornament];
              const markX = ornament.startsWith("delayed-") ? x + 0.9 : x;
              const placement = event.ornamentPlacements?.[ornament] ?? "above";
              const stackIndex = placement === "below" ? belowOrnamentIndex++ : aboveOrnamentIndex++;
              const y = placement === "below"
                ? bottomY + (2 + stackIndex * 1.2) * lineSpacing
                : safeTop - (2 + aboveArticulations * 1.2 + stackIndex * 1.2) * lineSpacing;
              marks.push({ kind: "ornament", pageIndex, value: ornament, x: markX, y, ...(event.ornamentPlacements?.[ornament] === undefined ? {} : { placement }), ...(glyphName === undefined ? {} : { glyphName }) });
            }
            for (const dynamic of event.dynamics ?? []) {
              const glyphName = DYNAMIC_GLYPHS[dynamic.value];
              const placement = dynamic.placement === "above" ? "above" : "below";
              if (glyphName !== undefined) {
                pendingDynamics.push({ target: "mark", sourceId: event.id, value: dynamic.value, glyphName, x, placement, order: pendingDynamics.length });
              } else {
                const dynamicBottom = staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing;
                marks.push({ kind: "dynamic", pageIndex, value: dynamic.value, x, y: placement === "above" ? safeTop - 3 * lineSpacing : dynamicBottom + 2.2 * lineSpacing, placement });
              }
            }
            lyrics.push(...eventLyrics);
            previousLetRing = hasLetRing;
            const eventDrumLike = entry.percussion || (event.kind === "note" && event.notehead === "x");
            if (event.beam !== undefined && !eventDrumLike) {
              const [beamNumber = "1", beamState = ""] = event.beam.split(":");
              const beamVoice = event.beamVoice ?? voice.number;
              const baseKey = `${entry.partId}:${beamVoice}:${measureIndex}:${beamNumber}`;
              let group = beamGroupState.get(baseKey);
              if (beamState === "begin" || group === undefined || group.closed) {
                group = { serial: (group?.serial ?? 0) + 1, closed: false };
                beamGroupState.set(baseKey, group);
              }
              const beamKey = `${entry.partId}:${entry.staffNumber}:${beamVoice}:${measureIndex}:${beamNumber}:${group.serial}`;
              const bucket = beamBuckets.get(beamKey) ?? [];
              bucket.push(event.id);
              beamBuckets.set(beamKey, bucket);
              const crossKey = `${baseKey}:${group.serial}`;
              const crossBucket = crossBeamCandidates.get(crossKey) ?? [];
              crossBucket.push(event.id);
              crossBeamCandidates.set(crossKey, crossBucket);
              if (beamState === "end") group.closed = true;
            }
          }
        }
        if (pendingDynamics.length > 0) {
          const staffBottom = staffTop + Math.max(0, (entry.lines ?? 5) - 1) * lineSpacing;
          const occupied: InkBox[] = [];
          const addGlyph = (name: string, x: number, y: number, scale = 1): void => { occupied.push(glyphBox(name, x, y, scale)); };
          for (const symbol of symbols) {
            if (symbol.pageIndex !== pageIndex || symbol.partId !== entry.partId || symbol.staffNumber !== entry.staffNumber || symbol.measureIndex !== measureIndex || symbol.systemIndex !== systemIndex) continue;
            if (symbol.glyphName !== undefined) addGlyph(symbol.glyphName, symbol.x, symbol.y, symbol.scale ?? 1);
            if (symbol.text !== undefined) occupied.push({ x1: symbol.textX ?? symbol.x, x2: (symbol.textX ?? symbol.x) + symbol.text.length * 0.58, y1: symbol.y - 1.2, y2: symbol.y + 0.2 });
          }
          for (const mark of marks) {
            if (mark.pageIndex !== undefined && mark.pageIndex !== pageIndex) continue;
            if (mark.glyphName !== undefined) addGlyph(mark.glyphName, mark.x, mark.y, mark.glyphScale ?? 1);
            else occupied.push({ x1: mark.x, x2: mark.x + mark.value.length * 0.58, y1: mark.y - 1.2, y2: mark.y + 0.2 });
          }
          for (const lyric of lyrics) {
            if (lyric.pageIndex !== undefined && lyric.pageIndex !== pageIndex) continue;
            occupied.push({ x1: lyric.x, x2: lyric.x + lyric.text.length * 0.58, y1: lyric.y - 1.15, y2: lyric.y + 0.25 });
          }
          for (const event of events) {
            if (event.pageIndex !== pageIndex || event.partId !== entry.partId || event.staffNumber !== entry.staffNumber || event.measureIndex !== measureIndex || event.systemIndex !== systemIndex) continue;
            for (const head of event.noteheads) {
              if (head.glyphName.length > 0) addGlyph(head.glyphName, head.x, head.y, head.scale ?? 1);
            }
            for (const flag of event.flags) addGlyph(flag.glyphName, flag.x, flag.y, flag.scale ?? 1);
            for (const dot of event.dots) addGlyph(dot.glyphName, dot.x, dot.y);
            for (const accidental of event.accidentals ?? []) addGlyph(accidental.glyphName, accidental.x, accidental.y);
            for (const ledger of event.ledgerLines) occupied.push({ x1: ledger.x1, x2: ledger.x2, y1: ledger.y - 0.08, y2: ledger.y + 0.08 });
            if (event.stem !== undefined) occupied.push({ x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) });
          }
          pendingDynamics.sort((left, right) => left.x - right.x || left.order - right.order);
          for (const pending of pendingDynamics) {
            const y = placeDynamic(pending.glyphName, pending.x, pending.placement, staffTop, staffBottom, occupied, pending.sourceId);
            if (pending.target === "symbol") {
              symbols.push({ kind: "dynamic", partId: entry.partId, staffNumber: entry.staffNumber, measureIndex, systemIndex, pageIndex, x: pending.x, y, placement: pending.placement, glyphName: pending.glyphName });
            } else {
              marks.push({ kind: "dynamic", pageIndex, ...(pending.sourceId === undefined ? {} : { sourceId: pending.sourceId }), value: pending.value, x: pending.x, y, placement: pending.placement, glyphName: pending.glyphName });
            }
          }
        }
      }
      measureX += width;
    }
    const nextFirstMeasure = groups[groupIndex + 1]?.[0];
    const nextSpacing = layoutSpacingAt(score, nextFirstMeasure ?? firstMeasureIndex ?? 0);
    const systemDistance = nextSpacing?.systemDistance;
    cursorY += systemHeight + (systemDistance === undefined ? settings.systemGap : Math.max(0, systemDistance - 4));
  }

  const replaceEvent = (id: string, updated: EventLayout): void => {
    eventLayouts.set(id, updated);
    const eventIndex = events.findIndex((candidate) => candidate.eventId === id);
    if (eventIndex >= 0) events[eventIndex] = updated;
  };

  const percussionGroups = new Map<string, EventLayout[]>();
  for (const [id, layout] of eventLayouts) {
    const record = eventModels.get(id);
    if (record?.percussion !== true || layout.kind === "rest") continue;
    const key = `${record.partId}:${record.staffNumber}:${record.voiceNumber}:${record.measureIndex}:${fractionKey(record.event.position)}`;
    const group = percussionGroups.get(key) ?? [];
    group.push(layout);
    percussionGroups.set(key, group);
  }
  for (const layouts of percussionGroups.values()) {
    if (layouts.length < 2) continue;
    const heads = layouts.flatMap((layout) => layout.noteheads);
    if (heads.length < 2) continue;
    const topY = Math.min(...heads.map((head) => head.y));
    const bottomY = Math.max(...heads.map((head) => head.y));
    const first = layouts[0]!;
    const staff = staves.find((candidate) => candidate.partId === first.partId && candidate.staffNumber === first.staffNumber && candidate.systemIndex === first.systemIndex);
    const middle = staff === undefined ? (topY + bottomY) / 2 : staff.y + staff.height / 2;
    const direction = layouts.find((layout) => layout.stem !== undefined)?.stem?.direction ?? ((topY + bottomY) / 2 >= middle ? "up" : "down");
    const sharedHead = stemHeadFor(heads, direction);
    const sharedThickness = STEM_THICKNESS * lineSpacing;
    const sharedAttachment = sharedHead === undefined ? undefined : stemAttachmentFor(sharedHead, metrics(sharedHead.glyphName).anchors, direction, sharedThickness, lineSpacing);
    if (sharedAttachment !== undefined && !sharedAttachment.anchored) {
      diagnostics.push({ code: "STEM_ANCHOR_FALLBACK", severity: "warning", message: `${sharedHead?.glyphName ?? "notehead"} has no ${direction === "up" ? "stemUpSE" : "stemDownNW"} anchor; the shared percussion stem uses its bounding-box edge` });
    }
    const stemLength = 3.5 * lineSpacing;
    const stem: StemLayout = direction === "up"
      ? { direction, x: sharedAttachment?.x ?? first.x, y1: (sharedAttachment?.y ?? bottomY) - stemLength, y2: sharedAttachment?.y ?? bottomY, thickness: sharedThickness }
      : { direction, x: sharedAttachment?.x ?? first.x, y1: sharedAttachment?.y ?? topY, y2: (sharedAttachment?.y ?? topY) + stemLength, thickness: sharedThickness };
    for (const layout of layouts) replaceEvent(layout.eventId, { ...layout, stem });
  }

  const autoBeamGroups: string[][] = [];
  const byVoice = new Map<string, EventRecord[]>();
  for (const record of eventModels.values()) {
    const ownerStaff = record.event.beamStaff ?? record.staffNumber;
    const ownerVoice = record.event.beamVoice ?? record.voiceNumber;
    const key = `${record.partId}:${ownerStaff}:${ownerVoice}:${record.measureIndex}`;
    const list = byVoice.get(key) ?? [];
    list.push(record);
    byVoice.set(key, list);
  }
  const longEighthRunKeys = new Map<string, string>();
  for (const records of byVoice.values()) {
    records.sort((left, right) => compareFractions(left.event.position, right.event.position));
    let run: EventRecord[] = [];
    let runIndex = 0;
    const flushRun = (): void => {
      if (run.length >= 4 && (run[0]!.time?.beats === 4 || run[0]!.time?.beats === 2) && run[0]!.time?.beatUnit === 4) {
        for (let index = 0; index < run.length; index += 1) {
          longEighthRunKeys.set(run[index]!.event.id, `run:${runIndex}:${Math.floor(index / 4)}`);
        }
      }
      run = [];
      runIndex += 1;
    };
    for (const record of records) {
      const event = record.event;
      const beamable = event.kind !== "rest" && event.grace !== true && event.string === undefined
        && event.writtenDuration.base === 8 && !drumLike(record) && event.beam === undefined;
      if (!beamable) {
        flushRun();
        continue;
      }
      const previous = run[run.length - 1];
      if (previous !== undefined && compareFractions(addFractions(previous.event.position, writtenDurationToFraction(previous.event.writtenDuration)), event.position) !== 0) {
        flushRun();
      }
      run.push(record);
    }
    flushRun();
  }
  for (const records of byVoice.values()) {
    records.sort((left, right) => compareFractions(left.event.position, right.event.position));
    let currentKey: string | undefined;
    let current: string[] = [];
    const flush = (): void => {
      if (current.length >= 2) autoBeamGroups.push(current);
      current = [];
      currentKey = undefined;
    };
    for (const record of records) {
      const event = record.event;
      if (event.kind === "rest" || event.grace === true || event.string !== undefined) {
        flush();
        continue;
      }
      if (!drumLike(record) && event.beam !== undefined) {
        flush();
        continue;
      }
      if (event.writtenDuration.base < 8) {
        flush();
        continue;
      }
      const tuplet = event.writtenDuration.tuplet;
      const key = tuplet === undefined
        ? longEighthRunKeys.get(event.id) ?? autoBeamGroupKey(record.time, event.position)
        : `tuplet:${tuplet.actual}:${tuplet.normal}`;
      if (key !== currentKey) flush();
      currentKey = key;
      current.push(event.id);
    }
    flush();
  }
  for (const [index, ids] of autoBeamGroups.entries()) {
    beamBuckets.set(`auto:${index}`, ids);
    for (const id of ids) {
      const layout = eventLayouts.get(id);
      if (layout === undefined) continue;
      replaceEvent(id, { ...layout, flags: [] });
    }
  }

  for (const [key, start] of octaveStarts) {
    diagnostics.push({ code: "UNMATCHED_OCTAVE_SHIFT_START", severity: "warning", message: `Octave shift ${key} has no matching stop` });
    void start;
  }
  for (const [key, start] of pedalStarts) {
    diagnostics.push({ code: "UNMATCHED_PEDAL_START", severity: "warning", message: `Pedal ${key} has no matching stop` });
    void start;
  }

  for (const event of eventModels.values()) {
    const model = event.event;
    if (model.kind === "rest") continue;
    const layout = eventLayouts.get(model.id);
    if (layout === undefined) continue;
    const tieStarts = model.kind === "note"
      ? (model.tie?.start === true ? [{ id: model.id, pitch: model.pitch }] : [])
      : model.tones.filter((tone) => tone.tie?.start === true).map((tone) => ({ id: tone.id, pitch: tone.pitch }));
    for (const tie of tieStarts) {
      const tiePredicate = (candidate: ScoreEvent): boolean => {
        if (candidate.kind === "note") return candidate.tie?.stop === true && samePitch(candidate.pitch, tie.pitch);
        if (candidate.kind === "chord") return candidate.tones.some((tone) => tone.tie?.stop === true && samePitch(tone.pitch, tie.pitch));
        return false;
      };
      const next = findFollowing(eventModels, event, tiePredicate, false) ?? findFollowing(eventModels, event, tiePredicate, false, false);
      const sourceHead = layout.noteheads.find((head) => head.sourceId === tie.id) ?? layout.noteheads[0];
      if (next === undefined || sourceHead === undefined) {
        diagnostics.push({ code: "UNMATCHED_TIE_START", severity: "warning", message: `Tie starting at ${tie.id} has no matching stop` });
        continue;
      }
      const target = eventLayouts.get(next.event.id);
      const targetHead = target?.noteheads.find((head) => samePitchText(head.pitch, tie.pitch)) ?? target?.noteheads[0];
      if (target !== undefined && targetHead !== undefined) {
        const tieX1 = noteheadRightEdge(sourceHead) + 0.12;
        const tieX2 = noteheadLeftEdge(targetHead) - 0.12;
        const below = layout.stem?.direction === "up";
        spans.push({
          kind: "tie", pageIndex: layout.pageIndex, fromSourceId: tie.id, toSourceId: targetHead.sourceId,
          x1: tieX1, y1: sourceHead.y, x2: tieX2, y2: targetHead.y,
          height: spanCurveHeight(tieX1, sourceHead.y, tieX2, targetHead.y, 0.8, false),
          ...(below ? { placement: "below" as const } : {}),
          fromSystemIndex: layout.systemIndex, toSystemIndex: target.systemIndex,
        });
      }
    }
    if (model.slur?.start === true) {
      const slurPredicate = (candidate: ScoreEvent): boolean => candidate.kind !== "rest" && candidate.slur?.stop === true;
      const next = findFollowing(eventModels, event, slurPredicate, false) ?? findFollowing(eventModels, event, slurPredicate, false, false);
      if (next === undefined) diagnostics.push({ code: "UNMATCHED_SLUR_START", severity: "warning", message: `Slur starting at ${model.id} has no matching stop` });
      else {
        const target = eventLayouts.get(next.event.id);
        if (target !== undefined) {
          const below = model.slur.placement === "below";
          const inkY = (eventLayout: typeof layout): number[] => [
            ...eventLayout.noteheads.map((head) => head.y),
            ...(eventLayout.stem === undefined ? [] : [eventLayout.stem.y1, eventLayout.stem.y2]),
          ];
          const edge = below ? Math.max(...inkY(layout)) + 1.5 : Math.min(...inkY(layout)) - 1.5;
          const targetEdge = below ? Math.max(...inkY(target)) + 1.5 : Math.min(...inkY(target)) - 1.5;
          const sourceHead = layout.noteheads[0]!;
          const targetHead = target.noteheads[0]!;
          const x1 = noteheadRightEdge(sourceHead) + 0.12;
          const x2 = noteheadLeftEdge(targetHead) - 0.12;
          const height = slurHeightFor(x1, edge, x2, targetEdge, below, layout.partId, layout.staffNumber, layout.voiceNumber, layout.systemIndex, new Set([model.id, next.event.id]));
          spans.push({ kind: "slur", pageIndex: layout.pageIndex, fromSourceId: model.id, toSourceId: next.event.id, x1, y1: edge, x2, y2: targetEdge, height, fromSystemIndex: layout.systemIndex, toSystemIndex: target.systemIndex });
        }
      }
    }
    if (model.glissando?.type === "start") {
      const number = model.glissando.number ?? 1;
      const next = findFollowing(eventModels, event, (candidate) => candidate.kind !== "rest" && candidate.glissando?.type === "stop" && (candidate.glissando.number ?? 1) === number);
      if (next === undefined) diagnostics.push({ code: "UNMATCHED_GLISSANDO_START", severity: "warning", message: `Glissando starting at ${model.id} has no matching stop` });
      else {
        const target = eventLayouts.get(next.event.id);
        const targetHead = target?.noteheads[0];
        if (target !== undefined && targetHead !== undefined) {
          spans.push({
            kind: "glissando",
            lineType: model.glissando.lineType ?? "solid",
            ...(model.glissando.text === undefined ? {} : { text: model.glissando.text }),
            pageIndex: layout.pageIndex,
            fromSourceId: model.id,
            toSourceId: next.event.id,
            x1: layout.x + 0.8,
            y1: layout.noteheads[0]!.y,
            x2: targetHead.x - 0.4,
            y2: targetHead.y,
            height: 0,
            fromSystemIndex: layout.systemIndex,
            toSystemIndex: target.systemIndex,
          });
        }
      }
    }
    for (const technique of model.guitarTechniques ?? []) {
      if (technique.type !== "start" || !GUITAR_TECHNIQUE_SPANS.has(technique.kind)) continue;
      const number = technique.number ?? 1;
      const next = findFollowing(eventModels, event, (candidate) => candidate.kind !== "rest"
        && (candidate.guitarTechniques ?? []).some((control) => control.kind === technique.kind && control.type === "stop" && (control.number ?? 1) === number));
      const target = next === undefined ? undefined : eventLayouts.get(next.event.id);
      const sourceAnchor = layout.tablature === true ? layout.fretTexts?.[0] ?? layout.noteheads[0] : layout.noteheads[0] ?? layout.fretTexts?.[0];
      const targetAnchor = target?.tablature === true ? target.fretTexts?.[0] ?? target.noteheads[0] : target?.noteheads[0] ?? target?.fretTexts?.[0];
      if (next === undefined || target === undefined || targetAnchor === undefined || sourceAnchor === undefined) {
        diagnostics.push({ code: "UNMATCHED_GUITAR_TECHNIQUE_START", severity: "warning", message: `${technique.kind} starting at ${model.id} has no matching stop` });
      }
      const placement = technique.placement ?? "above";
      const x1 = sourceAnchor?.x ?? layout.x;
      const y1 = sourceAnchor?.y ?? layout.y;
      const x2 = targetAnchor?.x ?? layout.x + 2;
      const y2 = targetAnchor?.y ?? y1;
      const spanText = technique.text ?? (technique.kind === "hammer-on" ? "H" : technique.kind === "pull-off" ? "P" : technique.kind === "tap" ? "T" : technique.kind === "slide" ? "sl." : technique.kind === "palm-mute" ? "P.M." : technique.kind === "let-ring" ? "let ring" : undefined);
      if (technique.kind === "palm-mute" || technique.kind === "let-ring") {
        const lane = 2;
        const lineY = placement === "below"
          ? y1 + (2.4 + lane * 0.9) * lineSpacing
          : guitarMarkLaneY(y1, lane, lineSpacing);
        spans.push({
          kind: technique.kind,
          ...(spanText === undefined ? {} : { text: spanText }),
          pageIndex: layout.pageIndex,
          fromSourceId: model.id,
          toSourceId: next?.event.id ?? model.id,
          x1, y1: lineY, x2, y2: lineY, height: 0, placement, lane,
          labelX: x1, labelY: lineY - 0.3,
          fromSystemIndex: layout.systemIndex,
          toSystemIndex: target?.systemIndex ?? layout.systemIndex,
        });
        continue;
      }
      const height = technique.kind === "hammer-on" || technique.kind === "pull-off" || technique.kind === "tap" ? 1.2 * lineSpacing : 0;
      const vibratoOffset = technique.kind === "vibrato" && placement === "below" ? (2.4 + 2 * 0.9) * lineSpacing : 0;
      const mid = (x1 + x2) / 2;
      const edgeY = placement === "below" ? Math.max(y1, y2) + height : Math.min(y1, y2) - height;
      spans.push({
        kind: technique.kind as SpanLayout["kind"],
        ...(spanText === undefined ? {} : { text: spanText }),
        pageIndex: layout.pageIndex,
        fromSourceId: model.id,
        toSourceId: next?.event.id ?? model.id,
        x1, y1: y1 + vibratoOffset, x2, y2: y2 + vibratoOffset, height, placement,
        ...(height > 0 ? { labelX: mid, labelY: placement === "below" ? edgeY + 0.8 : edgeY - 0.55 } : { labelX: mid, labelY: Math.min(y1, y2) + vibratoOffset - 0.4 }),
        fromSystemIndex: layout.systemIndex,
        toSystemIndex: target?.systemIndex ?? layout.systemIndex,
      });
    }
    if (model.tremolo?.type === "start") {
      const next = findFollowing(eventModels, event, (candidate) => candidate.kind !== "rest" && candidate.tremolo?.type === "stop");
      if (next === undefined) diagnostics.push({ code: "UNMATCHED_TREMOLO_START", severity: "warning", message: `Tremolo starting at ${model.id} has no matching stop` });
      else {
        const target = eventLayouts.get(next.event.id);
        const targetHead = target?.noteheads[0];
        if (target !== undefined && targetHead !== undefined) {
          spans.push({
            kind: "tremolo",
            marks: model.tremolo.marks,
            pageIndex: layout.pageIndex,
            fromSourceId: model.id,
            toSourceId: next.event.id,
            x1: layout.x + 1,
            y1: layout.noteheads[0]!.y,
            x2: targetHead.x - 1,
            y2: targetHead.y,
            height: 0,
            fromSystemIndex: layout.systemIndex,
            toSystemIndex: target.systemIndex,
          });
        }
      }
    }
  }

  for (const event of eventModels.values()) {
    const model = event.event;
    if (model.kind !== "note" && model.kind !== "chord") continue;
    const layout = eventLayouts.get(model.id);
    if (layout === undefined) continue;
    for (const line of model.wavyLines ?? []) {
      if (line.type !== "start") continue;
      const number = line.number ?? 1;
      const next = findFollowing(eventModels, event, (candidate) => {
        if (candidate.kind !== "note" && candidate.kind !== "chord") return false;
        return (candidate.wavyLines ?? []).some((control) => control.type === "stop" && (control.number ?? 1) === number);
      });
      const y = Math.min(...layout.noteheads.map((head) => head.y)) - 2 * lineSpacing;
      const target = next === undefined ? undefined : eventLayouts.get(next.event.id);
      const system = systems[layout.systemIndex];
      let x2 = layout.x + 2;
      if (target !== undefined) x2 = target.x - 0.2;
      else {
        const sameMeasure = [...eventModels.values()]
          .filter((candidate) => candidate.partId === event.partId && candidate.staffNumber === event.staffNumber && candidate.voiceNumber === event.voiceNumber && candidate.measureIndex === event.measureIndex)
          .map((candidate) => eventLayouts.get(candidate.event.id))
          .filter((value): value is EventLayout => value !== undefined);
        const lastX = sameMeasure.length === 0 ? layout.x : Math.max(...sameMeasure.map((value) => value.x));
        x2 = Math.min(system === undefined ? lastX + 1 : system.x + system.width - 0.5, lastX + 1);
      }
      if (x2 > layout.x + 0.2 || (target !== undefined && target.systemIndex > layout.systemIndex)) {
        const trillInk = (model.ornaments ?? []).includes("trill") ? metrics("ornamentTrill").bBox.bBoxNE[0] : 0;
        const wavyStart = layout.x + (trillInk > 0 ? trillInk + 0.15 : 0.8);
        spans.push({ kind: "wavy", pageIndex: layout.pageIndex, fromSourceId: model.id, toSourceId: target?.sourceId ?? model.id, x1: wavyStart, y1: y, x2, y2: y, height: 0, fromSystemIndex: layout.systemIndex, toSystemIndex: target?.systemIndex ?? layout.systemIndex });
      }
    }
  }

  const crossBeamIds = new Set<string>();
  const crossBeamGroups: string[][] = [];
  for (const ids of crossBeamCandidates.values()) {
    if (ids.length < 2) continue;
    const records = ids.map((id) => eventModels.get(id)).filter((value): value is EventRecord => value !== undefined);
    if (new Set(records.map((record) => record.staffNumber)).size < 2) continue;
    const states = records.map((record) => record.event.kind === "rest" ? "" : record.event.beam?.split(":")[1] ?? "");
    if (states.filter((state) => state === "begin").length !== 1 || states.filter((state) => state === "end").length !== 1) continue;
    crossBeamGroups.push(ids);
    for (const id of ids) crossBeamIds.add(id);
  }
  const percussionBeamTops = new Map<string, number>();
  for (const [id, layout] of eventLayouts) {
    const record = eventModels.get(id);
    if (record === undefined || !drumLike(record) || layout.noteheads.length === 0) continue;
    const key = `${record.partId}:${record.staffNumber}:${layout.systemIndex}`;
    const top = Math.min(...layout.noteheads.map((head) => head.y));
    percussionBeamTops.set(key, Math.min(percussionBeamTops.get(key) ?? Infinity, top));
  }
  const splitBeamRun = (ids: readonly string[]): string[][] => {
    const runs: string[][] = [];
    let current: string[] = [];
    let previous: EventRecord | undefined;
    for (const id of ids) {
      const record = eventModels.get(id);
      if (record === undefined) continue;
      const contiguous = previous !== undefined
        && previous.partId === record.partId
        && previous.measureIndex === record.measureIndex
        && (previous.event.beamVoice ?? previous.voiceNumber) === (record.event.beamVoice ?? record.voiceNumber)
        && compareFractions(addFractions(previous.event.position, writtenDurationToFraction(previous.event.writtenDuration)), record.event.position) === 0;
      if (record.event.kind === "rest" || (previous !== undefined && !contiguous)) {
        if (current.length > 0) runs.push(current);
        current = [];
      }
      if (record.event.kind !== "rest") current.push(id);
      previous = record;
    }
    if (current.length > 0) runs.push(current);
    return runs;
  };
  const beamGroups = [...beamBuckets.values()]
    .map((ids) => ids.filter((id) => !crossBeamIds.has(id)))
    .flatMap(splitBeamRun)
    .filter((ids) => ids.length >= 2)
    .concat(crossBeamGroups.flatMap(splitBeamRun));
  for (const ids of beamGroups) {
    if (ids.length < 2) continue;
    const layouts = ids.map((id) => eventLayouts.get(id)).filter((value): value is EventLayout => value !== undefined);
    if (layouts.length < 2) continue;
    const first = layouts[0]!;
    const last = layouts[layouts.length - 1]!;
    const percussion = layouts.some((value) => {
      const record = eventModels.get(value.eventId);
      return record !== undefined && drumLike(record);
    });
    const tablature = layouts.every((value) => value.tablature === true);
    const staff = tablature
      ? staves.find((candidate) => candidate.partId === first.partId && candidate.staffNumber === first.staffNumber && candidate.systemIndex === first.systemIndex)
      : undefined;
    const staffBottom = staff === undefined ? undefined : staff.y + Math.max(0, staff.lines - 1) * staff.lineSpacing;
    const direction = tablature ? "down" : percussion ? "up" : (layouts.find((value) => value.stem !== undefined)?.stem?.direction ?? "up");
    const topY = tablature ? staffBottom ?? 0 : Math.min(...layouts.flatMap((value) => value.noteheads.map((head) => head.y)));
    const bottomY = tablature ? staffBottom ?? 0 : Math.max(...layouts.flatMap((value) => value.noteheads.map((head) => head.y)));
    const stemLength = 3.5 * lineSpacing;
    const stemCenters = new Map<string, number>();
    const stemEnds = new Map<string, number>();
    for (const layout of layouts) {
      if (tablature) {
        stemCenters.set(layout.eventId, layout.x);
        stemEnds.set(layout.eventId, staffBottom ?? layout.y);
        continue;
      }
      const head = stemHeadFor(layout.noteheads, direction);
      const attachment = head === undefined ? undefined : stemAttachmentFor(head, metrics(head.glyphName).anchors, direction, STEM_THICKNESS * lineSpacing, lineSpacing);
      stemCenters.set(layout.eventId, attachment?.x ?? layout.x);
      stemEnds.set(layout.eventId, attachment?.y ?? (direction === "up" ? Math.max(...layout.noteheads.map((value) => value.y)) : Math.min(...layout.noteheads.map((value) => value.y))));
    }
    const stemXFor = (layout: EventLayout): number => stemCenters.get(layout.eventId) ?? layout.x;
    const firstStemX = stemXFor(first);
    const lastStemX = stemXFor(last);
    const idealBeamY = (layout: EventLayout): number => {
      const top = Math.min(...layout.noteheads.map((head) => head.y));
      if (tablature) return (staffBottom ?? topY) + stemLength;
      const anchorY = stemEnds.get(layout.eventId) ?? top;
      if (direction === "up") return (percussion ? Math.min(percussionBeamTops.get(`${first.partId}:${first.staffNumber}:${first.systemIndex}`) ?? top, top) : anchorY) - stemLength;
      return anchorY + stemLength;
    };
    const firstIdeal = idealBeamY(first);
    const lastIdeal = idealBeamY(last);
    const beamDx = lastStemX - firstStemX;
    const maxSlope = 1 / 3;
    const rawSlope = tablature || Math.abs(beamDx) < 1e-9 ? 0 : (lastIdeal - firstIdeal) / beamDx;
    const slope = Math.max(-maxSlope, Math.min(maxSlope, rawSlope));
    let intercept = firstIdeal - slope * firstStemX;
    const lineAt = (x: number): number => intercept + slope * x;
    if (!tablature) {
      const clearance = direction === "up"
        ? Math.min(...layouts.map((layout) => idealBeamY(layout) - lineAt(stemXFor(layout))))
        : Math.max(...layouts.map((layout) => idealBeamY(layout) - lineAt(stemXFor(layout))));
      intercept += clearance;
    }
    const beamYAt = (x: number): number => intercept + slope * x;
    for (const layout of layouts) {
      const stemX = stemXFor(layout);
      const beamY = beamYAt(stemX);
      const head = stemHeadFor(layout.noteheads, direction);
      const attachment = head === undefined ? undefined : stemAttachmentFor(head, metrics(head.glyphName).anchors, direction, STEM_THICKNESS * lineSpacing, lineSpacing);
      replaceEvent(layout.eventId, {
        ...layout,
        stem: tablature
          ? { direction: "down", x: layout.x, y1: topY, y2: beamY, thickness: STEM_THICKNESS * lineSpacing }
          : direction === "up"
            ? { direction, x: stemX, y1: beamY, y2: attachment?.y ?? Math.max(...layout.noteheads.map((value) => value.y)), thickness: STEM_THICKNESS * lineSpacing }
            : { direction, x: stemX, y1: attachment?.y ?? Math.min(...layout.noteheads.map((value) => value.y)), y2: beamY, thickness: STEM_THICKNESS * lineSpacing },
      });
    }
    const beamLevels = layouts.map((value) => {
      const base = eventModels.get(value.eventId)?.event.writtenDuration.base ?? 8;
      return base >= 128 ? 5 : base >= 64 ? 4 : base >= 32 ? 3 : base >= 16 ? 2 : 1;
    });
    const beamCount = Math.max(1, ...beamLevels);
    const segments: BeamSegment[] = [];
    if (beamCount > 1) {
      segments.push({ level: 0, x1: firstStemX, x2: lastStemX, y1: beamYAt(firstStemX), y2: beamYAt(lastStemX) });
      const stub = 1;
      for (let level = 1; level < beamCount; level += 1) {
        let runStart = -1;
        for (let index = 0; index <= layouts.length; index += 1) {
          const inRun = index < layouts.length && beamLevels[index]! >= level + 1;
          if (inRun && runStart < 0) runStart = index;
          if (!inRun && runStart >= 0) {
            const runEnd = index - 1;
            const startX = stemXFor(layouts[runStart]!);
            const endX = stemXFor(layouts[runEnd]!);
            if (runEnd > runStart) {
              segments.push({ level, x1: startX, x2: endX, y1: beamYAt(startX), y2: beamYAt(endX) });
            } else {
              const towardRight = runStart < layouts.length - 1;
              const fromX = towardRight ? startX : startX - stub;
              const toX = towardRight ? startX + stub : startX;
              segments.push({ level, x1: fromX, x2: toX, y1: beamYAt(fromX), y2: beamYAt(toX) });
            }
            runStart = -1;
          }
        }
      }
    }
    beams.push({
      eventIds: ids, pageIndex: first.pageIndex, x1: firstStemX, y1: beamYAt(firstStemX), x2: lastStemX, y2: beamYAt(lastStemX), thickness: 0.5,
      ...(beamCount > 1 ? { beamCount } : {}),
      ...(beamCount > 1 ? { direction } : {}),
      ...(segments.length > 0 ? { segments } : {}),
    });
  }

  for (const group of score.partGroups ?? []) {
    for (const system of systems) {
      const groupStaves = staves.filter((staff) => staff.systemIndex === system.index && group.partIds.includes(staff.partId));
      if (groupStaves.length === 0) continue;
      partGroups.push({
        id: group.id,
        symbol: group.symbol ?? "bracket",
        pageIndex: system.pageIndex,
        systemIndex: system.index,
        x: Math.min(...groupStaves.map((staff) => staff.x)) - 0.8,
        top: Math.min(...groupStaves.map((staff) => staff.y)),
        bottom: Math.max(...groupStaves.map((staff) => staff.y + staff.height)),
        partIds: group.partIds,
        barline: group.barline === true,
        ...(group.name === undefined ? {} : { name: group.name }),
      });
    }
  }

  const layoutBySourceId = new Map<string, EventLayout>();
  for (const [eventId, layout] of eventLayouts) {
    layoutBySourceId.set(eventId, layout);
    for (const head of layout.noteheads) layoutBySourceId.set(head.sourceId, layout);
  }
  const layoutForSource = (sourceId: string): EventLayout | undefined => layoutBySourceId.get(sourceId);

  const splitSpans: SpanLayout[] = [];
  for (const span of spans) {
    const start = span.fromSystemIndex;
    const end = span.toSystemIndex;
    if (start === undefined || end === undefined || start === end) {
      splitSpans.push(span);
      continue;
    }
    const sourceLayout = layoutForSource(span.fromSourceId);
    const targetLayout = layoutForSource(span.toSourceId) ?? sourceLayout;
    const staffTopAt = (systemIndex: number, layout: EventLayout | undefined): number | undefined => {
      if (layout === undefined) return undefined;
      const staff = staves.find((candidate) => candidate.systemIndex === systemIndex
        && candidate.partId === layout.partId
        && candidate.staffNumber === layout.staffNumber
        && (layout.staffId === undefined || candidate.staffId === layout.staffId));
      return staff?.y;
    };
    const startStaffTop = staffTopAt(start, sourceLayout);
    const endStaffTop = staffTopAt(end, targetLayout);
    const localY1 = startStaffTop === undefined ? undefined : span.y1 - startStaffTop;
    const localY2 = endStaffTop === undefined ? undefined : span.y2 - endStaffTop;
    const startSystem = systems[start];
    const startShift = startSystem === undefined ? 0 : startSystem.y;
    for (let systemIndex = start; systemIndex <= end; systemIndex += 1) {
      const system = systems[systemIndex];
      if (system === undefined) continue;
      const first = systemIndex === start;
      const last = systemIndex === end;
      const sourceStaffTop = staffTopAt(systemIndex, sourceLayout);
      const targetStaffTop = staffTopAt(systemIndex, targetLayout);
      const y1 = first ? span.y1 : sourceStaffTop !== undefined && localY1 !== undefined ? sourceStaffTop + localY1 : span.y1 + system.y - startShift;
      const y2 = last ? span.y2 : targetStaffTop !== undefined && localY2 !== undefined ? targetStaffTop + localY2 : span.y2 + system.y - startShift;
      const x1 = first ? span.x1 : system.x;
      const x2 = last ? span.x2 : system.x + system.width;
      const height = span.kind === "slur" && sourceLayout !== undefined
        ? slurHeightFor(x1, y1, x2, y2, span.placement === "below" || span.height < 0, sourceLayout.partId, sourceLayout.staffNumber, sourceLayout.voiceNumber, systemIndex, new Set([span.fromSourceId, span.toSourceId]))
        : span.height;
      splitSpans.push({
        ...span,
        x1,
        x2,
        y1,
        y2,
        height,
        pageIndex: system.pageIndex,
        fromSystemIndex: systemIndex,
        toSystemIndex: systemIndex,
      });
    }
  }
  spans.splice(0, spans.length, ...splitSpans);

  const tupletGroups = new Map<string, EventRecord[]>();
  for (const record of eventModels.values()) {
    const key = `${record.partId}:${record.staffNumber}:${record.voiceNumber}:${record.measureIndex}`;
    const list = tupletGroups.get(key) ?? [];
    list.push(record);
    tupletGroups.set(key, list);
  }
  for (const records of tupletGroups.values()) {
    records.sort((left, right) => compareFractions(left.event.position, right.event.position));
    let run: EventRecord[] = [];
    const flush = (): void => {
      if (run.length >= 2) {
        const layouts = run.map((record) => eventLayouts.get(record.event.id)).filter((value): value is EventLayout => value !== undefined);
        const first = layouts[0];
        const last = layouts[layouts.length - 1];
        const ratio = run[0]?.event.writtenDuration.tuplet;
        if (first !== undefined && last !== undefined && ratio !== undefined) {
          const direction = layouts.find((layout) => layout.stem !== undefined)?.stem?.direction ?? "up";
          const ys = layouts.flatMap((layout) => layout.noteheads.length === 0 ? [layout.y] : layout.noteheads.map((head) => head.y));
          const runIds = new Set(run.map((record) => record.event.id));
          const runBeams = beams.filter((beam) => beam.eventIds.some((id) => runIds.has(id)));
          const beamTop = Math.min(...runBeams.map((beam) => Math.min(beam.y1, beam.y2) - beam.thickness / 2));
          const beamBottom = Math.max(...runBeams.map((beam) => Math.max(beam.y1, beam.y2) + beam.thickness / 2));
          const y = direction === "up"
            ? Math.min(Math.min(...ys) - 2.5 * lineSpacing, beamTop - 1.5 * lineSpacing)
            : Math.max(Math.max(...ys) + 2.5 * lineSpacing, beamBottom + 1.5 * lineSpacing);
          const digitNames = String(ratio.actual).split("").map((digit) => `tuplet${digit}`);
          const glyphNames = digitNames.every((name) => glyphSource(name) !== undefined) ? digitNames : undefined;
          tuplets.push({ eventIds: run.map((record) => record.event.id), pageIndex: first.pageIndex, x1: first.x, x2: last.x, y, direction, actual: ratio.actual, normal: ratio.normal, ...(ratio.bracket === false ? { bracket: false } : {}), ...(glyphNames === undefined ? {} : { glyphNames }) });
        }
      }
      run = [];
    };
    for (const record of records) {
      const ratio = record.event.writtenDuration.tuplet;
      if (ratio === undefined) { flush(); continue; }
      const previous = run[run.length - 1];
      if (previous !== undefined) {
        const previousRatio = previous.event.writtenDuration.tuplet;
        const contiguous = compareFractions(addFractions(previous.event.position, previous.event.duration), record.event.position) === 0;
        const full = run.length >= ratio.actual;
        if (full || previousRatio?.actual !== ratio.actual || previousRatio.normal !== ratio.normal || !contiguous) flush();
      }
      run.push(record);
    }
    flush();
  }

  const measureLayoutByKey = new Map<string, MeasureLayout>();
  for (const measure of measures) measureLayoutByKey.set(`${measure.partId}:${measure.staffNumber}:${measure.index}`, measure);
  const staffLayoutByKey = new Map<string, StaffLayout>();
  for (const staff of staves) staffLayoutByKey.set(`${staff.partId}:${staff.staffNumber}:${staff.systemIndex}`, staff);
  const systemByIndex = new Map(systems.map((system) => [system.index, system]));
  const hairpinX = (measure: MeasureLayout, position: Fraction): number => measure.x + 1 + fractionToNumber(position) * Math.max(1, measure.width - 2);
  const addHairpin = (partId: string, staffNumber: number, startMeasure: number, startPosition: Fraction, endMeasure: number, endPosition: Fraction, kind: "crescendo" | "diminuendo", placement: "above" | "below" | undefined, sourceId: string): void => {
    const start = measureLayoutByKey.get(`${partId}:${staffNumber}:${startMeasure}`);
    const end = measureLayoutByKey.get(`${partId}:${staffNumber}:${endMeasure}`);
    if (start === undefined || end === undefined) return;
    const startSystem = start.systemIndex;
    const endSystem = end.systemIndex;
    const startValue = startMeasure + fractionToNumber(startPosition);
    const endValue = endMeasure + fractionToNumber(endPosition);
    if (endValue <= startValue) return;
    const maxSpread = 0.55;
    for (let systemIndex = startSystem; systemIndex <= endSystem; systemIndex += 1) {
      const system = systemByIndex.get(systemIndex);
      const staff = staffLayoutByKey.get(`${partId}:${staffNumber}:${systemIndex}`);
      if (system === undefined || staff === undefined) continue;
      const firstMeasure = system.measureIndexes[0] ?? startMeasure;
      const lastMeasure = system.measureIndexes[system.measureIndexes.length - 1] ?? endMeasure;
      const segmentStart = systemIndex === startSystem ? startValue : firstMeasure;
      const segmentEnd = systemIndex === endSystem ? endValue : lastMeasure + 1;
      if (segmentEnd <= segmentStart) continue;
      const progress = (value: number): number => Math.max(0, Math.min(1, (value - startValue) / (endValue - startValue)));
      const startSpread = kind === "crescendo" ? maxSpread * progress(segmentStart) : maxSpread * (1 - progress(segmentStart));
      const endSpread = kind === "crescendo" ? maxSpread * progress(segmentEnd) : maxSpread * (1 - progress(segmentEnd));
      hairpins.push({
        sourceId, kind, pageIndex: system.pageIndex, systemIndex,
        x1: systemIndex === startSystem ? hairpinX(start, startPosition) : system.x + 1,
        x2: systemIndex === endSystem ? hairpinX(end, endPosition) : system.x + system.width - 1,
        y: placement === "above" ? staff.y - 0.8 * staff.lineSpacing : staff.y + staff.height + 0.8 * staff.lineSpacing,
        startSpread, endSpread,
      });
    }
  };
  for (const entry of staffEntries) {
    if (entry.staffNumber !== 1) continue;
    let active: { measure: number; position: Fraction; kind: "crescendo" | "diminuendo"; placement: "above" | "below" | undefined; sourceId: string } | undefined;
    for (const [index, measure] of entry.measures.entries()) {
      const directions = [...(measure.directions ?? [])].filter((direction) => direction.kind === "hairpin").sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
      for (const direction of directions) {
        if (direction.value === "stop") {
          if (active !== undefined) {
            addHairpin(entry.partId, entry.staffNumber, active.measure, active.position, index, direction.position, active.kind, active.placement, active.sourceId);
            active = undefined;
          }
        } else if (direction.value === "crescendo" || direction.value === "diminuendo") {
          if (active !== undefined) addHairpin(entry.partId, entry.staffNumber, active.measure, active.position, index, direction.position, active.kind, active.placement, active.sourceId);
          active = { measure: index, position: direction.position, kind: direction.value, placement: direction.placement, sourceId: direction.id };
        }
      }
    }
    if (active !== undefined && entry.measures.length > 0) {
      addHairpin(entry.partId, entry.staffNumber, active.measure, active.position, entry.measures.length - 1, fraction(1, 1), active.kind, active.placement, active.sourceId);
    }
  }

  for (const entry of staffEntries) {
    if (entry.staffNumber !== 1) continue;
    for (const span of endingSpans(entry.measures)) {
      const start = measureLayoutByKey.get(`${entry.partId}:${entry.staffNumber}:${span.start}`);
      const end = measureLayoutByKey.get(`${entry.partId}:${entry.staffNumber}:${span.end}`);
      if (start === undefined || end === undefined) continue;
      for (let systemIndex = start.systemIndex; systemIndex <= end.systemIndex; systemIndex += 1) {
        const system = systemByIndex.get(systemIndex);
        const staff = staffLayoutByKey.get(`${entry.partId}:${entry.staffNumber}:${systemIndex}`);
        if (system === undefined || staff === undefined) continue;
        endings.push({
          number: span.numbers.join(","),
          pageIndex: system.pageIndex,
          systemIndex,
          x1: systemIndex === start.systemIndex ? start.x : system.x + 1,
          x2: systemIndex === end.systemIndex ? end.x + end.width : system.x + system.width - 1,
          y: Math.max(settings.margin + 1, staff.y - 2.8 * staff.lineSpacing),
          hookStart: systemIndex === start.systemIndex,
          hookEnd: systemIndex === end.systemIndex,
        });
      }
    }
  }
  const pageBottoms = new Map<number, number>();
  const growPage = (pageIndex: number | undefined, bottom: number): void => {
    if (pageIndex === undefined) return;
    pageBottoms.set(pageIndex, Math.max(pageBottoms.get(pageIndex) ?? 0, bottom));
  };
  for (const event of events) {
    growPage(event.pageIndex, event.y + 2);
    for (const notehead of event.noteheads) growPage(event.pageIndex, notehead.y + 1.5);
    if (event.stem !== undefined) growPage(event.pageIndex, Math.max(event.stem.y1, event.stem.y2));
    for (const flag of event.flags) growPage(event.pageIndex, flag.y + 2);
    for (const dot of event.dots) growPage(event.pageIndex, dot.y + 1);
    for (const ledger of event.ledgerLines) growPage(event.pageIndex, ledger.y);
    for (const lyric of event.lyrics) growPage(event.pageIndex, lyric.y + 1.5);
  }
  for (const mark of marks) growPage(mark.pageIndex, mark.y + 1.5);
  for (const symbol of symbols) growPage(symbol.pageIndex, symbol.y + 1.5);
  for (const lyric of lyrics) growPage(lyric.pageIndex, lyric.y + 1.5);
  for (const span of spans) growPage(span.pageIndex, Math.max(span.y1, span.y2, span.y1 + span.height, span.y2 + span.height));
  for (const hairpin of hairpins) growPage(hairpin.pageIndex, hairpin.y + Math.max(hairpin.startSpread, hairpin.endSpread) + 0.5);
  for (const tuplet of tuplets) growPage(tuplet.pageIndex, tuplet.y + 1.5);
  for (const page of pages) {
    const bottom = pageBottoms.get(page.index);
    if (bottom !== undefined && bottom + settings.margin > page.height) {
      pages[page.index] = { ...page, height: bottom + settings.margin };
    }
  }

  if (pages.length > 1) {
    for (const page of pages) {
      symbols.push({ kind: "pageNumber", partId: "", staffNumber: 0, measureIndex: 0, systemIndex: 0, pageIndex: page.index, x: page.width / 2, y: page.height - 1.2, text: String(page.index + 1) });
    }
  }
  separateGuitarMarkText(marks, lineSpacing, settings.pageWidth - settings.margin);
  const keptLetRingMarks = marks.filter((mark, index) => mark.value !== "let ring" || !marks.slice(0, index).some((other) => other.value === "let ring" && other.pageIndex === mark.pageIndex && mark.x < other.x + guitarTextWidth(other.value) + 0.3));
  marks.splice(0, marks.length, ...keptLetRingMarks);
  alignChordGrids(chordSymbols);
  for (const chord of chordSymbols) {
    if (chord.frame === undefined || chord.frameX === undefined) continue;
    const top = chordFrameTop(chord.y, chord.frame, chord.placement);
    for (const note of chord.frame.notes) {
      if (note.fret !== null) continue;
      symbols.push({
        kind: "chordMarker",
        partId: chord.partId,
        staffNumber: chord.staffNumber,
        measureIndex: chord.measureIndex,
        systemIndex: chord.systemIndex,
        pageIndex: chord.pageIndex,
        sourceId: chord.sourceId,
        x: chord.frameX + (note.string - 1) * CHORD_FRAME_SPACING,
        y: top - 0.15,
        text: "x",
        chordMarker: "muted",
        ...(chord.placement === undefined ? {} : { placement: chord.placement }),
      });
    }
  }
  const firstSystemByStaff = new Map<string, number>();
  for (const staff of staves) {
    const key = `${staff.partId}:${staff.staffNumber}`;
    firstSystemByStaff.set(key, Math.min(firstSystemByStaff.get(key) ?? staff.systemIndex, staff.systemIndex));
  }
  const ledgerStats = new Map<string, { total: number; excessive: number; staffNumber: number; partId: string }>();
  for (const event of events) {
    const key = `${event.partId}:${event.staffNumber}`;
    if (firstSystemByStaff.get(key) !== event.systemIndex) continue;
    const stats = ledgerStats.get(key) ?? { total: 0, excessive: 0, staffNumber: event.staffNumber, partId: event.partId };
    stats.total += 1;
    if (event.ledgerLines.length > 2) stats.excessive += 1;
    ledgerStats.set(key, stats);
  }
  for (const [key, stats] of ledgerStats) {
    if (stats.total === 0 || stats.excessive / stats.total <= 0.5) continue;
    diagnostics.push({
      code: "EXCESSIVE_LEDGER_LINES",
      severity: "warning",
      message: `${stats.excessive} of ${stats.total} events on ${key} need more than 2 ledger lines in the first system; check the initial clef`,
    });
  }
  const percussionStemGroups = new Map<string, EventLayout[]>();
  for (const event of events) {
    const record = eventModels.get(event.eventId);
    if (event.percussion !== true || event.stem === undefined || record === undefined) continue;
    const key = `${event.partId}:${event.staffNumber}:${event.measureIndex}:${fractionKey(record.event.position)}`;
    const group = percussionStemGroups.get(key) ?? [];
    group.push(event);
    percussionStemGroups.set(key, group);
  }
  for (const group of percussionStemGroups.values()) {
    if (group.length < 2) continue;
    const current = new Map(group.map((event) => [event.eventId, event]));
    const ordered = [...current.values()].sort((left, right) => left.voiceNumber - right.voiceNumber);
    for (let left = 0; left < ordered.length; left += 1) {
      for (let right = left + 1; right < ordered.length; right += 1) {
        const first = current.get(ordered[left]!.eventId)!;
        const second = current.get(ordered[right]!.eventId)!;
        if (first.voiceNumber === second.voiceNumber || first.stem === undefined || second.stem === undefined) continue;
        const overlap = Math.min(first.stem.y1, first.stem.y2) < Math.max(second.stem.y1, second.stem.y2)
          && Math.min(second.stem.y1, second.stem.y2) < Math.max(first.stem.y1, first.stem.y2);
        if (!overlap || Math.abs(first.stem.x - second.stem.x) >= 0.5) continue;
        const record = eventModels.get(second.eventId);
        if (record === undefined || record.event.kind === "rest" || record.event.beam !== undefined || second.noteheads.length === 0) continue;
        const edge = second.stem.direction === "up"
          ? Math.min(...second.noteheads.map((head) => head.x + head.bBox.bBoxSW[0] * (head.scale ?? 1) * lineSpacing))
          : Math.max(...second.noteheads.map((head) => head.x + head.bBox.bBoxNE[0] * (head.scale ?? 1) * lineSpacing));
        if (Math.abs(edge - second.stem.x) < 0.05) continue;
        const dx = edge - second.stem.x;
        const updated: EventLayout = { ...second, stem: { ...second.stem, x: edge }, flags: second.flags.map((flag) => ({ ...flag, x: flag.x + dx })) };
        current.set(updated.eventId, updated);
        const index = events.findIndex((event) => event.eventId === updated.eventId);
        if (index >= 0) events[index] = updated;
        eventLayouts.set(updated.eventId, updated);
      }
    }
  }
  return { version: "0.1.0", pages, systems, staves, measures, events, symbols, chordSymbols, figuredBass, hairpins, endings, navigations, beams, spans, tuplets, partGroups, marks, lyrics, diagnostics };
}

function samePitch(left: { step: string; alter: number; octave: number }, right: { step: string; alter: number; octave: number }): boolean {
  return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
}

function samePitchText(left: string, right: { step: string; alter: number; octave: number }): boolean {
  const alter = right.alter >= 0 ? "#".repeat(right.alter) : "b".repeat(-right.alter);
  return left === `${right.step}${alter}${right.octave}`;
}

function findFollowing(
  entries: Map<string, EventRecord>,
  start: EventRecord,
  predicate: (event: ScoreEvent) => boolean,
  sameVoice = true,
  sameStaff = true,
): EventRecord | undefined {
  const ordered = [...entries.values()]
    .filter((entry) => entry.partId === start.partId && (!sameStaff || entry.staffNumber === start.staffNumber) && (!sameVoice || entry.voiceNumber === start.voiceNumber))
    .sort((left, right) => left.measureIndex - right.measureIndex || compareFractions(left.event.position, right.event.position));
  const index = ordered.findIndex((entry) => entry.event.id === start.event.id);
  for (let cursor = index + 1; cursor < ordered.length; cursor += 1) {
    const candidate = ordered[cursor]!;
    if (predicate(candidate.event)) return candidate;
  }
  return undefined;
}
