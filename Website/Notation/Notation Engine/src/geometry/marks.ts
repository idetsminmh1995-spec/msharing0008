import type { DirectionMark, DynamicHairpinSpan, NoteEvent, ScoreEvent } from "../document/model.js";
import type { WrittenDuration } from "../music/primitives.js";
import type { GeometryMeasureContext, NoteheadGeometry, Point, Rect, StemGeometry } from "./primitives.js";
import { eventX, staffPositionForPitch } from "./primitives.js";
import { SMUFL_ENGRAVING_DEFAULTS, SMUFL_UNITS_PER_STAFF_SPACE, dynamicGlyphName, flagGlyphName, ottavaGlyphName, pedalGlyphName, smuflAnchor, smuflGlyph, smuflGlyphMetrics } from "../glyphs/smufl.js";

export interface BeamGeometry {
  readonly kind: "beam";
  readonly sourceId: string;
  readonly eventIds: readonly string[];
  readonly direction: "up" | "down";
  readonly polygon: readonly Point[];
  readonly bounds: Rect;
}

export interface FlagGeometry {
  readonly kind: "flag";
  readonly sourceId: string;
  readonly eventId: string;
  readonly direction: "up" | "down";
  readonly count: number;
  readonly bounds: Rect;
}

export interface DotGeometry {
  readonly kind: "dot";
  readonly sourceId: string;
  readonly eventId: string;
  readonly center: Point;
  readonly bounds: Rect;
}

export interface TieGeometry {
  readonly kind: "tie";
  readonly sourceId: string;
  readonly fromEventId: string;
  readonly toEventId: string;
  readonly bounds: Rect;
  readonly start: Point;
  readonly end: Point;
  readonly staffSpace: number;
}

export interface SlurGeometry {
  readonly kind: "slur";
  readonly sourceId: string;
  readonly fromEventId: string;
  readonly toEventId: string;
  readonly start: Point;
  readonly control: Point;
  readonly end: Point;
  readonly bounds: Rect;
  readonly staffSpace: number;
}

export interface MarkGeometry {
  readonly kind: "direction" | "lyric" | "lyric-hyphen" | "text" | "articulation" | "technique" | "chord-symbol" | "hairpin" | "fermata" | "ornament" | "tremolo" | "wavy-line" | "tuplet" | "pedal-line" | "ending";
  /** The DirectionMark kind for a direction mark; the renderer picks its SMuFL glyph. */
  readonly directionKind?: "tempo" | "dynamic" | "text" | "navigation" | "pedal" | "ottava";
  readonly beatUnit?: number;
  readonly beatUnitDots?: number;
  readonly endingType?: "start" | "stop" | "discontinue";
  /** Stable mark/direction identity. */
  readonly sourceId: string;
  /** Semantic note/chord that owns the mark, when applicable. */
  readonly eventId?: string;
  readonly verse?: string;
  readonly placement?: "above" | "below";
  readonly value: string;
  readonly bounds: Rect;
  readonly anchor: Point;
}

export function beamForHeads(
  heads: readonly NoteheadGeometry[],
  stems: readonly StemGeometry[],
  sourceId: string,
  staffSpace: number,
): BeamGeometry | undefined {
  if (heads.length < 2 || stems.length < 2) return undefined;
  const firstStem = stems[0];
  const lastStem = stems[stems.length - 1];
  if (firstStem === undefined || lastStem === undefined || firstStem.direction !== lastStem.direction) return undefined;
  const thickness = staffSpace * SMUFL_ENGRAVING_DEFAULTS.beamThickness;
  const points = [
    { x: firstStem.end.x, y: firstStem.end.y },
    { x: lastStem.end.x, y: lastStem.end.y },
    { x: lastStem.end.x, y: lastStem.end.y + (firstStem.direction === "up" ? thickness : -thickness) },
    { x: firstStem.end.x, y: firstStem.end.y + (firstStem.direction === "up" ? thickness : -thickness) },
  ];
  return {
    kind: "beam",
    sourceId,
    eventIds: [...new Set(heads.map((head) => head.eventId))],
    direction: firstStem.direction,
    polygon: points,
    bounds: boundsOfPoints(points),
  };
}

export function flagForStem(stem: StemGeometry, durationDenominator: number, staffSpace: number): FlagGeometry | undefined {
  if (durationDenominator < 8) return undefined;
  return flagForDuration(stem, { numerator: 1, denominator: durationDenominator }, staffSpace);
}

export function flagForDuration(stem: StemGeometry, duration: WrittenDuration, staffSpace: number): FlagGeometry | undefined {
  const value = duration.numerator / duration.denominator;
  if (!Number.isFinite(value) || value <= 0 || value >= 1 / 4) return undefined;
  const count = Math.max(1, Math.min(4, Math.ceil(Math.log2((1 / 4) / value))));
  const data = smuflGlyph(flagGlyphName(count, stem.direction));
  if (data === undefined) return undefined;
  const width = (data.bBoxNE[0] - data.bBoxSW[0]) / SMUFL_UNITS_PER_STAFF_SPACE * staffSpace;
  const height = (data.bBoxNE[1] - data.bBoxSW[1]) / SMUFL_UNITS_PER_STAFF_SPACE * staffSpace;
  const top = data.bBoxNE[1] / SMUFL_UNITS_PER_STAFF_SPACE * staffSpace;
  const x = stem.end.x;
  const y = stem.end.y - top;
  return {
    kind: "flag",
    sourceId: stem.sourceId,
    eventId: stem.eventId,
    direction: stem.direction,
    count,
    bounds: { x, y, width, height },
  };
}

export function graceSlashFor(head: NoteheadGeometry, flag: FlagGeometry | undefined, staffSpace: number): { readonly glyph: string; readonly bounds: Rect } | undefined {
  if (head.graceSlash !== true || flag === undefined) return undefined;
  const up = flag.direction === "up";
  const glyph = up ? "graceNoteSlashStemUp" : "graceNoteSlashStemDown";
  const data = smuflGlyph(glyph);
  const flagGlyph = flagGlyphName(flag.count, flag.direction);
  const flagData = smuflGlyph(flagGlyph);
  const anchor = smuflAnchor(flagGlyph, up ? "graceNoteSlashSW" : "graceNoteSlashNW");
  if (data === undefined || flagData === undefined || anchor === undefined) return undefined;
  const units = SMUFL_UNITS_PER_STAFF_SPACE;
  const anchorX = flag.bounds.x + (anchor[0] - flagData.bBoxSW[0]) / units * staffSpace;
  const anchorY = flag.bounds.y + flag.bounds.height - (anchor[1] - flagData.bBoxSW[1]) / units * staffSpace;
  const width = (data.bBoxNE[0] - data.bBoxSW[0]) / units * staffSpace;
  const height = (data.bBoxNE[1] - data.bBoxSW[1]) / units * staffSpace;
  return { glyph, bounds: { x: anchorX, y: up ? anchorY - height : anchorY, width, height } };
}

export function dotCount(event: ScoreEvent): number {
  const value = event.duration.numerator / event.duration.denominator;
  if (!Number.isFinite(value) || value <= 0) return 0;
  for (let dots = 4; dots >= 1; dots -= 1) {
    const base = value / (2 - 1 / 2 ** dots);
    const log2 = Math.log2(base);
    if (Number.isInteger(log2) && log2 <= 3 && log2 >= -8) return dots;
  }
  return 0;
}

export function isDottedDuration(event: ScoreEvent): boolean {
  return dotCount(event) > 0;
}

export function dotsForBounds(event: ScoreEvent, bounds: Rect, context: GeometryMeasureContext): DotGeometry[] {
  const count = dotCount(event);
  if (count === 0) return [];
  const radius = context.staffSpace * smuflGlyphMetrics("augmentationDot").width / 2;
  const centerY = bounds.y + bounds.height / 2;
  const dots: DotGeometry[] = [];
  for (let index = 0; index < count; index += 1) {
    const center = { x: bounds.x + bounds.width + radius * 2.2 * (index + 1), y: centerY };
    dots.push({
      kind: "dot",
      sourceId: event.id,
      eventId: event.id,
      center,
      bounds: { x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 },
    });
  }
  return dots;
}

export function dotsForEvent(event: ScoreEvent, head: NoteheadGeometry | undefined, context: GeometryMeasureContext): DotGeometry[] {
  return head === undefined ? [] : dotsForBounds(event, head.bounds, context);
}

export function dotForEvent(event: ScoreEvent, head: NoteheadGeometry | undefined, context: GeometryMeasureContext): DotGeometry | undefined {
  return dotsForEvent(event, head, context)[0];
}

export function tieBetween(from: NoteheadGeometry, to: NoteheadGeometry, sourceId: string, staffSpace: number): TieGeometry {
  const start = { x: from.bounds.x + from.bounds.width, y: from.center.y + staffSpace * 0.3 };
  const end = { x: to.bounds.x, y: to.center.y + staffSpace * 0.3 };
  const minX = Math.min(start.x, end.x);
  const minY = Math.min(start.y, end.y) - staffSpace * 0.25;
  return {
    kind: "tie",
    sourceId,
    fromEventId: from.eventId,
    toEventId: to.eventId,
    start,
    end,
    staffSpace,
    bounds: { x: minX, y: minY, width: Math.abs(end.x - start.x), height: staffSpace * 0.5 },
  };
}

export function slurBetween(from: NoteheadGeometry, to: NoteheadGeometry, sourceId: string, staffSpace: number): SlurGeometry {
  const start = { x: from.bounds.x + from.bounds.width, y: from.center.y - staffSpace * 0.15 };
  const end = { x: to.bounds.x, y: to.center.y - staffSpace * 0.15 };
  const control = {
    x: (start.x + end.x) / 2,
    y: Math.min(start.y, end.y) - staffSpace * 1.1,
  };
  const x = Math.min(start.x, end.x);
  const y = control.y - staffSpace * 0.08;
  const right = Math.max(start.x, end.x);
  const bottom = Math.max(start.y, end.y);
  return {
    kind: "slur",
    sourceId,
    fromEventId: from.eventId,
    toEventId: to.eventId,
    start,
    control,
    end,
    staffSpace,
    bounds: { x, y, width: right - x, height: bottom - y },
  };
}

export function directionMark(direction: DirectionMark, anchorX: number, context: GeometryMeasureContext): MarkGeometry {
  const glyph = direction.kind === "dynamic"
    ? dynamicGlyphName(direction.value)
    : direction.kind === "pedal"
      ? pedalGlyphName(direction.value)
      : direction.kind === "ottava"
        ? ottavaGlyphName(direction.value, direction.placement)
        : undefined;
  const metrics = glyph === undefined ? undefined : smuflGlyphMetrics(glyph);
  const tempoMark = direction.kind === "tempo" && direction.beatUnit !== undefined;
  const ottavaText = direction.kind === "ottava" && direction.value !== "8";
  const width = tempoMark
    ? context.staffSpace * (3.0 + direction.value.length * 0.5)
    : ottavaText ? context.staffSpace * 2.6
      : metrics === undefined ? Math.max(context.staffSpace, direction.value.length * context.staffSpace * 0.45) : metrics.width * context.staffSpace;
  const height = tempoMark ? context.staffSpace * 1.6 : metrics === undefined ? context.staffSpace * 1.1 : metrics.height * context.staffSpace;
  const y = direction.placement === "below" ? context.originY + context.staffSpace * 5.2 : context.originY - context.staffSpace * 2.2;
  return {
    kind: "direction",
    directionKind: direction.kind,
    ...(direction.beatUnit === undefined ? {} : { beatUnit: direction.beatUnit }),
    ...(direction.beatUnitDots === undefined ? {} : { beatUnitDots: direction.beatUnitDots }),
    ...(direction.placement === undefined ? {} : { placement: direction.placement }),
    sourceId: direction.id,
    value: direction.value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - height / 2, width, height },
  };
}

export function hairpinMark(
  hairpin: DynamicHairpinSpan,
  startX: number,
  endX: number,
  context: GeometryMeasureContext,
): MarkGeometry {
  const width = Math.max(context.staffSpace * 0.5, endX - startX);
  const height = context.staffSpace * 1.2;
  const centerY = hairpin.placement === "above"
    ? context.originY - context.staffSpace * 4.5
    : context.originY + context.staffSpace * 7;
  return {
    kind: "hairpin",
    sourceId: hairpin.id,
    placement: hairpin.placement ?? "below",
    value: hairpin.type,
    anchor: { x: startX + width / 2, y: centerY },
    bounds: { x: startX, y: centerY - height / 2, width, height },
  };
}

export function textMark(sourceId: string, value: string, anchorX: number, context: GeometryMeasureContext, below: boolean): MarkGeometry {
  const width = Math.max(context.staffSpace, value.length * context.staffSpace * 0.42);
  const y = below ? context.originY + context.staffSpace * 6.5 : context.originY - context.staffSpace * 3.5;
  return {
    kind: "text",
    sourceId,
    value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.5, width, height: context.staffSpace },
  };
}

export function lyricMark(sourceId: string, value: string, anchorX: number, context: GeometryMeasureContext, verse = "1", verseIndex = 0): MarkGeometry {
  const width = Math.max(context.staffSpace, value.length * context.staffSpace * 0.4);
  const y = context.originY + context.staffSpace * (7.6 + verseIndex * 1.2);
  return {
    kind: "lyric",
    sourceId,
    verse,
    value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.5, width, height: context.staffSpace },
  };
}

export function lyricExtenderMark(sourceId: string, fromX: number, toX: number, context: GeometryMeasureContext, verse = "1", verseIndex = 0): MarkGeometry | undefined {
  if (!Number.isFinite(fromX) || !Number.isFinite(toX) || toX <= fromX + context.staffSpace * 0.5) return undefined;
  const y = context.originY + context.staffSpace * (7.6 + verseIndex * 1.2);
  const width = toX - fromX;
  return {
    kind: "lyric",
    sourceId,
    verse,
    value: "‾",
    anchor: { x: fromX + width / 2, y },
    bounds: { x: fromX, y: y - context.staffSpace * 0.15, width, height: context.staffSpace * 0.3 },
  };
}

export function articulationMark(
  sourceId: string,
  eventId: string,
  value: string,
  anchorX: number,
  index: number,
  context: GeometryMeasureContext,
  placement: "above" | "below" = "above",
): MarkGeometry {
  const width = context.staffSpace * Math.max(0.8, Math.min(2.2, value.length * 0.12));
  const y = placement === "above"
    ? context.originY - context.staffSpace * (1.8 + index * 0.7)
    : context.originY + context.staffSpace * (5.8 + index * 0.7);
  return {
    kind: "articulation",
    sourceId,
    eventId,
    placement,
    value,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - context.staffSpace * 0.25, width, height: context.staffSpace * 0.5 },
  };
}

export function fermataMark(sourceId: string, eventId: string, type: string, placement: "above" | "below" | undefined, anchorX: number, index: number, context: GeometryMeasureContext): MarkGeometry {
  const below = placement === "below";
  const width = context.staffSpace * 1.8;
  const height = context.staffSpace * 1.2;
  const y = below ? context.originY + context.staffSpace * (5.6 + index * 1.1) : context.originY - context.staffSpace * (2.2 + index * 1.1);
  return {
    kind: "fermata",
    sourceId,
    eventId,
    ...(placement === undefined ? {} : { placement }),
    value: type,
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - height / 2, width, height },
  };
}

export function endingMark(sourceId: string, number: string, type: "start" | "stop" | "discontinue", context: GeometryMeasureContext): MarkGeometry {
  const startX = context.originX + context.staffSpace * 0.5;
  const endX = context.originX + context.width - context.staffSpace * 0.5;
  const width = Math.max(context.staffSpace * 1.2, endX - startX);
  const height = context.staffSpace * 1.2;
  const y = context.originY - context.staffSpace * 4.2;
  return {
    kind: "ending",
    sourceId,
    value: number,
    endingType: type,
    anchor: { x: startX + width / 2, y },
    bounds: { x: startX, y: y - height / 2, width, height },
  };
}

export function pedalLineMark(sourceId: string, startX: number, endX: number, context: GeometryMeasureContext): MarkGeometry {
  const width = Math.max(context.staffSpace * 0.5, endX - startX);
  const height = context.staffSpace * 0.5;
  const y = context.originY + context.staffSpace * 5.2;
  return {
    kind: "pedal-line",
    sourceId,
    value: "pedal",
    anchor: { x: startX + width / 2, y },
    bounds: { x: startX, y: y - height / 2, width, height },
  };
}

export function wavyLineMark(sourceId: string, eventId: string, startX: number, endX: number, context: GeometryMeasureContext): MarkGeometry {
  const width = Math.max(context.staffSpace * 1.2, endX - startX);
  const height = context.staffSpace * 1.2;
  const y = context.originY - context.staffSpace * 2.2;
  return {
    kind: "wavy-line",
    sourceId,
    eventId,
    value: "trill",
    anchor: { x: startX + width / 2, y },
    bounds: { x: startX, y: y - height / 2, width, height },
  };
}

export function tremoloMark(sourceId: string, eventId: string, marks: number, anchorX: number, context: GeometryMeasureContext): MarkGeometry {
  const width = context.staffSpace * 1.2;
  const height = context.staffSpace * 1.2;
  const y = context.originY - context.staffSpace * 2.2;
  return {
    kind: "tremolo",
    sourceId,
    eventId,
    value: String(marks),
    anchor: { x: anchorX, y },
    bounds: { x: anchorX - width / 2, y: y - height / 2, width, height },
  };
}

export function tupletMark(sourceId: string, eventId: string, value: string, startX: number, endX: number, context: GeometryMeasureContext): MarkGeometry {
  const width = Math.max(context.staffSpace * 1.8, endX - startX);
  const height = context.staffSpace * 1.4;
  const y = context.originY - context.staffSpace * 3.4;
  return {
    kind: "tuplet",
    sourceId,
    eventId,
    value,
    anchor: { x: startX + width / 2, y },
    bounds: { x: startX, y: y - height / 2, width, height },
  };
}

export function ornamentMark(sourceId: string, eventId: string, value: string, anchorX: number, index: number, context: GeometryMeasureContext): MarkGeometry {
  const delayed = value === "delayed-turn" || value === "delayed-inverted-turn";
  const x = anchorX + (delayed ? context.staffSpace * 0.9 : 0);
  const width = context.staffSpace * 1.6;
  const height = context.staffSpace * 1.2;
  const y = context.originY - context.staffSpace * (2.2 + index * 1.1);
  return {
    kind: "ornament",
    sourceId,
    eventId,
    value,
    anchor: { x, y },
    bounds: { x: x - width / 2, y: y - height / 2, width, height },
  };
}

export function stringTechniqueMark(sourceId: string, eventId: string, value: string, anchorX: number, index: number, context: GeometryMeasureContext): MarkGeometry {
  const mark = articulationMark(sourceId, eventId, value, anchorX, index, context);
  if (value !== "snap-pizzicato" && value !== "open-string") return { ...mark, kind: "technique" };
  const size = context.staffSpace * 0.7;
  return { ...mark, kind: "technique", bounds: { x: mark.anchor.x - size / 2, y: mark.anchor.y - size / 2, width: size, height: size } };
}

export function noteDirection(event: NoteEvent, context: GeometryMeasureContext): "up" | "down" {
  return staffPositionForPitch(event.pitch, context.clef) < 4 ? "up" : "down";
}

export function eventXForMark(event: ScoreEvent, context: GeometryMeasureContext): number {
  return eventX(event.onset, event.duration, context, event.onsetPosition);
}



function boundsOfPoints(points: readonly Point[]): Rect {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
