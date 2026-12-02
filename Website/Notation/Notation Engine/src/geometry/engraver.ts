import type { Diagnostic } from "../diagnostics.js";
import type { Measure, ScoreDocument, Voice } from "../document/model.js";
import { effectiveTimingDuration, timingPositionValue } from "../music/primitives.js";
import { accidentalGeometry, eventAnchor, notehead as makeNotehead, restGeometry, staffGeometry, stemForNotehead, type AccidentalGeometry, type EventAnchor, type GeometryBase, type GeometryMeasureContext, type NoteheadGeometry, type Rect, type RestGeometry, type StaffGeometry, type StemGeometry } from "./primitives.js";
import { beamForHeads, directionMark, dotForEvent, eventXForMark, flagForStem, lyricMark, noteDirection, textMark, tieBetween, type BeamGeometry, type DotGeometry, type FlagGeometry, type MarkGeometry, type TieGeometry } from "./marks.js";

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

export function engraveScore(document: ScoreDocument, options: GeometryOptions = {}): GeometryResult {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics: Diagnostic[] = [];
  const staves: StaffLayoutGeometry[] = [];
  let staffOffsetY = resolved.originY;
  let maxRight = resolved.originX;
  for (const part of document.parts) {
    for (const staff of part.staves) {
      const measures: MeasureGeometry[] = [];
      let measureX = resolved.originX;
      for (const measure of staff.measures) {
        const result = engraveMeasure(measure, { ...resolved, originX: measureX, originY: staffOffsetY }, diagnostics);
        measures.push(result);
        measureX += resolved.measureWidth;
        maxRight = Math.max(maxRight, measureX);
      }
      const staffHeight = resolved.staffSpace * 9;
      staves.push({ staffId: staff.id, measures, bounds: { x: resolved.originX, y: staffOffsetY - resolved.staffSpace * 3, width: Math.max(0, measureX - resolved.originX), height: staffHeight } });
      staffOffsetY += staffHeight;
    }
  }
  const top = resolved.originY - resolved.staffSpace * 3;
  return { geometry: { kind: "score-geometry", staves, bounds: { x: resolved.originX, y: top, width: maxRight - resolved.originX, height: Math.max(0, staffOffsetY - top) } }, diagnostics };
}

export function engraveMeasure(measure: Measure, options: GeometryOptions & { readonly originX: number; readonly originY: number }, diagnostics: Diagnostic[] = []): MeasureGeometry {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const context: GeometryMeasureContext = { originX: resolved.originX, originY: resolved.originY, width: resolved.measureWidth, staffSpace: resolved.staffSpace, clef: measure.clef, meter: measure.meter };
  const staff = staffGeometry(context, measure.id);
  const voices = measure.voices.map((voice) => engraveVoice(voice, context));
  const ties = collectTies(measure.voices, voices, context, diagnostics);
  const marks = collectMarks(measure, voices, context);
  const allGeometry: GeometryBase[] = [staff, ...voices.flatMap((voice) => [...voice.noteheads, ...voice.stems, ...voice.rests, ...voice.accidentals, ...voice.dots, ...voice.flags, ...voice.beams]), ...ties, ...marks];
  const bounds = unionBounds(allGeometry.map((item) => item.bounds));
  detectCollisions(voices, diagnostics);
  if (bounds.x < context.originX || bounds.x + bounds.width > context.originX + context.width) {
    diagnostics.push({ severity: "warning", code: "GEOMETRY_MEASURE_OVERFLOW", message: `Measure ${measure.id} geometry extends beyond its allocated width` });
  }
  return { kind: "measure", sourceId: measure.id, bounds, staff, voices, ties, marks };
}

function engraveVoice(voice: Voice, context: GeometryMeasureContext): VoiceGeometry {
  const noteheads: NoteheadGeometry[] = [];
  const stems: StemGeometry[] = [];
  const rests: RestGeometry[] = [];
  const accidentals: AccidentalGeometry[] = [];
  const dots: DotGeometry[] = [];
  const flags: FlagGeometry[] = [];
  const anchors: EventAnchor[] = [];
  let cursor = 0;
  const restRanges: Array<{ readonly left: number; readonly right: number }> = [];
  for (const event of voice.events) {
    const onset = event.onset ?? cursor;
    if (event.kind === "rest") {
      const rest = restGeometry({ ...event, onset }, context);
      rests.push(rest);
      anchors.push(eventAnchor(rest));
      restRanges.push({ left: rest.bounds.x - context.staffSpace * 0.5, right: rest.bounds.x + rest.bounds.width + context.staffSpace * 0.5 });
    } else {
      const pitches = event.kind === "note" ? [event.pitch] : event.pitches;
      const eventHeads = pitches.map((pitch, pitchIndex) => makeNotehead({ ...event, onset }, pitch, pitchIndex, context));
      noteheads.push(...eventHeads);
      anchors.push(eventAnchor(eventHeads[0] as NoteheadGeometry));
      const direction = event.kind === "note" ? noteDirection({ ...event, onset }, context) : ((eventHeads[0]?.staffPosition ?? 0) < 4 ? "up" : "down");
      const eventStems = eventHeads.map((head) => stemForNotehead(head, direction, context.staffSpace));
      stems.push(...eventStems);
      accidentals.push(...eventHeads.map((head) => accidentalGeometry(head, context)).filter((item): item is AccidentalGeometry => item !== undefined));
      const dot = dotForEvent({ ...event, onset }, eventHeads[0], context);
      if (dot !== undefined) dots.push(dot);
      if (eventHeads.length === 1) {
        const flag = flagForStem(eventStems[0] as StemGeometry, event.duration.denominator, context.staffSpace);
        if (flag !== undefined) flags.push(flag);
      }
    }
    cursor = onset + timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet));
  }
  const headGroups = groupShortHeads(noteheads, stems, context.staffSpace, restRanges);
  const beams = headGroups.flatMap(({ heads, groupStems }) => {
    const beam = beamForHeads(heads, groupStems, `${voice.id}-beam-${heads[0]?.eventId ?? "empty"}`, context.staffSpace);
    return beam === undefined ? [] : [beam];
  });
  const beamedEvents = new Set(beams.flatMap((beam) => beam.eventIds));
  return { voiceId: voice.id, anchors, noteheads, stems, rests, accidentals, dots, flags: flags.filter((flag) => !beamedEvents.has(flag.eventId)), beams };
}

function groupShortHeads(noteheads: readonly NoteheadGeometry[], stems: readonly StemGeometry[], staffSpace: number, restRanges: readonly { readonly left: number; readonly right: number }[]): Array<{ readonly heads: NoteheadGeometry[]; readonly groupStems: StemGeometry[] }> {
  const result: Array<{ heads: NoteheadGeometry[]; groupStems: StemGeometry[] }> = [];
  const sorted = [...noteheads].sort((left, right) => left.center.x - right.center.x);
  let currentHeads: NoteheadGeometry[] = [];
  for (const head of sorted) {
    const stem = stems.find((item) => item.eventId === head.eventId && item.pitchIndex === head.pitchIndex);
    if (stem === undefined) continue;
    const short = head.filled;
    if (!short) {
      if (currentHeads.length >= 2) result.push({ heads: currentHeads, groupStems: currentHeads.map((item) => stems.find((stemItem) => stemItem.eventId === item.eventId && stemItem.pitchIndex === item.pitchIndex)).filter((item): item is StemGeometry => item !== undefined) });
      currentHeads = [];
      continue;
    }
    const previous = currentHeads[currentHeads.length - 1];
    const crossesRest = previous !== undefined && restRanges.some((range) => range.left < head.center.x && range.right > previous.center.x);
    if (currentHeads.length > 0 && (Math.abs(head.center.x - (previous?.center.x ?? head.center.x)) > staffSpace * 4 || crossesRest)) {
      if (currentHeads.length >= 2) result.push({ heads: currentHeads, groupStems: currentHeads.map((item) => stems.find((stemItem) => stemItem.eventId === item.eventId && stemItem.pitchIndex === item.pitchIndex)).filter((item): item is StemGeometry => item !== undefined) });
      currentHeads = [];
    }
    currentHeads.push(head);
  }
  if (currentHeads.length >= 2) result.push({ heads: currentHeads, groupStems: currentHeads.map((item) => stems.find((stemItem) => stemItem.eventId === item.eventId && stemItem.pitchIndex === item.pitchIndex)).filter((item): item is StemGeometry => item !== undefined) });
  return result;
}

function collectTies(sourceVoices: readonly Voice[], voices: readonly VoiceGeometry[], context: GeometryMeasureContext, diagnostics: Diagnostic[]): TieGeometry[] {
  const ties: TieGeometry[] = [];
  for (const [voiceIndex, voice] of voices.entries()) {
    const sourceVoice = sourceVoices[voiceIndex];
    if (sourceVoice === undefined) continue;
    for (let index = 0; index < voice.noteheads.length - 1; index += 1) {
      const from = voice.noteheads[index];
      const to = voice.noteheads[index + 1];
      if (from === undefined || to === undefined || from.pitch.step !== to.pitch.step || from.pitch.octave !== to.pitch.octave) continue;
      const fromEvent = voiceEventTieFlag(sourceVoice, from.eventId, "start");
      const toEvent = voiceEventTieFlag(sourceVoice, to.eventId, "stop");
      if (fromEvent && toEvent) ties.push(tieBetween(from, to, `${from.eventId}-tie-${to.eventId}`, context.staffSpace));
    }
  }
  for (const [voiceIndex, voice] of voices.entries()) {
    const sourceVoice = sourceVoices[voiceIndex];
    if (sourceVoice === undefined) continue;
    for (const head of voice.noteheads) {
      if (voiceEventTieFlag(sourceVoice, head.eventId, "start") && !ties.some((tie) => tie.fromEventId === head.eventId)) diagnostics.push({ severity: "warning", code: "GEOMETRY_UNMATCHED_TIE", message: `Tie start on event ${head.eventId} has no matching stop in the measure` });
    }
  }
  return ties;
}

function voiceEventTieFlag(voice: Voice, eventId: string, kind: "start" | "stop"): boolean {
  const event = voice.events.find((item) => item.id === eventId);
  if (event === undefined) return false;
  if (event.kind === "note") return kind === "start" ? event.tieStart === true : event.tieStop === true;
  if (event.kind === "chord") return (event.pitchTies ?? []).some((ties) => kind === "start" ? ties.tieStart === true : ties.tieStop === true);
  return false;
}

function collectMarks(measure: Measure, voices: readonly VoiceGeometry[], context: GeometryMeasureContext): MarkGeometry[] {
  const firstX = voices[0]?.anchors[0]?.x ?? context.originX + context.staffSpace * 2;
  const marks = (measure.directions ?? []).map((direction) => directionMark(direction, firstX, context));
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      const x = eventXForMark(event, context);
      if (event.kind === "note" || event.kind === "chord") {
        for (const lyric of event.lyrics ?? []) marks.push(lyricMark(`${event.id}-lyric-${marks.length + 1}`, lyric, x, context));
        if (event.text !== undefined && event.text.length > 0) marks.push(textMark(`${event.id}-text`, event.text, x, context, false));
      }
    }
  }
  return marks;
}

function detectCollisions(voices: readonly VoiceGeometry[], diagnostics: Diagnostic[]): void {
  const items = voices.flatMap((voice) => [
    ...voice.noteheads.map((item) => ({ voiceId: voice.voiceId, sourceId: item.eventId, bounds: item.bounds })),
    ...voice.rests.map((item) => ({ voiceId: voice.voiceId, sourceId: item.eventId, bounds: item.bounds })),
    ...voice.accidentals.map((item) => ({ voiceId: voice.voiceId, sourceId: item.eventId, bounds: item.bounds })),
  ]);
  for (let leftIndex = 0; leftIndex < items.length; leftIndex += 1) {
    const left = items[leftIndex];
    if (left === undefined) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < items.length; rightIndex += 1) {
      const right = items[rightIndex];
      if (right === undefined || left.voiceId === right.voiceId || left.sourceId === right.sourceId || !rectanglesOverlap(left.bounds, right.bounds)) continue;
      diagnostics.push({ severity: "warning", code: "GEOMETRY_COLLISION", message: `Events ${left.sourceId} and ${right.sourceId} overlap between voices` });
    }
  }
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
