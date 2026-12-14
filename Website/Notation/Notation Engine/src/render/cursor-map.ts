import { fractionToNumber, ZERO, type Fraction } from "../fraction.js";
import type { Diagnostic, Measure, ScoreDocument } from "../model.js";
import type { EventLayout, LayoutResult, MeasureLayout, StaffLayout } from "../layout/types.js";
import type { PlaybackJump, PlaybackTimeline, TempoEvent } from "../playback/types.js";

export type CursorAnchorKind = "measure-start" | "event" | "measure-end" | "interpolated";

export interface CursorLocation {
  readonly kind: CursorAnchorKind;
  readonly tick: number;
  readonly x: number;
  readonly y: number;
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly measureIndex: number;
  readonly measureNumber: string;
  readonly occurrence: number;
  readonly measureStartTick: number;
  readonly measureEndTick: number;
  readonly measureProgress: number;
  readonly partId: string;
  readonly staffNumber: number;
  readonly voiceNumber?: number;
  readonly sourceId?: string;
  readonly eventId?: string;
  readonly staffTop: number;
  readonly staffBottom: number;
  readonly jump?: PlaybackJump;
}

export interface CursorMapOptions {
  readonly partId?: string;
  readonly staffNumber?: number;
  readonly voiceNumber?: number;
}

export interface CursorMap {
  readonly version: "0.1.0";
  readonly ticksPerQuarter: number;
  readonly durationTicks: number;
  readonly partId?: string;
  readonly staffNumber?: number;
  readonly voiceNumber?: number;
  readonly anchors: readonly CursorLocation[];
  readonly jumps: readonly PlaybackJump[];
  readonly tempoEvents: readonly TempoEvent[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface TempoMap {
  readonly ticksPerQuarter: number;
  readonly tempoEvents: readonly TempoEvent[];
}

const DEFAULT_MICROSECONDS_PER_QUARTER = 500_000;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function measureEventPositions(measure: Measure | undefined): Map<string, Fraction> {
  const positions = new Map<string, Fraction>();
  for (const voice of measure?.voices ?? []) {
    for (const event of voice.events) positions.set(event.id, event.position);
  }
  return positions;
}

function measureLayoutFor(layout: LayoutResult, partId: string, staffNumber: number, measureIndex: number): MeasureLayout | undefined {
  return layout.measures.find((measure) => measure.partId === partId && measure.staffNumber === staffNumber && measure.index === measureIndex);
}

function staffLayoutFor(layout: LayoutResult, partId: string, staffNumber: number, systemIndex: number): StaffLayout | undefined {
  return layout.staves.find((staff) => staff.partId === partId && staff.staffNumber === staffNumber && staff.systemIndex === systemIndex);
}

function anchorBase(
  playback: PlaybackTimeline["measures"][number],
  layoutMeasure: MeasureLayout,
  staffTop: number,
  staffBottom: number,
  jump: PlaybackJump | undefined,
): Omit<CursorLocation, "kind" | "tick" | "x" | "y" | "measureProgress"> {
  return {
    pageIndex: layoutMeasure.pageIndex,
    systemIndex: layoutMeasure.systemIndex,
    measureIndex: playback.index,
    measureNumber: playback.number,
    occurrence: playback.occurrence,
    measureStartTick: playback.startTick,
    measureEndTick: playback.startTick + playback.durationTicks,
    partId: layoutMeasure.partId,
    staffNumber: layoutMeasure.staffNumber,
    staffTop,
    staffBottom,
    ...(jump === undefined ? {} : { jump }),
  };
}

function eventAnchors(
  layout: LayoutResult,
  playback: PlaybackTimeline["measures"][number],
  layoutMeasure: MeasureLayout,
  staffTop: number,
  staffBottom: number,
  jump: PlaybackJump | undefined,
  positions: Map<string, Fraction>,
  options: CursorMapOptions,
): CursorLocation[] {
  const events = layout.events
    .filter((event: EventLayout) => event.measureIndex === playback.index
      && event.partId === layoutMeasure.partId
      && event.staffNumber === layoutMeasure.staffNumber
      && (options.voiceNumber === undefined || event.voiceNumber === options.voiceNumber))
    .sort((left, right) => left.x - right.x || left.voiceNumber - right.voiceNumber);
  const base = anchorBase(playback, layoutMeasure, staffTop, staffBottom, jump);
  return events.map((event) => {
    const position = positions.get(event.sourceId) ?? ZERO;
    const tick = playback.startTick + clamp(Math.round(fractionToNumber(position) * playback.durationTicks), 0, playback.durationTicks);
    return {
      ...base,
      kind: "event",
      tick,
      x: event.x,
      y: event.y,
      measureProgress: playback.durationTicks > 0 ? (tick - playback.startTick) / playback.durationTicks : 0,
      voiceNumber: event.voiceNumber,
      sourceId: event.sourceId,
      eventId: event.eventId,
    };
  });
}

export function buildCursorMap(score: ScoreDocument, layout: LayoutResult, timeline: PlaybackTimeline, options: CursorMapOptions = {}): CursorMap {
  const diagnostics: Diagnostic[] = [];
  const part = options.partId === undefined
    ? score.parts[0]
    : score.parts.find((candidate) => candidate.id === options.partId);
  const partId = part?.id;
  const staffNumber = options.staffNumber ?? part?.staves[0]?.number;
  const staff = part?.staves.find((candidate) => candidate.number === staffNumber);
  if (part === undefined) {
    diagnostics.push({ code: "CURSOR_PART_NOT_FOUND", severity: "warning", message: options.partId === undefined ? "The score has no part to place a cursor on" : `Part ${options.partId} does not exist` });
  } else if (staff === undefined) {
    diagnostics.push({ code: "CURSOR_STAFF_NOT_FOUND", severity: "warning", message: `Part ${part.id} has no staff ${staffNumber ?? "1"}` });
  }
  const anchors: CursorLocation[] = [];
  const missingMeasures = new Set<number>();
  const missingStaff = new Set<number>();
  if (part !== undefined && staff !== undefined) {
    for (const playback of timeline.measures) {
      const layoutMeasure = measureLayoutFor(layout, part.id, staff.number, playback.index);
      if (layoutMeasure === undefined) {
        if (!missingMeasures.has(playback.index)) diagnostics.push({ code: "CURSOR_MEASURE_NOT_LAYOUT", severity: "warning", message: `Measure ${playback.index + 1} has no layout for part ${part.id}, staff ${staff.number}` });
        missingMeasures.add(playback.index);
        continue;
      }
      const staffLayout = staffLayoutFor(layout, part.id, staff.number, layoutMeasure.systemIndex);
      if (staffLayout === undefined && !missingStaff.has(playback.index)) {
        diagnostics.push({ code: "CURSOR_STAFF_LAYOUT_MISSING", severity: "warning", message: `Measure ${playback.index + 1} has no staff layout for part ${part.id}, staff ${staff.number}` });
        missingStaff.add(playback.index);
      }
      const staffTop = staffLayout?.y ?? layoutMeasure.y;
      const staffBottom = staffLayout === undefined
        ? layoutMeasure.y + layoutMeasure.height
        : staffLayout.y + Math.max(0, staffLayout.lines - 1) * staffLayout.lineSpacing;
      const centerY = (staffTop + staffBottom) / 2;
      const jump = playback.jump;
      const base = anchorBase(playback, layoutMeasure, staffTop, staffBottom, jump);
      anchors.push({ ...base, kind: "measure-start", tick: playback.startTick, x: layoutMeasure.x, y: centerY, measureProgress: 0 });
      anchors.push(...eventAnchors(layout, playback, layoutMeasure, staffTop, staffBottom, jump, measureEventPositions(staff.measures[playback.index]), options));
      anchors.push({ ...base, kind: "measure-end", tick: playback.startTick + playback.durationTicks, x: layoutMeasure.x + layoutMeasure.width, y: centerY, measureProgress: 1 });
    }
  }
  anchors.sort((left, right) => left.tick - right.tick);
  const jumps = timeline.jumps ?? timeline.measures.flatMap((measure) => measure.jump === undefined ? [] : [measure.jump]);
  return {
    version: "0.1.0",
    ticksPerQuarter: timeline.ticksPerQuarter,
    durationTicks: timeline.durationTicks,
    ...(partId === undefined ? {} : { partId }),
    ...(staffNumber === undefined ? {} : { staffNumber }),
    ...(options.voiceNumber === undefined ? {} : { voiceNumber: options.voiceNumber }),
    anchors,
    jumps,
    tempoEvents: timeline.tempoEvents,
    diagnostics,
  };
}

function preferredAnchorAt(map: CursorMap, index: number): CursorLocation {
  const tick = map.anchors[index]!.tick;
  let first = index;
  while (first > 0 && map.anchors[first - 1]!.tick === tick) first -= 1;
  let last = index;
  while (last + 1 < map.anchors.length && map.anchors[last + 1]!.tick === tick) last += 1;
  let preferred: CursorLocation | undefined;
  for (let cursor = first; cursor <= last; cursor += 1) {
    const anchor = map.anchors[cursor]!;
    if (anchor.kind !== "event") continue;
    if (preferred === undefined
      || (anchor.voiceNumber ?? 0) < (preferred.voiceNumber ?? 0)
      || ((anchor.voiceNumber ?? 0) === (preferred.voiceNumber ?? 0) && anchor.x > preferred.x)) {
      preferred = anchor;
    }
  }
  return preferred ?? map.anchors[last]!;
}

function locationAtTick(map: CursorMap, tick: number): CursorLocation | undefined {
  const first = map.anchors[0];
  const last = map.anchors[map.anchors.length - 1];
  if (first === undefined || last === undefined) return undefined;
  const target = clamp(tick, first.tick, last.tick);
  let low = 0;
  let high = map.anchors.length - 1;
  let index = 0;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (map.anchors[middle]!.tick <= target) {
      index = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  const current = preferredAnchorAt(map, index);
  let nextIndex = index + 1;
  while (nextIndex < map.anchors.length && map.anchors[nextIndex]!.tick === map.anchors[index]!.tick) nextIndex += 1;
  const next = nextIndex < map.anchors.length ? preferredAnchorAt(map, nextIndex) : undefined;
  if (next === undefined || target === current.tick) {
    return { ...current, tick: target };
  }
  const span = next.tick - current.tick;
  const progress = span > 0 ? (target - current.tick) / span : 0;
  const measureSpan = current.measureEndTick - current.measureStartTick;
  return {
    ...current,
    kind: "interpolated",
    tick: target,
    x: current.x + (next.x - current.x) * progress,
    y: current.y + (next.y - current.y) * progress,
    measureProgress: measureSpan > 0 ? clamp((target - current.measureStartTick) / measureSpan, 0, 1) : 0,
  };
}

export function cursorAtTick(map: CursorMap, tick: number): CursorLocation | undefined {
  return locationAtTick(map, tick);
}

export function tickToSeconds(map: TempoMap, tick: number): number {
  const events = [...map.tempoEvents].sort((left, right) => left.tick - right.tick);
  let seconds = 0;
  let lastTick = 0;
  let microseconds = events[0]?.microsecondsPerQuarter ?? DEFAULT_MICROSECONDS_PER_QUARTER;
  for (const event of events) {
    if (event.tick > tick) break;
    if (event.tick > lastTick) {
      seconds += ((event.tick - lastTick) * microseconds) / (map.ticksPerQuarter * 1_000_000);
      lastTick = event.tick;
    }
    microseconds = event.microsecondsPerQuarter;
  }
  if (tick > lastTick) seconds += ((tick - lastTick) * microseconds) / (map.ticksPerQuarter * 1_000_000);
  return seconds;
}

export function secondsToTick(map: TempoMap, seconds: number): number {
  const events = [...map.tempoEvents].sort((left, right) => left.tick - right.tick);
  let remaining = Math.max(0, seconds);
  let lastTick = 0;
  let microseconds = events[0]?.microsecondsPerQuarter ?? DEFAULT_MICROSECONDS_PER_QUARTER;
  for (const event of events) {
    if (event.tick > lastTick) {
      const spanSeconds = ((event.tick - lastTick) * microseconds) / (map.ticksPerQuarter * 1_000_000);
      if (remaining <= spanSeconds) return lastTick + (remaining * map.ticksPerQuarter * 1_000_000) / microseconds;
      remaining -= spanSeconds;
      lastTick = event.tick;
    }
    microseconds = event.microsecondsPerQuarter;
  }
  return lastTick + (remaining * map.ticksPerQuarter * 1_000_000) / microseconds;
}

export const timeToTick = secondsToTick;
export const tickToTime = tickToSeconds;

export function cursorAtTime(map: CursorMap, seconds: number): CursorLocation | undefined {
  return locationAtTick(map, secondsToTick(map, seconds));
}
