import type { Clef, Meter, Pitch, TimingPosition, WrittenDuration } from "../music/primitives.js";
import type { ChordEvent, GraceNote, NoteEvent, RestEvent, UnpitchedEvent } from "../document/model.js";
import type { PercussionInstrumentMapping } from "../music/percussion.js";
import { SMUFL_ENGRAVING_DEFAULTS, noteheadGlyphName, smuflAnchor, smuflGlyphMetrics } from "../glyphs/smufl.js";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface GeometryBase {
  readonly sourceId: string;
  readonly bounds: Rect;
}

export interface StaffGeometry extends GeometryBase {
  readonly kind: "staff";
  readonly lineY: readonly number[];
  readonly top: number;
  readonly bottom: number;
}

export interface NoteheadGeometry extends GeometryBase {
  readonly kind: "notehead";
  readonly eventId: string;
  readonly pitchIndex: number;
  readonly pitch: Pitch;
  readonly center: Point;
  readonly staffPosition: number;
  readonly filled: boolean;
  readonly unpitched?: boolean;
  readonly instrumentId?: string;
  readonly noteheadShape?: "normal" | "x" | "diamond" | "triangle" | "square";
  readonly stemDirection?: "up" | "down";
  readonly grace?: boolean;
  readonly graceSlash?: boolean;
  readonly whole: boolean;
  readonly staffSpace: number;
}

export interface StemGeometry extends GeometryBase {
  readonly kind: "stem";
  readonly eventId: string;
  readonly pitchIndex: number;
  readonly direction: "up" | "down";
  readonly start: Point;
  readonly end: Point;
}

export interface RestGeometry extends GeometryBase {
  readonly kind: "rest";
  readonly eventId: string;
  readonly center: Point;
  readonly duration: WrittenDuration;
}

export interface AccidentalGeometry extends GeometryBase {
  readonly kind: "accidental";
  readonly eventId: string;
  readonly pitchIndex: number;
  readonly alter: number;
  readonly center: Point;
}

export interface EventAnchor {
  readonly eventId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly staffPosition: number;
}

export interface GeometryMeasureContext {
  readonly originX: number;
  readonly originY: number;
  readonly width: number;
  readonly staffSpace: number;
  readonly clef: Clef;
  readonly meter: Meter;
  readonly percussionInstruments?: ReadonlyMap<string, PercussionInstrumentMapping>;
}

// Derived from the pinned Bravura metadata rather than engine-owned numbers: the
// black notehead's own bounds and the engravingDefaults stem thickness.
export const NOTEHEAD_WIDTH = smuflGlyphMetrics("noteheadBlack").width;
export const NOTEHEAD_HEIGHT = smuflGlyphMetrics("noteheadBlack").height;
export const STEM_WIDTH = SMUFL_ENGRAVING_DEFAULTS.stemThickness;
export const STAFF_LINE_COUNT = 5;

const STEP_INDEX: Readonly<Record<Pitch["step"], number>> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

export function staffLineY(originY: number, line: number, staffSpace: number): number {
  return originY + (STAFF_LINE_COUNT - line) * staffSpace;
}

export function staffPositionForPitch(pitch: Pitch, clef: Clef): number {
  const clefLine = clef.line ?? (clef.sign === "F" ? 4 : clef.sign === "C" ? 3 : 2);
  const clefStep = clef.sign === "F" ? 3 : clef.sign === "C" ? 0 : 4;
  // The F clef's reference pitch is F3; G and C clefs use G4 and C4.
  const clefOctave = clef.sign === "F" ? 3 : 4;
  const pitchIndex = pitch.octave * 7 + STEP_INDEX[pitch.step];
  const clefIndex = clefOctave * 7 + clefStep;
  return (pitchIndex - clefIndex) + (clefLine - 1) * 2;
}

export function pitchY(pitch: Pitch, clef: Clef, originY: number, staffSpace: number): number {
  // `originY` is the top staff line. Staff positions count diatonic steps
  // upward from the bottom line, so position 8 is the top line.
  return originY + (8 - staffPositionForPitch(pitch, clef)) * (staffSpace / 2);
}

export function eventX(onset: number | undefined, _duration: WrittenDuration, context: GeometryMeasureContext, onsetPosition?: TimingPosition): number {
  const position = onsetPosition === undefined ? (onset ?? 0) : onsetPosition.numerator / onsetPosition.denominator;
  const meter = context.meter ?? { beats: 4, beatUnit: 4 };
  const measureWholeNotes = meter.beats / meter.beatUnit;
  const normalized = Math.max(0, Math.min(1, position / measureWholeNotes));
  const minimum = context.originX + context.staffSpace * 2;
  const maximum = context.originX + context.width - context.staffSpace * 2;
  return minimum + normalized * (maximum - minimum);
}

export function staffGeometry(context: GeometryMeasureContext, sourceId: string): StaffGeometry {
  const lineY = Array.from({ length: STAFF_LINE_COUNT }, (_, index) => staffLineY(context.originY, index + 1, context.staffSpace));
  const top = Math.min(...lineY);
  const bottom = Math.max(...lineY);
  return {
    kind: "staff",
    sourceId,
    lineY,
    top,
    bottom,
    bounds: { x: context.originX, y: top, width: context.width, height: bottom - top },
  };
}

export function notehead(event: NoteEvent | ChordEvent, pitch: Pitch, pitchIndex: number, context: GeometryMeasureContext): NoteheadGeometry {
  const x = eventX(event.onset, event.duration, context, event.onsetPosition);
  const y = pitchY(pitch, context.clef, context.originY, context.staffSpace);
  const position = staffPositionForPitch(pitch, context.clef);
  const width = NOTEHEAD_WIDTH * context.staffSpace;
  const height = NOTEHEAD_HEIGHT * context.staffSpace;
  return {
    kind: "notehead",
    sourceId: event.id,
    eventId: event.id,
    pitchIndex,
    pitch,
    center: { x, y },
    staffPosition: position,
    filled: event.duration.numerator / event.duration.denominator < 1 / 2,
    whole: event.duration.numerator / event.duration.denominator >= 1,
    staffSpace: context.staffSpace,
    bounds: { x: x - width / 2, y: y - height / 2, width, height },
  };
}

export function graceNotehead(
  event: NoteEvent | ChordEvent,
  grace: GraceNote,
  index: number,
  count: number,
  context: GeometryMeasureContext,
  horizontalShift = 0,
): NoteheadGeometry {
  const x = eventX(event.onset, event.duration, context, event.onsetPosition) - (count - index) * context.staffSpace * 0.8 - horizontalShift;
  const y = pitchY(grace.pitch, context.clef, context.originY, context.staffSpace);
  const position = staffPositionForPitch(grace.pitch, context.clef);
  const width = NOTEHEAD_WIDTH * context.staffSpace * 0.62;
  const height = NOTEHEAD_HEIGHT * context.staffSpace * 0.62;
  return {
    kind: "notehead",
    sourceId: `${event.id}-grace-${index + 1}`,
    eventId: event.id,
    pitchIndex: -(index + 1),
    pitch: grace.pitch,
    center: { x, y },
    staffPosition: position,
    filled: true,
    grace: true,
    graceSlash: grace.slash === true,
    whole: false,
    staffSpace: context.staffSpace,
    bounds: { x: x - width / 2, y: y - height / 2, width, height },
  };
}

export function unpitchedNotehead(event: UnpitchedEvent, context: GeometryMeasureContext): NoteheadGeometry {
  const pitch: Pitch = { step: event.displayStep, alter: 0, octave: event.displayOctave };
  const x = eventX(event.onset, event.duration, context, event.onsetPosition);
  const mapping = event.instrumentId === undefined ? undefined : context.percussionInstruments?.get(event.instrumentId);
  const position = mapping?.staffPosition ?? staffPositionForPitch(pitch, context.clef);
  const y = context.originY + (8 - position) * (context.staffSpace / 2);
  const width = NOTEHEAD_WIDTH * context.staffSpace;
  const height = NOTEHEAD_HEIGHT * context.staffSpace;
  return {
    kind: "notehead",
    sourceId: event.id,
    eventId: event.id,
    pitchIndex: 0,
    pitch,
    center: { x, y },
    staffPosition: position,
    filled: event.duration.numerator / event.duration.denominator < 1 / 2,
    whole: event.duration.numerator / event.duration.denominator >= 1,
    staffSpace: context.staffSpace,
    unpitched: true,
    ...(event.instrumentId === undefined ? {} : { instrumentId: event.instrumentId }),
    ...(mapping === undefined ? {} : { noteheadShape: mapping.notehead, stemDirection: mapping.stemDirection }),
    bounds: { x: x - width / 2, y: y - height / 2, width, height },
  };
}

export function stemForNotehead(head: NoteheadGeometry, direction: "up" | "down", staffSpace: number): StemGeometry {
  const glyph = noteheadGlyphName(head.noteheadShape ?? "normal", true, false);
  const anchor = smuflAnchor(glyph, direction === "up" ? "stemUpSE" : "stemDownNW");
  // Grace noteheads draw smaller than a normal notehead; the anchor scales with it.
  const scale = NOTEHEAD_WIDTH > 0 ? head.bounds.width / (NOTEHEAD_WIDTH * staffSpace) : 1;
  const x = anchor === undefined
    ? (direction === "up" ? head.bounds.x + head.bounds.width - STEM_WIDTH : head.bounds.x)
    : head.center.x - head.bounds.width / 2 + anchor[0] * scale * staffSpace;
  const startY = anchor === undefined
    ? (direction === "up" ? head.bounds.y : head.bounds.y + head.bounds.height)
    : head.center.y - anchor[1] * scale * staffSpace;
  const endY = direction === "up" ? startY - staffSpace * 3.5 : startY + staffSpace * 3.5;
  const minY = Math.min(startY, endY);
  return {
    kind: "stem",
    sourceId: head.sourceId,
    eventId: head.eventId,
    pitchIndex: head.pitchIndex,
    direction,
    start: { x, y: startY },
    end: { x, y: endY },
    bounds: { x, y: minY, width: STEM_WIDTH * staffSpace, height: Math.abs(endY - startY) },
  };
}

export function restGeometry(event: RestEvent, context: GeometryMeasureContext): RestGeometry {
  const x = eventX(event.onset, event.duration, context, event.onsetPosition);
  const value = event.duration.numerator / event.duration.denominator;
  const y = value >= 1 ? context.originY + context.staffSpace * 2 : value >= 0.5 ? context.originY + context.staffSpace * 1.5 : context.originY + context.staffSpace * 2;
  const width = context.staffSpace * (value >= 1 ? 1.2 : 0.9);
  const height = context.staffSpace * (value >= 1 ? 0.55 : 0.75);
  return {
    kind: "rest",
    sourceId: event.id,
    eventId: event.id,
    center: { x, y },
    duration: event.duration,
    bounds: { x: x - width / 2, y: y - height / 2, width, height },
  };
}

export function accidentalGeometry(head: NoteheadGeometry, context: GeometryMeasureContext): AccidentalGeometry | undefined {
  if (head.pitch.alter === 0) return undefined;
  const width = context.staffSpace * 0.65;
  return {
    kind: "accidental",
    sourceId: head.sourceId,
    eventId: head.eventId,
    pitchIndex: head.pitchIndex,
    alter: head.pitch.alter,
    center: { x: head.bounds.x - width * 0.65, y: head.center.y },
    bounds: { x: head.bounds.x - width * 1.3, y: head.center.y - context.staffSpace * 0.55, width, height: context.staffSpace * 1.1 },
  };
}

export function eventAnchor(head: NoteheadGeometry | RestGeometry): EventAnchor {
  return {
    eventId: head.eventId,
    x: head.center.x,
    y: head.center.y,
    width: head.bounds.width,
    staffPosition: "staffPosition" in head ? head.staffPosition : 0,
  };
}

export function timingValue(position: TimingPosition | undefined, fallback: number): number {
  return position === undefined ? fallback : position.numerator / position.denominator;
}
