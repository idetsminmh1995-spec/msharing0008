import type { ChordSymbolLayout, EventLayout, LayoutResult, MeasureLayout, StaffLayout } from "./layout/types.js";
import { chordFrameHeight, chordFrameTop, chordFrameWidth } from "./chord-frame.js";

export interface HitTestPoint {
  readonly x: number;
  readonly y: number;
  /** Page to test. Default 0. */
  readonly pageIndex?: number;
}

export interface HitTestOptions {
  /** Extra staff-space tolerance around glyph and measure boxes. Default 0.6. */
  readonly tolerance?: number;
}

export type HitTestKind = "note" | "chord" | "rest" | "chord-symbol" | "measure";

export interface HitTestResult {
  readonly kind: HitTestKind;
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly staffNumber: number;
  readonly measureIndex: number;
  readonly partId: string;
  readonly measureId?: string;
  readonly eventId?: string;
  readonly sourceId?: string;
  readonly noteheadIndex?: number;
  readonly voiceNumber?: number;
  readonly event?: EventLayout;
  readonly chordSymbol?: ChordSymbolLayout;
  readonly measure: MeasureLayout;
  readonly staff: StaffLayout;
}

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function contains(box: Box, point: HitTestPoint, tolerance: number): boolean {
  return point.x >= box.left - tolerance && point.x <= box.right + tolerance
    && point.y >= box.top - tolerance && point.y <= box.bottom + tolerance;
}

function eventBox(event: EventLayout): Box {
  if (event.noteheads.length === 0) {
    return event.restGlyph === undefined
      ? { left: event.x - 0.6, right: event.x + 0.6, top: event.y - 0.8, bottom: event.y + 0.8 }
      : { left: event.x - 0.8, right: event.x + 0.8, top: event.y - 1, bottom: event.y + 1 };
  }
  let left = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const head of event.noteheads) {
    const scale = head.scale ?? 1;
    left = Math.min(left, head.x + head.bBox.bBoxSW[0] * scale);
    right = Math.max(right, head.x + head.bBox.bBoxNE[0] * scale);
    top = Math.min(top, head.y - head.bBox.bBoxNE[1] * scale);
    bottom = Math.max(bottom, head.y - head.bBox.bBoxSW[1] * scale);
  }
  if (event.stem !== undefined) {
    left = Math.min(left, event.stem.x - 0.18);
    right = Math.max(right, event.stem.x + 0.18);
    top = Math.min(top, Math.min(event.stem.y1, event.stem.y2));
    bottom = Math.max(bottom, Math.max(event.stem.y1, event.stem.y2));
  }
  return { left, right, top, bottom };
}

function eventDistance(event: EventLayout, point: HitTestPoint): number {
  const box = eventBox(event);
  return Math.hypot(point.x - (box.left + box.right) / 2, point.y - (box.top + box.bottom) / 2);
}

function chordSymbolBox(chord: ChordSymbolLayout): Box {
  const textWidth = Math.max(2, chord.value.length * 0.82);
  const text = { left: chord.x, right: chord.x + textWidth, top: chord.y - 1.4, bottom: chord.y + 0.35 };
  if (chord.frame === undefined) return text;
  const width = chordFrameWidth(chord.frame);
  const height = chordFrameHeight(chord.frame);
  const left = chord.frameX ?? chord.x + 4;
  const top = chordFrameTop(chord.y, chord.frame, chord.placement);
  return {
    left: Math.min(text.left, left), right: Math.max(text.right, left + width),
    top: Math.min(text.top, top), bottom: Math.max(text.bottom, top + height),
  };
}

function chordSymbolAt(layout: LayoutResult, point: HitTestPoint, tolerance: number): ChordSymbolLayout | undefined {
  const pageIndex = point.pageIndex ?? 0;
  let best: { chord: ChordSymbolLayout; area: number } | undefined;
  for (const chord of layout.chordSymbols) {
    if (chord.pageIndex !== pageIndex) continue;
    const box = chordSymbolBox(chord);
    if (!contains(box, point, tolerance)) continue;
    const area = (box.right - box.left) * (box.bottom - box.top);
    if (best === undefined || area < best.area) best = { chord, area };
  }
  return best?.chord;
}

function noteheadAt(event: EventLayout, point: HitTestPoint, tolerance: number): number | undefined {
  let best: { index: number; distance: number } | undefined;
  for (const [index, head] of event.noteheads.entries()) {
    const scale = head.scale ?? 1;
    const box = {
      left: head.x + head.bBox.bBoxSW[0] * scale,
      right: head.x + head.bBox.bBoxNE[0] * scale,
      top: head.y - head.bBox.bBoxNE[1] * scale,
      bottom: head.y - head.bBox.bBoxSW[1] * scale,
    };
    if (!contains(box, point, tolerance)) continue;
    const distance = Math.hypot(point.x - head.x, point.y - head.y);
    if (best === undefined || distance < best.distance) best = { index, distance };
  }
  return best?.index;
}

function staffFor(result: { partId: string; staffNumber: number; systemIndex: number }, layout: LayoutResult): StaffLayout | undefined {
  return layout.staves.find((staff) => staff.partId === result.partId && staff.staffNumber === result.staffNumber && staff.systemIndex === result.systemIndex);
}

/**
 * Find the note/chord/rest or measure under a layout-space point. Coordinates
 * are in the same units as `LayoutResult` (staff spaces, page-local y).
 */
export function hitTest(layout: LayoutResult, point: HitTestPoint, options: HitTestOptions = {}): HitTestResult | undefined {
  const pageIndex = point.pageIndex ?? 0;
  const tolerance = Math.max(0, options.tolerance ?? 0.6);
  let eventBest: { event: EventLayout; distance: number } | undefined;
  for (const event of layout.events) {
    if (event.pageIndex !== pageIndex) continue;
    if (!contains(eventBox(event), point, tolerance)) continue;
    const distance = eventDistance(event, point);
    if (eventBest === undefined || distance < eventBest.distance) eventBest = { event, distance };
  }
  if (eventBest !== undefined) {
    const event = eventBest.event;
    const measure = layout.measures.find((candidate) => candidate.partId === event.partId
      && candidate.staffNumber === event.staffNumber && candidate.index === event.measureIndex
      && candidate.systemIndex === event.systemIndex && candidate.pageIndex === event.pageIndex);
    const staff = staffFor(event, layout);
    if (measure !== undefined && staff !== undefined) {
      const noteheadIndex = noteheadAt(event, point, tolerance);
      const sourceId = noteheadIndex === undefined ? undefined : event.noteheads[noteheadIndex]?.sourceId;
      return {
        kind: event.kind, pageIndex: event.pageIndex, systemIndex: event.systemIndex,
        staffNumber: event.staffNumber, measureIndex: event.measureIndex, partId: event.partId,
        ...(measure.measureId === undefined ? {} : { measureId: measure.measureId }),
        eventId: event.eventId,
        ...(sourceId === undefined ? {} : { sourceId }),
        ...(noteheadIndex === undefined ? {} : { noteheadIndex }),
        voiceNumber: event.voiceNumber, event, measure, staff,
      };
    }
  }
  const chord = chordSymbolAt(layout, point, tolerance);
  if (chord !== undefined) {
    const measure = layout.measures.find((candidate) => candidate.partId === chord.partId
      && candidate.staffNumber === chord.staffNumber && candidate.index === chord.measureIndex
      && candidate.systemIndex === chord.systemIndex && candidate.pageIndex === chord.pageIndex);
    const staff = staffFor(chord, layout);
    if (measure !== undefined && staff !== undefined) {
      return {
        kind: "chord-symbol", pageIndex: chord.pageIndex, systemIndex: chord.systemIndex,
        staffNumber: chord.staffNumber, measureIndex: chord.measureIndex, partId: chord.partId,
        ...(measure.measureId === undefined ? {} : { measureId: measure.measureId }),
        sourceId: chord.sourceId, chordSymbol: chord, measure, staff,
      };
    }
  }
  let measureBest: { measure: MeasureLayout; staff: StaffLayout; area: number } | undefined;
  for (const measure of layout.measures) {
    if (measure.pageIndex !== pageIndex) continue;
    const box = { left: measure.x, right: measure.x + measure.width, top: measure.y, bottom: measure.y + measure.height };
    if (!contains(box, point, tolerance)) continue;
    const staff = staffFor({ partId: measure.partId, staffNumber: measure.staffNumber, systemIndex: measure.systemIndex }, layout);
    if (staff === undefined) continue;
    const area = measure.width * measure.height;
    if (measureBest === undefined || area < measureBest.area) measureBest = { measure, staff, area };
  }
  if (measureBest === undefined) return undefined;
  const measure = measureBest.measure;
  return {
    kind: "measure", pageIndex: measure.pageIndex, systemIndex: measure.systemIndex,
    staffNumber: measure.staffNumber, measureIndex: measure.index, partId: measure.partId,
    ...(measure.measureId === undefined ? {} : { measureId: measure.measureId }),
    measure, staff: measureBest.staff,
  };
}

/** Convenience: return only a note/chord/rest hit, never a bare measure. */
export function hitTestEvent(layout: LayoutResult, point: HitTestPoint, options: HitTestOptions = {}): HitTestResult | undefined {
  const result = hitTest(layout, point, options);
  return result !== undefined && result.kind !== "measure" && result.kind !== "chord-symbol" ? result : undefined;
}

/** Convenience: return only a chord-symbol text or diagram hit. */
export function hitTestChordSymbol(layout: LayoutResult, point: HitTestPoint, options: HitTestOptions = {}): HitTestResult | undefined {
  const result = hitTest(layout, point, options);
  return result !== undefined && result.kind === "chord-symbol" ? result : undefined;
}

/** Convenience: return the measure under the point, including its staff. */
export function hitTestMeasure(layout: LayoutResult, point: HitTestPoint, options: HitTestOptions = {}): HitTestResult | undefined {
  const result = hitTest(layout, point, options);
  return result !== undefined && result.kind === "measure" ? result : undefined;
}
