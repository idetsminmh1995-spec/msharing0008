import type { Diagnostic } from "../diagnostics.js";
import type { ChordEvent, Measure, NoteEvent, ScoreDocument, ScoreEvent, Voice } from "../document/model.js";
import { effectiveTimingDuration, timingPositionValue } from "../music/primitives.js";
import {
  accidentalGeometry,
  eventAnchor,
  notehead as makeNotehead,
  restGeometry,
  staffGeometry,
  stemForNotehead,
  type AccidentalGeometry,
  type EventAnchor,
  type GeometryBase,
  type GeometryMeasureContext,
  type NoteheadGeometry,
  type Rect,
  type RestGeometry,
  type StaffGeometry,
  type StemGeometry,
} from "./primitives.js";
import {
  articulationMark,
  beamForHeads,
  directionMark,
  dotForEvent,
  flagForDuration,
  lyricMark,
  noteDirection,
  slurBetween,
  textMark,
  tieBetween,
  type BeamGeometry,
  type DotGeometry,
  type FlagGeometry,
  type MarkGeometry,
  type SlurGeometry,
  type TieGeometry,
} from "./marks.js";

export interface VoiceGeometry {
  readonly voiceId: string;
  readonly anchors: readonly EventAnchor[];
  readonly noteheads: readonly NoteheadGeometry[];
  readonly stems: readonly StemGeometry[];
  readonly rests: readonly RestGeometry[];
  readonly accidentals: readonly AccidentalGeometry[];
  readonly dots: readonly DotGeometry[];
  readonly flags: readonly FlagGeometry[];
  readonly beams: readonly BeamGeometry[];
}

export interface MeasureGeometry {
  readonly kind: "measure";
  readonly sourceId: string;
  readonly bounds: Rect;
  readonly staff: StaffGeometry;
  readonly voices: readonly VoiceGeometry[];
  readonly ties: readonly TieGeometry[];
  readonly slurs: readonly SlurGeometry[];
  readonly marks: readonly MarkGeometry[];
}

export interface StaffLayoutGeometry {
  readonly staffId: string;
  readonly measures: readonly MeasureGeometry[];
  readonly bounds: Rect;
}

export interface ScoreGeometry {
  readonly kind: "score-geometry";
  readonly bounds: Rect;
  readonly staves: readonly StaffLayoutGeometry[];
  readonly crossStaffBeams?: readonly BeamGeometry[];
}

export interface GeometryOptions {
  readonly measureWidth?: number;
  readonly staffSpace?: number;
  readonly originX?: number;
  readonly originY?: number;
}

export interface GeometryResult {
  readonly geometry: ScoreGeometry;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_OPTIONS: Required<GeometryOptions> = { measureWidth: 180, staffSpace: 10, originX: 0, originY: 0 };
const MAX_GEOMETRY_DIAGNOSTICS = 1_000;
const MAX_COLLISION_DIAGNOSTICS_PER_MEASURE = 100;

export function engraveScore(document: ScoreDocument, options: GeometryOptions = {}): GeometryResult {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics = createBoundedGeometryDiagnostics();
  const staves: StaffLayoutGeometry[] = [];
  let staffOffsetY = resolved.originY;

  for (const part of document.parts) {
    for (const sourceStaff of part.staves) {
      const sourceMeasures = sourceStaff.measures;
      const baseMeasures: MeasureGeometry[] = [];
      let measureX = resolved.originX;
      for (const measure of sourceMeasures) {
        baseMeasures.push(
          engraveMeasureCore(
            measure,
            { ...resolved, originX: measureX, originY: staffOffsetY },
            diagnostics,
          ),
        );
        measureX += resolved.measureWidth;
      }

      const spans = collectScoreSpans(sourceMeasures, baseMeasures, resolved.staffSpace, diagnostics);
      const measures = baseMeasures.map((measure, index) => {
        const measureSpans = spans.get(index) ?? { ties: [], slurs: [] };
        const bounds = unionBounds([measure.bounds, ...measureSpans.ties.map((item) => item.bounds), ...measureSpans.slurs.map((item) => item.bounds)]);
        return { ...measure, ties: measureSpans.ties, slurs: measureSpans.slurs, bounds };
      });
      const staffBounds = measures.length > 0
        ? unionBounds(measures.map((measure) => measure.bounds))
        : { x: resolved.originX, y: staffOffsetY, width: 0, height: resolved.staffSpace * 4 };
      staves.push({ staffId: sourceStaff.id, measures, bounds: staffBounds });
      staffOffsetY += resolved.staffSpace * 9;
    }
  }

  const crossStaff = engraveCrossStaffBeams(document, staves, resolved.staffSpace);
  for (const [staffIndex, staff] of staves.entries()) {
    const measures = staff.measures.map((measure, measureIndex) => {
      const changed = crossStaff.stems.get(`${staffIndex}:${measureIndex}`);
      if (changed === undefined) return measure;
      const voices = measure.voices.map((voice) => ({
        ...voice,
        stems: voice.stems.map((stem) => changed.get(`${stem.eventId}:${stem.pitchIndex}`) ?? stem),
        flags: voice.flags.filter((flag) => !crossStaff.beamedEvents.has(`${staffIndex}:${measureIndex}:${flag.eventId}`)),
      }));
      const bounds = unionBounds([measure.bounds, ...voices.flatMap((voice) => voice.stems.map((stem) => stem.bounds))]);
      return { ...measure, voices, bounds };
    });
    staves[staffIndex] = { ...staff, measures, bounds: unionBounds(measures.map((measure) => measure.bounds)) };
  }
  const crossStaffBeams = crossStaff.beams;
  const scoreBounds = unionBounds([
    ...(staves.length > 0 ? staves.map((staff) => staff.bounds) : [{ x: resolved.originX, y: resolved.originY, width: 0, height: 0 }]),
    ...crossStaffBeams.map((beam) => beam.bounds),
  ]);
  return { geometry: { kind: "score-geometry", staves, crossStaffBeams, bounds: scoreBounds }, diagnostics };
}

export function engraveMeasure(
  measure: Measure,
  options: GeometryOptions & { readonly originX: number; readonly originY: number },
  diagnostics: Diagnostic[] = createBoundedGeometryDiagnostics(),
): MeasureGeometry {
  const base = engraveMeasureCore(measure, options, diagnostics);
  const spans = collectScoreSpans([measure], [base], options.staffSpace ?? DEFAULT_OPTIONS.staffSpace, diagnostics).get(0) ?? { ties: [], slurs: [] };
  return {
    ...base,
    ties: spans.ties,
    slurs: spans.slurs,
    bounds: unionBounds([base.bounds, ...spans.ties.map((item) => item.bounds), ...spans.slurs.map((item) => item.bounds)]),
  };
}

function engraveMeasureCore(
  measure: Measure,
  options: GeometryOptions & { readonly originX: number; readonly originY: number },
  diagnostics: Diagnostic[],
): MeasureGeometry {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const context: GeometryMeasureContext = {
    originX: resolved.originX,
    originY: resolved.originY,
    width: resolved.measureWidth,
    staffSpace: resolved.staffSpace,
    clef: measure.clef,
    meter: measure.meter,
  };
  const staff = staffGeometry(context, measure.id);
  const voices = measure.voices.map((voice, index) => engraveVoice(
    voice,
    context,
    measure.voices.length > 1 ? (index % 2 === 0 ? "up" : "down") : undefined,
  ));
  for (const direction of measure.directions ?? []) if (direction.kind === "navigation") {
    diagnostics.push({ severity: "warning", code: "GEOMETRY_NAVIGATION_GLYPH_NOT_ENGRAVED", message: `Navigation mark ${direction.id} is positioned as text; its dedicated glyph is not yet engraved` });
  }
  for (const voice of measure.voices) for (const event of voice.events) {
    if (event.kind !== "rest" && (event.graceNotes?.length ?? 0) > 0) diagnostics.push({ severity: "warning", code: "GEOMETRY_GRACE_NOTES_NOT_ENGRAVED", message: `Grace notes attached to event ${event.id} are not yet represented in geometry` });
  }
  const marks = collectMarks(measure, voices, context);
  const allGeometry: GeometryBase[] = [
    staff,
    ...voices.flatMap((voice) => [
      ...voice.noteheads,
      ...voice.stems,
      ...voice.rests,
      ...voice.accidentals,
      ...voice.dots,
      ...voice.flags,
      ...voice.beams,
    ]),
    ...marks,
  ];
  const bounds = unionBounds(allGeometry.map((item) => item.bounds));
  detectCollisions(voices, marks, diagnostics);
  if (bounds.x < context.originX || bounds.x + bounds.width > context.originX + context.width) {
    diagnostics.push({
      severity: "warning",
      code: "GEOMETRY_MEASURE_OVERFLOW",
      message: `Measure ${measure.id} geometry extends beyond its allocated width`,
    });
  }
  return { kind: "measure", sourceId: measure.id, bounds, staff, voices, ties: [], slurs: [], marks };
}

interface CrossStaffBeamResult {
  readonly beams: BeamGeometry[];
  readonly stems: Map<string, Map<string, StemGeometry>>;
  readonly beamedEvents: Set<string>;
}

function engraveCrossStaffBeams(document: ScoreDocument, staves: StaffLayoutGeometry[], staffSpace: number): CrossStaffBeamResult {
  const groups = new Map<string, Array<{ staffIndex: number; measureIndex: number; event: ScoreEvent; voiceId: string }>>();
  let geometryStaffIndex = 0;
  for (const part of document.parts) {
    const partStart = geometryStaffIndex;
    geometryStaffIndex += part.staves.length;
    for (const [localStaffIndex, sourceStaff] of part.staves.entries()) {
      const staffIndex = partStart + localStaffIndex;
      for (const [measureIndex, measure] of sourceStaff.measures.entries()) {
        for (const voice of measure.voices) for (const event of voice.events) {
          if (event.kind === "rest") continue;
          for (const beam of event.beams ?? []) {
            const voiceNumber = /-(\d+)$/.exec(voice.id)?.[1] ?? voice.id;
            const key = `${part.id}:${measureIndex}:${voiceNumber}:${beam.number}`;
            const records = groups.get(key) ?? [];
            records.push({ staffIndex, measureIndex, event, voiceId: voice.id });
            groups.set(key, records);
          }
        }
      }
    }
  }
  const beams: BeamGeometry[] = [];
  const stems = new Map<string, Map<string, StemGeometry>>();
  const beamedEvents = new Set<string>();
  for (const [key, records] of groups) {
    const staffIds = new Set(records.map((item) => item.staffIndex));
    if (staffIds.size < 2) continue;
    records.sort((left, right) => eventOnset(left.event) - eventOnset(right.event) || left.staffIndex - right.staffIndex);
    const heads = records.map((record) => {
      const geometry = staves[record.staffIndex]?.measures[record.measureIndex];
      const head = geometry?.voices.flatMap((voice) => voice.noteheads).find((item) => item.eventId === record.event.id);
      return { ...record, head };
    }).filter((item): item is typeof item & { head: NoteheadGeometry } => item.head !== undefined);
    if (heads.length < 2) continue;
    const upper = Math.min(...heads.map((item) => item.staffIndex));
    const lower = Math.max(...heads.map((item) => item.staffIndex));
    const upperBottom = staves[upper]?.measures[heads[0]?.measureIndex ?? 0]?.staff.bottom ?? 0;
    const lowerTop = staves[lower]?.measures[heads[0]?.measureIndex ?? 0]?.staff.top ?? upperBottom + staffSpace;
    const beamY = (upperBottom + lowerTop) / 2;
    const thickness = staffSpace * 0.35;
    const first = heads[0];
    const last = heads[heads.length - 1];
    if (first === undefined || last === undefined) continue;
    const polygon = [
      { x: first.head.center.x, y: beamY - thickness / 2 },
      { x: last.head.center.x, y: beamY - thickness / 2 },
      { x: last.head.center.x, y: beamY + thickness / 2 },
      { x: first.head.center.x, y: beamY + thickness / 2 },
    ];
    const sourceId = `${heads[0]?.event.id ?? "event"}-cross-staff-beam-${key.split(":")[2]}`;
    beams.push({ kind: "beam", sourceId, eventIds: heads.map((item) => item.event.id), direction: "down", polygon, bounds: boundsOfPoints(polygon) });
    for (const item of heads) {
      const direction = item.staffIndex === upper ? "down" : "up";
      const x = item.head.center.x;
      const start = direction === "down"
        ? { x, y: item.head.bounds.y + item.head.bounds.height }
        : { x, y: item.head.bounds.y };
      const stem: StemGeometry = {
        kind: "stem", sourceId: item.event.id, eventId: item.event.id, pitchIndex: 0, direction,
        start, end: { x, y: beamY },
        bounds: { x, y: Math.min(start.y, beamY), width: 0.12 * staffSpace, height: Math.abs(start.y - beamY) },
      };
      const bucketKey = `${item.staffIndex}:${item.measureIndex}`;
      const bucket = stems.get(bucketKey) ?? new Map<string, StemGeometry>();
      bucket.set(`${item.event.id}:0`, stem);
      stems.set(bucketKey, bucket);
      beamedEvents.add(`${item.staffIndex}:${item.measureIndex}:${item.event.id}`);
    }
  }
  return { beams, stems, beamedEvents };
}

function eventOnset(event: ScoreEvent): number {
  return event.onsetPosition === undefined ? (event.onset ?? 0) : timingPositionValue(event.onsetPosition);
}

function boundsOfPoints(points: readonly { readonly x: number; readonly y: number }[]): Rect {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
}

interface BeamCandidate {
  readonly event: NoteEvent | ChordEvent;
  readonly onset: number;
  readonly heads: readonly NoteheadGeometry[];
  readonly stem: StemGeometry;
  readonly representative: NoteheadGeometry;
  readonly effectiveValue: number;
}

function engraveVoice(voice: Voice, context: GeometryMeasureContext, voiceDirection?: "up" | "down"): VoiceGeometry {
  const noteheads: NoteheadGeometry[] = [];
  const stems: StemGeometry[] = [];
  const rests: RestGeometry[] = [];
  const accidentals: AccidentalGeometry[] = [];
  const dots: DotGeometry[] = [];
  const flags: FlagGeometry[] = [];
  const anchors: EventAnchor[] = [];
  const restRanges: Array<{ readonly left: number; readonly right: number }> = [];
  const beamInputs: Array<BeamCandidate | null> = [];
  let cursor = 0;

  for (const event of voice.events) {
    const onset = event.onsetPosition === undefined
      ? (event.onset ?? cursor)
      : timingPositionValue(event.onsetPosition);
    const resolvedEvent = { ...event, onset } as ScoreEvent;
    if (event.kind === "rest") {
      const rest = restGeometry(resolvedEvent as typeof event, context);
      rests.push(rest);
      anchors.push(eventAnchor(rest));
      restRanges.push({
        left: rest.bounds.x - context.staffSpace * 0.5,
        right: rest.bounds.x + rest.bounds.width + context.staffSpace * 0.5,
      });
      beamInputs.push(null);
    } else {
      const pitches = event.kind === "note" ? [event.pitch] : event.pitches;
      const eventHeads = pitches.map((pitch, pitchIndex) => makeNotehead(resolvedEvent as NoteEvent | ChordEvent, pitch, pitchIndex, context));
      noteheads.push(...eventHeads);
      const firstHead = eventHeads[0];
      if (firstHead !== undefined) anchors.push(eventAnchor(firstHead));

      if (firstHead === undefined) {
        beamInputs.push(null);
      } else {
        const direction = voiceDirection ?? (event.kind === "note"
          ? noteDirection(resolvedEvent as NoteEvent, context)
          : (firstHead.staffPosition < 4 ? "up" : "down"));
        const stemHead = eventHeads.reduce((chosen, head) => {
          if (direction === "up") return head.staffPosition > chosen.staffPosition ? head : chosen;
          return head.staffPosition < chosen.staffPosition ? head : chosen;
        }, firstHead);
        const stem = stemForNotehead(stemHead, direction, context.staffSpace);
        stems.push(stem);
        const eventAccidentals = eventHeads
          .map((head) => accidentalGeometry(head, context))
          .filter((item): item is AccidentalGeometry => item !== undefined);
        accidentals.push(...eventAccidentals);
        const dot = dotForEvent(resolvedEvent, firstHead, context);
        if (dot !== undefined) dots.push(dot);
        const effective = effectiveTimingDuration(event.duration, event.tuplet);
        const effectiveValue = timingPositionValue(effective);
        const flag = flagForDuration(stem, effective, context.staffSpace);
        if (flag !== undefined) flags.push(flag);
        beamInputs.push({ event, onset, heads: eventHeads, stem, representative: stemHead, effectiveValue });
      }
    }
    cursor = onset + timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet));
  }

  const beamGroups = groupBeamEvents(beamInputs, restRanges, context);
  const beams = beamGroups.flatMap((group) => {
    const beam = beamForHeads(
      group.map((candidate) => candidate.representative),
      group.map((candidate) => candidate.stem),
      `${voice.id}-beam-${group[0]?.event.id ?? "empty"}`,
      context.staffSpace,
    );
    return beam === undefined ? [] : [beam];
  });
  const beamedEvents = new Set(beams.flatMap((beam) => beam.eventIds));
  return {
    voiceId: voice.id,
    anchors,
    noteheads,
    stems,
    rests,
    accidentals,
    dots,
    flags: flags.filter((flag) => !beamedEvents.has(flag.eventId)),
    beams,
  };
}

function groupBeamEvents(
  inputs: readonly (BeamCandidate | null)[],
  restRanges: readonly { readonly left: number; readonly right: number }[],
  context: GeometryMeasureContext,
): BeamCandidate[][] {
  const result: BeamCandidate[][] = [];
  let current: BeamCandidate[] = [];
  const beatDuration = context.meter.beatUnit === 8 && context.meter.beats >= 6 && context.meter.beats % 3 === 0
    ? 3 / 8
    : 1 / context.meter.beatUnit;
  const flush = (): void => {
    if (current.length >= 2) result.push(current);
    current = [];
  };

  for (const input of inputs) {
    if (input === null || input.effectiveValue >= 1 / 4) {
      flush();
      continue;
    }
    const previous = current[current.length - 1];
    const eventX = input.representative.center.x;
    const previousX = previous?.representative.center.x ?? eventX;
    const crossesRest = previous !== undefined && restRanges.some(
      (range) => range.left < eventX && range.right > previousX,
    );
    const crossesBeat = previous !== undefined &&
      Math.floor((previous.onset + 1e-9) / beatDuration) !== Math.floor((input.onset + 1e-9) / beatDuration);
    const changesDirection = previous !== undefined && previous.stem.direction !== input.stem.direction;
    const tooFar = previous !== undefined && Math.abs(eventX - previousX) > context.staffSpace * 4;
    if (crossesRest || crossesBeat || changesDirection || tooFar) flush();
    current.push(input);
  }
  flush();
  return result;
}

interface SpanBucket {
  readonly ties: TieGeometry[];
  readonly slurs: SlurGeometry[];
}

interface SpanEventRecord {
  readonly measureIndex: number;
  readonly voiceId: string;
  readonly event: ScoreEvent;
  readonly heads: readonly NoteheadGeometry[];
}

function collectScoreSpans(
  sourceMeasures: readonly Measure[],
  geometries: readonly MeasureGeometry[],
  staffSpace: number,
  diagnostics: Diagnostic[],
): Map<number, SpanBucket> {
  const spans = new Map<number, SpanBucket>();
  const ensure = (index: number): SpanBucket => {
    let bucket = spans.get(index);
    if (bucket === undefined) {
      bucket = { ties: [], slurs: [] };
      spans.set(index, bucket);
    }
    return bucket;
  };
  const recordsByVoice = new Map<string, SpanEventRecord[]>();

  for (const [measureIndex, measure] of sourceMeasures.entries()) {
    const geometry = geometries[measureIndex];
    for (const voice of measure.voices) {
      const voiceGeometry = geometry?.voices.find((item) => item.voiceId === voice.id);
      if (voiceGeometry === undefined) continue;
      const records = recordsByVoice.get(voice.id) ?? [];
      for (const event of voice.events) {
        records.push({
          measureIndex,
          voiceId: voice.id,
          event,
          heads: voiceGeometry.noteheads.filter((head) => head.eventId === event.id),
        });
      }
      recordsByVoice.set(voice.id, records);
    }
  }

  for (const records of recordsByVoice.values()) {
    const matchedTieStarts = new Set<string>();
    const matchedTieStops = new Set<string>();
    const matchedSlurStarts = new Set<string>();
    const matchedSlurStops = new Set<string>();

    for (let index = 0; index < records.length - 1; index += 1) {
      const from = records[index];
      const to = records[index + 1];
      if (from === undefined || to === undefined || !adjacentEvents(from, to)) continue;
      if (!isPitchedEvent(from.event) || !isPitchedEvent(to.event)) continue;
      const fromEvent = from.event;
      const toEvent = to.event;

      for (const fromHead of from.heads) {
        if (!eventTieFlag(fromEvent, fromHead.pitchIndex, "tieStart")) continue;
        const target = to.heads.find((head) =>
          !matchedTieStops.has(spanToneKey(to, head.pitchIndex)) &&
          samePitch(fromHead.pitch, head.pitch) &&
          eventTieFlag(toEvent, head.pitchIndex, "tieStop"),
        );
        if (target === undefined) continue;
        matchedTieStarts.add(spanToneKey(from, fromHead.pitchIndex));
        matchedTieStops.add(spanToneKey(to, target.pitchIndex));
        const sourceId = tieSourceId(from, fromHead, to, target);
        ensure(from.measureIndex).ties.push(tieBetween(fromHead, target, sourceId, staffSpace));
      }

      if (eventSlurFlag(fromEvent, "slurStart") && eventSlurFlag(toEvent, "slurStop")) {
        const fromHead = from.heads[0];
        const toHead = to.heads[0];
        if (fromHead !== undefined && toHead !== undefined) {
          const keyFrom = spanEventKey(from);
          const keyTo = spanEventKey(to);
          matchedSlurStarts.add(keyFrom);
          matchedSlurStops.add(keyTo);
          ensure(from.measureIndex).slurs.push(
            slurBetween(fromHead, toHead, `${from.event.id}-slur-${to.event.id}`, staffSpace),
          );
        }
      }
    }

    for (const record of records) {
      if (isPitchedEvent(record.event)) {
        for (const head of record.heads) {
          if (eventTieFlag(record.event, head.pitchIndex, "tieStart") && !matchedTieStarts.has(spanToneKey(record, head.pitchIndex))) {
            diagnostics.push({
              severity: "warning",
              code: "GEOMETRY_UNMATCHED_TIE",
              message: `Tie start on event ${record.event.id} pitch ${head.pitchIndex} has no adjacent matching stop`,
            });
          }
          if (eventTieFlag(record.event, head.pitchIndex, "tieStop") && !matchedTieStops.has(spanToneKey(record, head.pitchIndex))) {
            diagnostics.push({
              severity: "warning",
              code: "GEOMETRY_UNMATCHED_TIE_STOP",
              message: `Tie stop on event ${record.event.id} pitch ${head.pitchIndex} has no adjacent matching start`,
            });
          }
        }
      }
      if (eventSlurFlag(record.event, "slurStart") && !matchedSlurStarts.has(spanEventKey(record))) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_UNMATCHED_SLUR", message: `Slur start on event ${record.event.id} has no adjacent stop` });
      }
      if (eventSlurFlag(record.event, "slurStop") && !matchedSlurStops.has(spanEventKey(record))) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_UNMATCHED_SLUR_STOP", message: `Slur stop on event ${record.event.id} has no adjacent start` });
      }
    }
  }
  return spans;
}

function adjacentEvents(from: SpanEventRecord, to: SpanEventRecord): boolean {
  return to.measureIndex === from.measureIndex || to.measureIndex === from.measureIndex + 1;
}

function isPitchedEvent(event: ScoreEvent): event is NoteEvent | ChordEvent {
  return event.kind === "note" || event.kind === "chord";
}

function eventTieFlag(event: NoteEvent | ChordEvent, pitchIndex: number, kind: "tieStart" | "tieStop"): boolean {
  if (event.kind === "note") return pitchIndex === 0 && event[kind] === true;
  return event.pitchTies?.[pitchIndex]?.[kind] === true;
}

function eventSlurFlag(event: ScoreEvent, kind: "slurStart" | "slurStop"): boolean {
  return event.kind !== "rest" && event[kind] === true;
}

function samePitch(left: NoteheadGeometry["pitch"], right: NoteheadGeometry["pitch"]): boolean {
  return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
}

function spanToneKey(record: SpanEventRecord, pitchIndex: number): string {
  return `${spanEventKey(record)}:${pitchIndex}`;
}

function spanEventKey(record: SpanEventRecord): string {
  return `${record.measureIndex}:${record.voiceId}:${record.event.id}`;
}

function tieSourceId(fromRecord: SpanEventRecord, from: NoteheadGeometry, toRecord: SpanEventRecord, to: NoteheadGeometry): string {
  if (fromRecord.event.kind === "note" && toRecord.event.kind === "note") {
    return `${fromRecord.event.id}-tie-${toRecord.event.id}`;
  }
  return `${fromRecord.event.id}-pitch-${from.pitchIndex}-tie-${toRecord.event.id}-pitch-${to.pitchIndex}`;
}

function collectMarks(measure: Measure, voices: readonly VoiceGeometry[], context: GeometryMeasureContext): MarkGeometry[] {
  const anchorByEvent = new Map(voices.flatMap((voice) => voice.anchors.map((anchor) => [anchor.eventId, anchor] as const)));
  const firstX = voices[0]?.anchors[0]?.x ?? context.originX + context.staffSpace * 2;
  const verses = [...new Set(measure.voices.flatMap((voice) => voice.events.flatMap((event) =>
    event.kind === "rest" ? [] : (event.lyricSyllables ?? []).map((lyric) => lyric.verse),
  )))].sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  const marks = (measure.directions ?? []).map((direction) => directionMark(direction, firstX, context));
  for (const symbol of measure.chordSymbols ?? []) {
    const onset = symbol.onsetPosition.numerator / symbol.onsetPosition.denominator;
    const measureDuration = context.meter.beats / context.meter.beatUnit;
    const x = context.originX + context.staffSpace * 2 + Math.max(0, Math.min(1, onset / measureDuration)) * (context.width - context.staffSpace * 4);
    const rootAlter = symbol.root.alter === 0 ? "" : symbol.root.alter === 1 ? "♯" : symbol.root.alter === -1 ? "♭" : symbol.root.alter > 0 ? `+${symbol.root.alter}` : String(symbol.root.alter);
    const alterations = (symbol.alterations ?? []).map((item) => `${item.alter < 0 ? "♭" : item.alter > 0 ? "♯" : ""}${item.degree}`).join("");
    const bass = symbol.bass === undefined ? "" : `/${symbol.bass.step}${symbol.bass.alter === 1 ? "♯" : symbol.bass.alter === -1 ? "♭" : ""}`;
    const value = `${symbol.root.step}${rootAlter}${symbol.quality}${alterations}${bass}`;
    marks.push({ ...textMark(symbol.id, value, x, context, false), kind: "chord-symbol" });
  }
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      if (event.kind !== "note" && event.kind !== "chord") continue;
      const anchorX = anchorByEvent.get(event.id)?.x ?? firstX;
      if ((event.lyricSyllables?.length ?? 0) > 0) {
        for (const [index, lyric] of (event.lyricSyllables ?? []).entries()) {
          const separator = lyric.syllabic === "begin" || lyric.syllabic === "middle" ? "-" : "";
          const elision = lyric.elision ?? "";
          const extender = lyric.extend === "start" || lyric.extend === "continue" ? " ‾" : "";
          const mark = lyricMark(`${event.id}-lyric-${lyric.verse}-${index + 1}`, `${lyric.text}${separator}${elision}${extender}`, anchorX, context, lyric.verse, Math.max(0, verses.indexOf(lyric.verse)));
          marks.push({ ...mark, eventId: event.id });
        }
      } else {
        for (const [index, lyric] of (event.lyrics ?? []).entries()) {
          const mark = lyricMark(`${event.id}-lyric-${index + 1}`, lyric, anchorX, context);
          marks.push({ ...mark, eventId: event.id });
        }
      }
      if (event.text !== undefined && event.text.length > 0) {
        const mark = textMark(`${event.id}-text`, event.text, anchorX, context, false);
        marks.push({ ...mark, eventId: event.id });
      }
      for (const [index, articulation] of (event.articulations ?? []).entries()) {
        marks.push(articulationMark(`${event.id}-articulation-${index + 1}`, event.id, articulation, anchorX, index, context));
      }
    }
  }
  return marks;
}

function detectCollisions(voices: readonly VoiceGeometry[], marks: readonly MarkGeometry[], diagnostics: Diagnostic[]): void {
  const items: Array<{ readonly sourceId: string; readonly eventId?: string; readonly bounds: Rect }> = voices.flatMap((voice) => [
    ...voice.noteheads.map((item) => ({ sourceId: item.eventId, eventId: item.eventId, bounds: item.bounds })),
    ...voice.rests.map((item) => ({ sourceId: item.eventId, eventId: item.eventId, bounds: item.bounds })),
    ...voice.accidentals.map((item) => ({ sourceId: `${item.eventId}-accidental-${item.pitchIndex}`, eventId: item.eventId, bounds: item.bounds })),
  ]);
  items.push(...marks.map((mark) => ({ sourceId: mark.sourceId, ...(mark.eventId !== undefined ? { eventId: mark.eventId } : {}), bounds: mark.bounds })));

  const xCandidates = projectionOverlapPairs(items, "x");
  const yCandidates = projectionOverlapPairs(items, "y");
  const axis = xCandidates <= yCandidates ? "x" : "y";
  const start = (item: { readonly bounds: Rect }): number => axis === "x" ? item.bounds.x : item.bounds.y;
  const end = (item: { readonly bounds: Rect }): number => axis === "x"
    ? item.bounds.x + item.bounds.width
    : item.bounds.y + item.bounds.height;
  const candidates = items.map((item, index) => ({ item, index })).sort((left, right) =>
    start(left.item) - start(right.item) || end(left.item) - end(right.item) || left.index - right.index,
  );
  const emitted = new Set<string>();
  let collisionCount = 0;
  for (let leftIndex = 0; leftIndex < candidates.length; leftIndex += 1) {
    const left = candidates[leftIndex]?.item;
    if (left === undefined) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < candidates.length; rightIndex += 1) {
      const right = candidates[rightIndex]?.item;
      if (right === undefined || start(right) >= end(left)) break;
      if (left.sourceId === right.sourceId || (left.eventId !== undefined && left.eventId === right.eventId)) continue;
      if (!rectanglesOverlap(left.bounds, right.bounds)) continue;
      const pair = [left.sourceId, right.sourceId].sort().join("|");
      if (emitted.has(pair)) continue;
      emitted.add(pair);
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_COLLISION",
        message: `Geometry for ${left.sourceId} and ${right.sourceId} overlaps`,
      });
      collisionCount += 1;
      if (collisionCount >= MAX_COLLISION_DIAGNOSTICS_PER_MEASURE) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_COLLISIONS_TRUNCATED", message: `Additional geometry collisions were omitted after ${MAX_COLLISION_DIAGNOSTICS_PER_MEASURE} warnings in one measure` });
        return;
      }
    }
  }
}

function projectionOverlapPairs(items: readonly { readonly bounds: Rect }[], axis: "x" | "y"): number {
  const edges = items.flatMap(({ bounds }) => {
    const start = axis === "x" ? bounds.x : bounds.y;
    const end = axis === "x" ? bounds.x + bounds.width : bounds.y + bounds.height;
    return [{ position: start, isStart: true }, { position: end, isStart: false }];
  }).sort((left, right) => left.position - right.position || Number(left.isStart) - Number(right.isStart));
  let active = 0;
  let pairs = 0;
  for (const edge of edges) {
    if (edge.isStart) {
      pairs += active;
      active += 1;
    } else active -= 1;
  }
  return pairs;
}

function createBoundedGeometryDiagnostics(): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  let truncated = false;
  Object.defineProperty(diagnostics, "push", {
    configurable: false,
    enumerable: false,
    writable: false,
    value: (...items: Diagnostic[]): number => {
      for (const item of items) {
        if (diagnostics.length < MAX_GEOMETRY_DIAGNOSTICS - 1) Array.prototype.push.call(diagnostics, item);
        else if (!truncated) {
          truncated = true;
          Array.prototype.push.call(diagnostics, { severity: "warning", code: "GEOMETRY_DIAGNOSTICS_TRUNCATED", message: `Additional geometry diagnostics were omitted after ${MAX_GEOMETRY_DIAGNOSTICS - 1} entries` });
          break;
        }
      }
      return diagnostics.length;
    },
  });
  return diagnostics;
}

function rectanglesOverlap(left: Rect, right: Rect): boolean {
  return left.x < right.x + right.width && left.x + left.width > right.x && left.y < right.y + right.height && left.y + left.height > right.y;
}

function unionBounds(bounds: readonly Rect[]): Rect {
  if (bounds.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const minX = Math.min(...bounds.map((item) => item.x));
  const minY = Math.min(...bounds.map((item) => item.y));
  const maxX = Math.max(...bounds.map((item) => item.x + item.width));
  const maxY = Math.max(...bounds.map((item) => item.y + item.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
