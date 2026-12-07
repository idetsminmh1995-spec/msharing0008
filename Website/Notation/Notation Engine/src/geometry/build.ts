import type { Clef, Diagnostic, ScoreDocument, ScoreEvent } from "../model.js";
import { fractionToNumber } from "../fraction.js";
import { beamGeometry, type BeamSegment, type BeamStem } from "./beam.js";
import { tieGeometry, type CurveGeometry } from "./curve.js";
import {
  accidentalGeometry,
  dotGeometry,
  flagGeometry,
  ledgerLineGeometry,
  noteheadGeometry,
  restGeometry,
  stemGeometry,
  type AccidentalGeometry,
  type DotGeometry,
  type FlagGeometry,
  type LedgerLineGeometry,
  type GlyphPlacement,
  type NoteheadGeometry,
  type RestGeometry as RestGlyphGeometry,
  type StemGeometry,
} from "./note.js";
import {
  articulationGeometry,
  dynamicGeometry,
  ornamentGeometry,
  type ArticulationGeometry,
  type DynamicGeometry,
  type OrnamentGeometry,
} from "./marks.js";
import { lyricPlacement, type LyricPlacement } from "./lyrics.js";
import { clefPlacement, staffBottomLineY, staffLineYs, staffPositionForPitch, staffPositionForUnpitched, staffTopLineY } from "./staff.js";
import { requireGlyph } from "./glyphs.js";

export interface GeometryOptions {
  readonly measureWidth?: number;
  readonly measureWidths?: readonly number[];
  readonly measureOffsets?: readonly number[];
  readonly measureIndexes?: readonly number[];
  readonly staffOffset?: (partId: string, staffNumber: number, measureIndex: number) => number;
}

export interface NoteGeometry {
  readonly sourceId: string;
  readonly eventId: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly measureIndex: number;
  readonly x: number;
  readonly y: number;
  readonly notehead: NoteheadGeometry;
  readonly stem?: StemGeometry;
  readonly flag?: FlagGeometry;
  readonly dots: readonly DotGeometry[];
  readonly accidental?: AccidentalGeometry;
  readonly ledgerLines: readonly LedgerLineGeometry[];
}

export interface ClefGeometry extends GlyphPlacement {
  readonly staffNumber: number;
  readonly measureIndex: number;
}

export interface NotationRestGeometry extends RestGlyphGeometry {
  readonly sourceId: string;
  readonly eventId: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly measureIndex: number;
}

export type MarkGeometry = ArticulationGeometry | DynamicGeometry | OrnamentGeometry;

export interface NotationGeometry {
  readonly staffSpaces: { readonly topLineY: number; readonly bottomLineY: number; readonly lines: readonly number[] };
  readonly clefs: readonly ClefGeometry[];
  readonly notes: readonly NoteGeometry[];
  readonly rests: readonly NotationRestGeometry[];
  readonly beams: readonly BeamSegment[];
  readonly ties: readonly CurveGeometry[];
  readonly slurs: readonly CurveGeometry[];
  readonly marks: readonly MarkGeometry[];
  readonly lyrics: readonly LyricPlacement[];
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_MEASURE_WIDTH = 8;

function stemDirection(event: ScoreEvent, y: number): "up" | "down" {
  if (event.kind !== "rest" && event.stem === "up") return "up";
  if (event.kind !== "rest" && event.stem === "down") return "down";
  return y >= 0 ? "down" : "up";
}

function addMarksAndLyrics(
  event: ScoreEvent,
  notehead: NoteheadGeometry,
  x: number,
  staffOffset: number,
  marks: MarkGeometry[],
  lyrics: LyricPlacement[],
  diagnostics: Diagnostic[],
): void {
  if (event.kind === "rest") return;
  for (const articulation of event.articulations ?? []) {
    const result = articulationGeometry(articulation, notehead, "above");
    diagnostics.push(...result.diagnostics);
    if (result.articulation !== undefined) marks.push(result.articulation);
  }
  for (const ornament of event.ornaments ?? []) {
    const result = ornamentGeometry(ornament, notehead);
    diagnostics.push(...result.diagnostics);
    if (result.ornament !== undefined) marks.push(result.ornament);
  }
  for (const dynamic of event.dynamics ?? []) {
    const result = dynamicGeometry(dynamic.value, x, staffOffset - 4);
    diagnostics.push(...result.diagnostics);
    if (result.dynamic !== undefined) marks.push(result.dynamic);
  }
  for (const lyric of event.lyrics ?? []) {
    lyrics.push(lyricPlacement({ text: lyric.text, x, staffBottomY: staffOffset - 2, verse: Number(lyric.verse) || 1 }));
  }
}

export function buildNotationGeometry(score: ScoreDocument, options?: GeometryOptions): NotationGeometry {
  const measureWidth = options?.measureWidth ?? DEFAULT_MEASURE_WIDTH;
  const clefs: ClefGeometry[] = [];
  const notes: NoteGeometry[] = [];
  const rests: NotationRestGeometry[] = [];
  const beams: BeamSegment[] = [];
  const ties: CurveGeometry[] = [];
  const marks: MarkGeometry[] = [];
  const lyrics: LyricPlacement[] = [];
  const diagnostics: Diagnostic[] = [];
  const instruments = new Map(score.instruments.map((instrument) => [instrument.id, instrument]));

  for (const part of score.parts) {
    const instrument = part.instrumentId === undefined ? undefined : instruments.get(part.instrumentId);
    for (const staff of part.staves) {
      const lines = staff.lines ?? 5;
      let clef: Clef = instrument?.percussion === true ? { sign: "percussion" } : { sign: "G", line: 2 };
      for (let measureIndex = 0; measureIndex < staff.measures.length; measureIndex += 1) {
        if (options?.measureIndexes !== undefined && !options.measureIndexes.includes(measureIndex)) continue;
        const measure = staff.measures[measureIndex]!;
        if (measure.attributes?.clef !== undefined) clef = measure.attributes.clef;
        const width = options?.measureWidths?.[measureIndex] ?? measureWidth;
        const xBase = options?.measureOffsets?.[measureIndex] ?? measureIndex * width;
        const staffOffset = options?.staffOffset?.(part.id, staff.number, measureIndex) ?? 0;
        if (measureIndex === 0 || measure.attributes?.clef !== undefined) {
          const placement = clefPlacement(clef);
          const clefGlyph = requireGlyph(placement.glyphName);
          diagnostics.push(...clefGlyph.diagnostics);
          if (clefGlyph.glyph !== undefined) {
            clefs.push({
              glyphName: placement.glyphName,
              x: xBase - 2,
              y: placement.y + staffOffset,
              path: clefGlyph.glyph.path,
              advanceWidth: clefGlyph.glyph.advanceWidth,
              bBox: clefGlyph.glyph.bBox,
              ...(clefGlyph.glyph.anchors === undefined ? {} : { anchors: clefGlyph.glyph.anchors }),
              staffNumber: staff.number,
              measureIndex,
            });
          }
        }
        for (const voice of measure.voices) {
          const pendingTies = new Map<string, NoteGeometry>();
          const beamGroups = new Map<string, { readonly stems: BeamStem[]; readonly direction: "up" | "down" }>();
          for (const event of voice.events) {
            const x = xBase + fractionToNumber(event.position) * width;
            if (event.kind === "rest") {
              const result = restGeometry({ x, y: staffOffset, writtenDuration: event.writtenDuration });
              diagnostics.push(...result.diagnostics);
              if (result.rest !== undefined) rests.push({ ...result.rest, sourceId: event.id, eventId: event.id, partId: part.id, staffNumber: staff.number, voiceNumber: voice.number, measureIndex });
              continue;
            }
            const toneList = event.kind === "chord" ? event.tones : [{ id: event.id, pitch: event.kind === "note" ? event.pitch : undefined, tie: event.kind === "note" ? event.tie : undefined, notehead: event.kind === "note" ? event.notehead : undefined }];
            const firstY = (event.kind === "unpitched" ? staffPositionForUnpitched() : staffPositionForPitch(toneList[0]!.pitch!, clef)) + staffOffset;
            const direction = stemDirection(event, firstY);
            const hasStem = event.writtenDuration.base !== 1;
            let sharedStem: StemGeometry | undefined;
            for (let toneIndex = 0; toneIndex < toneList.length; toneIndex += 1) {
              const tone = toneList[toneIndex]!;
              const y = (tone.pitch === undefined ? staffPositionForUnpitched() : staffPositionForPitch(tone.pitch, clef)) + staffOffset;
              if (Math.abs(y) > 8) diagnostics.push({ code: "LEDGER_LINE_OVERFLOW", severity: "warning", message: `Pitch is ${Math.abs(y)} staff spaces from the middle line`, path: tone.id });
              const noteheadResult = noteheadGeometry({ centerX: x, staffPosition: y, writtenDuration: event.writtenDuration, ...(tone.notehead === undefined ? {} : { notehead: tone.notehead }) });
              diagnostics.push(...noteheadResult.diagnostics);
              if (noteheadResult.notehead === undefined) continue;
              const notehead = noteheadResult.notehead;
              const stemResult = toneIndex === 0 && hasStem ? stemGeometry(notehead, direction) : { diagnostics: [] as Diagnostic[] };
              diagnostics.push(...stemResult.diagnostics);
              if (toneIndex === 0 && stemResult.stem !== undefined) sharedStem = stemResult.stem;
              const flagResult = toneIndex === 0 && sharedStem !== undefined ? flagGeometry(sharedStem, event.writtenDuration) : { diagnostics: [] as Diagnostic[] };
              diagnostics.push(...flagResult.diagnostics);
              const dotResult = dotGeometry(notehead, event.writtenDuration.dots ?? 0);
              diagnostics.push(...dotResult.diagnostics);
              const accidentalResult = tone.pitch === undefined ? { diagnostics: [] as Diagnostic[] } : accidentalGeometry(tone.pitch.alter, notehead.x - 1.2, y);
              diagnostics.push(...accidentalResult.diagnostics);
              const note: NoteGeometry = {
                sourceId: tone.id,
                eventId: event.id,
                partId: part.id,
                staffNumber: staff.number,
                voiceNumber: voice.number,
                measureIndex,
                x: notehead.centerX,
                y: notehead.staffPosition,
                notehead,
                ...(toneIndex === 0 && sharedStem !== undefined ? { stem: sharedStem } : {}),
                ...(toneIndex === 0 && flagResult.flag !== undefined ? { flag: flagResult.flag } : {}),
                dots: dotResult.dots,
                ...(accidentalResult.accidental === undefined ? {} : { accidental: accidentalResult.accidental }),
                ledgerLines: ledgerLineGeometry({ staffPosition: y, x }),
              };
              notes.push(note);
              if (tone.tie?.start === true) pendingTies.set(`${tone.pitch?.step}${tone.pitch?.octave}${tone.pitch?.alter}`, note);
              if (tone.tie?.stop === true) {
                const key = `${tone.pitch?.step}${tone.pitch?.octave}${tone.pitch?.alter}`;
                const start = pendingTies.get(key);
                if (start === undefined) diagnostics.push({ code: "UNMATCHED_TIE_GEOMETRY", severity: "warning", message: "Tie stop has no matching start", path: tone.id });
                else {
                  const tie = tieGeometry({ x: start.x, y: start.y }, { x: note.x, y: note.y }, start.stem?.direction === "down" ? "up" : "down");
                  diagnostics.push(...tie.diagnostics);
                  if (tie.curve !== undefined) ties.push(tie.curve);
                  pendingTies.delete(key);
                }
              }
              const beam = event.kind === "unpitched" ? undefined : event.beam;
              if (toneIndex === 0 && beam !== undefined && sharedStem !== undefined) {
                const key = `${measureIndex}:${voice.id}:${beam.split(":")[0]}`;
                const group = beamGroups.get(key) ?? { stems: [], direction };
                group.stems.push({ x: sharedStem.x, y: sharedStem.y2 });
                beamGroups.set(key, group);
              }
              if (toneIndex === 0) addMarksAndLyrics(event, notehead, x, staffOffset, marks, lyrics, diagnostics);
            }
          }
          for (const [key, group] of beamGroups) {
            const result = beamGeometry(group.stems, group.direction);
            diagnostics.push(...result.diagnostics);
            beams.push(...result.segments);
            if (result.segments.length === 0) diagnostics.push({ code: "BEAM_GROUP_INCOMPLETE", severity: "warning", message: `Beam group ${key} did not produce a segment`, path: key });
          }
          for (const key of pendingTies.keys()) diagnostics.push({ code: "UNMATCHED_TIE_GEOMETRY", severity: "warning", message: `Tie ${key} has no matching stop`, path: voice.id });
        }
        for (const direction of measure.directions ?? []) {
          if (direction.kind !== "dynamic") continue;
          const x = xBase + fractionToNumber(direction.position) * width;
          const y = (direction.placement === "above" ? staffTopLineY(lines) + 2 : staffBottomLineY(lines) - 2) + staffOffset;
          const result = dynamicGeometry(direction.value, x, y);
          diagnostics.push(...result.diagnostics);
          if (result.dynamic !== undefined) marks.push(result.dynamic);
        }
      }
    }
  }

  for (let left = 0; left < notes.length; left += 1) {
    const a = notes[left]!;
    if (a.accidental === undefined) continue;
    for (let right = left + 1; right < notes.length; right += 1) {
      const b = notes[right]!;
      if (b.accidental === undefined || a.measureIndex !== b.measureIndex) continue;
      if (Math.abs(a.accidental.x - b.accidental.x) < 0.1 && Math.abs(a.y - b.y) < 1) {
        diagnostics.push({ code: "ACCIDENTAL_COLLISION", severity: "warning", message: "Two accidentals collide in the same column", path: a.sourceId });
      }
    }
  }

  return {
    staffSpaces: { topLineY: staffTopLineY(5), bottomLineY: staffBottomLineY(5), lines: staffLineYs(5) },
    clefs,
    notes,
    rests,
    beams,
    ties,
    slurs: [],
    marks,
    lyrics,
    diagnostics,
  };
}
