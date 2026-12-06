import type { Clef, Meter, Pitch, TimingPosition, WrittenDuration } from "../music/primitives.js";
import type { ChordEvent, GraceNote, NoteEvent, RestEvent, UnpitchedEvent } from "../document/model.js";
import type { PercussionInstrumentMapping } from "../music/percussion.js";
import { SMUFL_ENGRAVING_DEFAULTS, accidentalGlyphName, noteheadGlyphName, restGlyphName, smuflAnchor, smuflGlyphMetrics, type NoteheadShapeName } from "../glyphs/smufl.js";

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
  readonly noteheadShape?: NoteheadShapeName;
  readonly stemDirection?: "up" | "down";
  readonly grace?: boolean;
  readonly graceSlash?: boolean;
  readonly graceSlashGlyph?: string;
  readonly graceSlashBounds?: Rect;
  readonly whole: boolean;
  readonly doubleWhole?: boolean;
  readonly longa?: boolean;
  readonly maxima?: boolean;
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
  readonly spacing?: (onset: number) => number;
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
  if (context.spacing !== undefined) return context.spacing(position);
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

function noteheadMetrics(shape: NoteheadShapeName, filled: boolean, whole: boolean, doubleWhole = false, longa = false, maxima = false): { readonly width: number; readonly height: number } {
  const glyph = noteheadGlyphName(shape, filled, whole, doubleWhole, longa, maxima);
  // SMuFL's noteheadNull has no ink and no bbox; it is metrically a black head.
  const metrics = smuflGlyphMetrics(glyph === "noteheadNull" ? "noteheadBlack" : glyph);
  return { width: metrics.width, height: metrics.height };
}

export function notehead(event: NoteEvent | ChordEvent, pitch: Pitch, pitchIndex: number, context: GeometryMeasureContext): NoteheadGeometry {
  const x = eventX(event.onset, event.duration, context, event.onsetPosition);
  const y = pitchY(pitch, context.clef, context.originY, context.staffSpace);
  const position = staffPositionForPitch(pitch, context.clef);
  const value = event.duration.numerator / event.duration.denominator;
  const maxima = value >= 8;
  const longa = value >= 4 && !maxima;
  const doubleWhole = value >= 2 && !longa && !maxima;
  const whole = value >= 1 && !doubleWhole && !longa && !maxima;
  const fill = event.noteheadFill;
  const filled = fill === "void" ? false : fill === "solid" ? true : !whole && value < 1 / 2;
  const shape = event.notehead ?? "normal";
  const metrics = noteheadMetrics(shape, filled, whole, doubleWhole, longa, maxima);
  const width = metrics.width * context.staffSpace;
  const height = metrics.height * context.staffSpace;
  return {
    kind: "notehead",
    sourceId: event.id,
    eventId: event.id,
    pitchIndex,
    pitch,
    center: { x, y },
    staffPosition: position,
    filled,
    whole,
    ...(doubleWhole ? { doubleWhole: true } : {}),
    ...(longa ? { longa: true } : {}),
    ...(maxima ? { maxima: true } : {}),
    noteheadShape: shape,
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
  const metrics = noteheadMetrics("normal", true, false);
  const width = metrics.width * context.staffSpace * 0.62;
  const height = metrics.height * context.staffSpace * 0.62;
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
    noteheadShape: "normal",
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
  const value = event.duration.numerator / event.duration.denominator;
  const maxima = value >= 8;
  const longa = value >= 4 && !maxima;
  const doubleWhole = value >= 2 && !longa && !maxima;
  const whole = value >= 1 && !doubleWhole && !longa && !maxima;
  const filled = value < 1 / 2;
  const shape = mapping?.notehead ?? "normal";
  const metrics = noteheadMetrics(shape, filled, whole, doubleWhole, longa, maxima);
  const width = metrics.width * context.staffSpace;
  const height = metrics.height * context.staffSpace;
  return {
    kind: "notehead",
    sourceId: event.id,
    eventId: event.id,
    pitchIndex: 0,
    pitch,
    center: { x, y },
    staffPosition: position,
    filled,
    whole,
    ...(doubleWhole ? { doubleWhole: true } : {}),
    ...(longa ? { longa: true } : {}),
    ...(maxima ? { maxima: true } : {}),
    staffSpace: context.staffSpace,
    unpitched: true,
    ...(event.instrumentId === undefined ? {} : { instrumentId: event.instrumentId }),
    ...(mapping === undefined ? {} : { noteheadShape: mapping.notehead, stemDirection: mapping.stemDirection }),
    bounds: { x: x - width / 2, y: y - height / 2, width, height },
  };
}

export function stemForNotehead(head: NoteheadGeometry, direction: "up" | "down", staffSpace: number): StemGeometry {
  const glyph = noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole, head.doubleWhole === true, head.longa === true, head.maxima === true);
  const anchorGlyph = glyph === "noteheadNull" ? "noteheadBlack" : glyph;
  const anchor = smuflAnchor(anchorGlyph, direction === "up" ? "stemUpSE" : "stemDownNW");
  // Grace noteheads draw smaller than a normal notehead; the anchor scales with it.
  const glyphWidth = smuflGlyphMetrics(anchorGlyph).width;
  const scale = glyphWidth > 0 ? head.bounds.width / (glyphWidth * staffSpace) : 1;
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
  const metrics = smuflGlyphMetrics(restGlyphName(value));
  const width = metrics.width * context.staffSpace;
  const height = metrics.height * context.staffSpace;
  const middleLine = context.originY + context.staffSpace * 2;
  const fourthLine = context.originY + context.staffSpace;
  const top = value >= 1 ? fourthLine : value >= 0.5 ? middleLine - height : middleLine - height / 2;
  const bounds = { x: x - width / 2, y: top, width, height };
  return {
    kind: "rest",
    sourceId: event.id,
    eventId: event.id,
    center: { x, y: top + height / 2 },
    duration: event.duration,
    bounds,
  };
}

export function accidentalGeometry(head: NoteheadGeometry, context: GeometryMeasureContext): AccidentalGeometry | undefined {
  if (head.pitch.alter === 0) return undefined;
  const glyph = accidentalGlyphName(head.pitch.alter) ?? "accidentalSharp";
  const metrics = smuflGlyphMetrics(glyph);
  const width = metrics.width * context.staffSpace;
  const height = metrics.height * context.staffSpace;
  const x = head.bounds.x - context.staffSpace * 0.18 - width;
  return {
    kind: "accidental",
    sourceId: head.sourceId,
    eventId: head.eventId,
    pitchIndex: head.pitchIndex,
    alter: head.pitch.alter,
    center: { x: x + width / 2, y: head.center.y },
    bounds: { x, y: head.center.y - height / 2, width, height },
  };
}

/**
 * Packs a chord's accidentals into columns to the left of its noteheads. A
 * later accidental reuses a column only when its vertical range clears the
 * column's previous bottom; otherwise it starts a new column further left.
 */
export function assignAccidentalColumns(accidentals: readonly AccidentalGeometry[], staffSpace: number): AccidentalGeometry[] {
  if (accidentals.length <= 1) return [...accidentals];
  const gap = staffSpace * 0.18;
  const clearance = staffSpace * 0.2;
  const sorted = [...accidentals].sort((a, b) => a.bounds.y - b.bounds.y || a.pitchIndex - b.pitchIndex);
  const columnBottoms: number[] = [];
  const columnWidths: number[] = [];
  const assignments: Array<{ readonly item: AccidentalGeometry; readonly column: number }> = [];
  for (const item of sorted) {
    let column = columnBottoms.findIndex((bottom) => item.bounds.y >= bottom + clearance);
    if (column === -1) {
      column = columnBottoms.length;
      columnBottoms.push(0);
      columnWidths.push(0);
    }
    columnBottoms[column] = item.bounds.y + item.bounds.height;
    columnWidths[column] = Math.max(columnWidths[column] ?? 0, item.bounds.width);
    assignments.push({ item, column });
  }
  const noteheadSide = Math.min(...accidentals.map((item) => item.bounds.x + item.bounds.width));
  const columnRightEdges: number[] = [];
  let right = noteheadSide;
  for (let column = 0; column < columnWidths.length; column += 1) {
    columnRightEdges[column] = right;
    right -= (columnWidths[column] ?? 0) + gap;
  }
  return assignments.map(({ item, column }) => {
    const x = (columnRightEdges[column] ?? noteheadSide) - item.bounds.width;
    return { ...item, center: { x: x + item.bounds.width / 2, y: item.center.y }, bounds: { ...item.bounds, x } };
  });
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
