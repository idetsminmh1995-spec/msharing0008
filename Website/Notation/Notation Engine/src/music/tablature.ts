import type { Diagnostic } from "../diagnostics.js";
import type { ChordEvent, NoteEvent, ScoreDocument, ScoreEvent, Staff, TablaturePosition } from "../document/model.js";
import { effectiveTimingDuration, timingPositionValue, type Pitch } from "./primitives.js";

export interface TablatureLinkResult {
  readonly document: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

export interface TablatureGeometryOptions {
  readonly measureWidth?: number;
  readonly stringSpacing?: number;
  readonly originX?: number;
  readonly originY?: number;
}

export interface TablatureNoteGeometry {
  readonly sourceId: string;
  readonly eventId: string;
  readonly string: number;
  readonly fret: number;
  readonly techniques: readonly string[];
  readonly linkedEventId?: string;
  readonly center: Readonly<{ readonly x: number; readonly y: number }>;
  readonly bounds: Readonly<{ readonly x: number; readonly y: number; readonly width: number; readonly height: number }>;
}

export interface TablatureMeasureGeometry {
  readonly sourceId: string;
  readonly x: number;
  readonly width: number;
  readonly notes: readonly TablatureNoteGeometry[];
}

export interface TablatureStaffGeometry {
  readonly staffId: string;
  readonly stringCount: number;
  readonly lineY: readonly number[];
  readonly measures: readonly TablatureMeasureGeometry[];
}

export interface TablatureGeometryResult {
  readonly geometry: readonly TablatureStaffGeometry[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface TablatureSvgResult {
  readonly svg: string;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULTS = { measureWidth: 180, stringSpacing: 10, originX: 0, originY: 0 } as const;

/** Link each tab position to the deterministic same-onset, same-duration, same-pitch standard event. */
export function linkTablature(document: ScoreDocument): TablatureLinkResult {
  const diagnostics: Diagnostic[] = [];
  const parts = document.parts.map((part) => {
    const standardStaves = part.staves.filter((staff) => staff.notationKind !== "tablature");
    const standardEvents = standardStaves.flatMap((staff) => staff.measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events.filter(isPitchedEvent).map((event) => ({ event })))));
    const staves = part.staves.map((staff) => staff.notationKind !== "tablature" ? staff : linkTabStaff(staff, standardEvents, diagnostics));
    return { ...part, staves };
  });
  return { document: { ...document, parts }, diagnostics };
}

function linkTabStaff(staff: Staff, standardEvents: readonly PitchedEventRef[], diagnostics: Diagnostic[]): Staff {
  const measures = staff.measures.map((measure) => ({
    ...measure,
    voices: measure.voices.map((voice) => ({
      ...voice,
      events: voice.events.map((event) => {
        if (event.kind === "note" && event.tablature !== undefined) {
          const match = findMatch(event.pitch, event, standardEvents);
          return { ...event, tablature: linkedPosition(event.tablature, match, event.id, diagnostics) } satisfies NoteEvent;
        }
        if (event.kind === "chord" && event.tablaturePositions !== undefined) {
          const positions = event.tablaturePositions.map((position, index) => {
            const pitch = event.pitches[index];
            const match = pitch === undefined ? undefined : findMatch(pitch, event, standardEvents);
            return linkedPosition(position, match, event.id, diagnostics);
          });
          return { ...event, tablaturePositions: positions } satisfies ChordEvent;
        }
        return event;
      }),
    })),
  }));
  return { ...staff, measures };
}

interface PitchedEventRef { readonly event: NoteEvent | ChordEvent; readonly staffId?: string }
type PitchedEvent = NoteEvent | ChordEvent;

function isPitchedEvent(event: ScoreEvent): event is PitchedEvent {
  return event.kind === "note" || event.kind === "chord";
}

function findMatch(pitch: Pitch, tabEvent: PitchedEvent, standardEvents: readonly PitchedEventRef[]): string | undefined {
  const tabOnset = tabEvent.onsetPosition === undefined ? tabEvent.onset ?? 0 : timingPositionValue(tabEvent.onsetPosition);
  const tabDuration = timingPositionValue(effectiveTimingDuration(tabEvent.duration, tabEvent.tuplet));
  return standardEvents.find(({ event }) => {
    const onset = event.onsetPosition === undefined ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
    const duration = timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet));
    if (Math.abs(onset - tabOnset) > 1e-9 || Math.abs(duration - tabDuration) > 1e-9) return false;
    return event.kind === "note" ? samePitch(event.pitch, pitch) : event.pitches.some((candidate) => samePitch(candidate, pitch));
  })?.event.id;
}

function samePitch(left: Pitch, right: Pitch): boolean {
  return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
}

function linkedPosition(position: TablaturePosition, match: string | undefined, eventId: string, diagnostics: Diagnostic[]): TablaturePosition {
  if (match === undefined) {
    diagnostics.push({ severity: "warning", code: "TAB_UNLINKED_EVENT", message: `Tablature event ${eventId} has no matching standard-notation event` });
    return position;
  }
  return { ...position, linkedEventId: match };
}

export function layoutTablature(document: ScoreDocument, options: TablatureGeometryOptions = {}): TablatureGeometryResult {
  const resolved = { ...DEFAULTS, ...options };
  const diagnostics: Diagnostic[] = [];
  const geometry: TablatureStaffGeometry[] = [];
  let staffOriginY = resolved.originY;
  for (const part of document.parts) for (const staff of part.staves) {
    if (staff.notationKind !== "tablature") continue;
    const stringCount = staff.tuning?.length ?? 6;
    const lineY = Array.from({ length: stringCount }, (_, index) => staffOriginY + index * resolved.stringSpacing);
    const measures = staff.measures.map((measure, measureIndex) => {
      const x = resolved.originX + measureIndex * resolved.measureWidth;
      const notes = measure.voices.flatMap((voice) => voice.events.flatMap((event) => tabNotes(event, x, resolved.measureWidth, measure.meter.beats / measure.meter.beatUnit, resolved.stringSpacing, lineY, diagnostics)));
      return { sourceId: measure.id, x, width: resolved.measureWidth, notes };
    });
    geometry.push({ staffId: staff.id, stringCount, lineY, measures });
    staffOriginY += Math.max(1, stringCount - 1) * resolved.stringSpacing + resolved.stringSpacing * 4;
  }
  return { geometry, diagnostics };
}

function tabNotes(event: ScoreEvent, x: number, width: number, measureWholeNotes: number, spacing: number, lineY: readonly number[], diagnostics: Diagnostic[]): TablatureNoteGeometry[] {
  if (event.kind !== "note" && event.kind !== "chord") return [];
  const positions = event.kind === "note" ? (event.tablature === undefined ? [] : [event.tablature]) : event.tablaturePositions ?? [];
  const onset = event.onsetPosition === undefined ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
  const centerX = x + spacing * 2 + Math.max(0, Math.min(1, onset / measureWholeNotes)) * (width - spacing * 4);
  return positions.flatMap((position, index) => {
    const y = lineY[position.string - 1];
    if (y === undefined) {
      diagnostics.push({ severity: "error", code: "TAB_STRING_OUT_OF_GEOMETRY", message: `Tablature event ${event.id} string ${position.string} has no geometry line` });
      return [];
    }
    const bounds = { x: centerX - spacing * 0.55, y: y - spacing * 0.7, width: spacing * 1.1, height: spacing * 1.4 };
    return [{ sourceId: `${event.id}-tab-${index + 1}`, eventId: event.id, string: position.string, fret: position.fret, techniques: position.techniques ?? [], ...(position.linkedEventId === undefined ? {} : { linkedEventId: position.linkedEventId }), center: { x: centerX, y }, bounds }];
  });
}

export function renderTablatureSvg(geometry: readonly TablatureStaffGeometry[], title = "M Sharing tablature"): TablatureSvgResult {
  const body: string[] = [`<title id="tablature-title">${escapeXml(title)}</title>`, `<g id="tablature-score" data-kind="tablature">`];
  for (const staff of geometry) {
    body.push(`<g id="tab-staff-${escapeXml(staff.staffId)}" data-kind="tablature-staff" data-string-count="${staff.stringCount}">`);
    const lastMeasure = staff.measures[staff.measures.length - 1];
    for (const [index, y] of staff.lineY.entries()) body.push(`<line data-kind="tablature-string" data-string="${index + 1}" x1="0" y1="${format(y)}" x2="${format((lastMeasure?.x ?? 0) + (lastMeasure?.width ?? 0))}" y2="${format(y)}" stroke="currentColor"/>`);
    for (const measure of staff.measures) for (const note of measure.notes) body.push(`<text data-kind="tablature-fret" data-source-id="${escapeXml(note.sourceId)}" data-linked-event-id="${escapeXml(note.linkedEventId ?? "")}" data-techniques="${escapeXml(note.techniques.join(","))}" x="${format(note.center.x)}" y="${format(note.center.y)}" text-anchor="middle" dominant-baseline="middle">${note.fret}</text>`);
    body.push("</g>");
  }
  body.push("</g>");
  const width = Math.max(1, ...geometry.flatMap((staff) => staff.measures.map((measure) => measure.x + measure.width)));
  const height = Math.max(1, ...geometry.flatMap((staff) => staff.lineY.map((line) => line + 20)));
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="tablature-title" width="${format(width)}" height="${format(height)}" viewBox="0 0 ${format(width)} ${format(height)}">${body.join("")}</svg>`, diagnostics: [] };
}

function format(value: number): string { return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, ""); }
function escapeXml(value: string): string { return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;"); }
