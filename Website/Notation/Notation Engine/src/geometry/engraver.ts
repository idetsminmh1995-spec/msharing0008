import type { Diagnostic } from "../diagnostics.js";
import type { BeamMarker, ChordEvent, ChordSymbol, Measure, NoteEvent, Part, RestEvent, ScoreDocument, ScoreEvent, Voice } from "../document/model.js";
import { chordSymbolLabel } from "../music/chords.js";
import { effectiveTimingDuration, timingPositionValue } from "../music/primitives.js";
import { percussionInstrumentMapping, type PercussionInstrumentMapping } from "../music/percussion.js";
import {
  accidentalGeometry,
  assignAccidentalColumns,
  eventAnchor,
  graceNotehead as makeGraceNotehead,
  notehead as makeNotehead,
  restGeometry,
  staffGeometry,
  stemForNotehead,
  unpitchedNotehead as makeUnpitchedNotehead,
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
import { measureSpacing, measureSpacingForMeasures } from "./spacing.js";
import {
  articulationMark,
  beamForHeads,
  directionMark,
  dotsForBounds,
  dotsForEvent,
  fermataMark,
  flagForDuration,
  endingMark,
  ornamentMark,
  pedalLineMark,
  tremoloMark,
  tupletMark,
  wavyLineMark,
  graceSlashFor,
  hairpinMark,
  lyricExtenderMark,
  lyricMark,
  noteDirection,
  slurBetween,
  stringTechniqueMark,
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
}

export interface GeometryOptions {
  readonly measureWidth?: number;
  readonly staffSpace?: number;
  readonly originX?: number;
  readonly originY?: number;
  readonly percussionInstruments?: ReadonlyMap<string, PercussionInstrumentMapping>;
  readonly spacing?: (onset: number) => number;
}

export interface GeometryResult {
  readonly geometry: ScoreGeometry;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_OPTIONS = { measureWidth: 180, staffSpace: 10, originX: 0, originY: 0 } as const;
const MAX_GEOMETRY_DIAGNOSTICS = 1_000;
const MAX_COLLISION_DIAGNOSTICS_PER_MEASURE = 100;

export function engraveScore(document: ScoreDocument, options: GeometryOptions = {}): GeometryResult {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const diagnostics = createBoundedGeometryDiagnostics();
  const staves: StaffLayoutGeometry[] = [];
  let staffOffsetY = resolved.originY;

  for (const part of document.parts) {
    const percussionInstruments = percussionMappings(part);
    const measureCount = part.staves.reduce((max, staff) => Math.max(max, staff.measures.length), 0);
    const spacingByMeasure = Array.from({ length: measureCount }, (_, measureIndex) => {
      const measures = part.staves.flatMap((staff) => {
        const measure = staff.measures[measureIndex];
        return measure === undefined ? [] : [measure];
      });
      const meter = measures[0]?.meter ?? { beats: 4, beatUnit: 4 };
      return measureSpacingForMeasures(measures, {
        originX: resolved.originX + measureIndex * resolved.measureWidth,
        width: resolved.measureWidth,
        staffSpace: resolved.staffSpace,
        meter,
        ...(percussionInstruments.size === 0 ? {} : { percussionInstruments }),
      });
    });
    for (const sourceStaff of part.staves) {
      const sourceMeasures = sourceStaff.measures;
      const baseMeasures: MeasureGeometry[] = [];
      let measureX = resolved.originX;
      for (const [measureIndex, measure] of sourceMeasures.entries()) {
        const spacing = spacingByMeasure[measureIndex];
        baseMeasures.push(
          engraveMeasureCore(
            measure,
            { ...resolved, originX: measureX, originY: staffOffsetY, percussionInstruments, ...(spacing === undefined ? {} : { spacing }) },
            diagnostics,
            measureIndex === 0,
          ),
        );
        measureX += resolved.measureWidth;
      }

      const continuedMeasures = addCrossMeasureContinuationMarks(sourceMeasures, baseMeasures, resolved.staffSpace, diagnostics);
      const spans = collectScoreSpans(sourceMeasures, continuedMeasures, resolved.staffSpace, diagnostics);
      const measures = continuedMeasures.map((measure, index) => {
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

  const withCrossStaffBeams = connectCrossStaffBeams(document.parts, staves, resolved.staffSpace, diagnostics);
  const reconciledStaves = resolveMultiStaffMarkCollisions(document.parts, withCrossStaffBeams, resolved.staffSpace, diagnostics);

  const scoreBounds = reconciledStaves.length > 0
    ? unionBounds(reconciledStaves.map((staff) => staff.bounds))
    : { x: resolved.originX, y: resolved.originY, width: 0, height: 0 };
  return { geometry: { kind: "score-geometry", staves: reconciledStaves, bounds: scoreBounds }, diagnostics };
}

function percussionMappings(part: Part): ReadonlyMap<string, PercussionInstrumentMapping> {
  return new Map((part.instrumentDeclarations ?? []).flatMap(({ id, name }) => {
    const mapping = percussionInstrumentMapping(id, name);
    return mapping === undefined ? [] : [[id, mapping] as const];
  }));
}

function resolveMultiStaffMarkCollisions(parts: readonly Part[], sourceGeometry: readonly StaffLayoutGeometry[], staffSpace: number, diagnostics: Diagnostic[]): StaffLayoutGeometry[] {
  const geometry = sourceGeometry.map((staff) => ({ ...staff, measures: [...staff.measures] }));
  for (const part of parts) {
    const indices = part.staves.map((staff) => geometry.findIndex((candidate) => candidate.staffId === staff.id)).filter((index) => index >= 0);
    for (let pair = 1; pair < indices.length; pair += 1) {
      const upper = geometry[indices[pair - 1]!];
      const lower = geometry[indices[pair]!];
      if (upper === undefined || lower === undefined) continue;
      const measureCount = Math.min(upper.measures.length, lower.measures.length);
      for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
        const upperMarks = upper.measures[measureIndex]?.marks ?? [];
        const lowerMeasure = lower.measures[measureIndex];
        if (lowerMeasure === undefined) continue;
        const occupied = upperMarks.map(({ bounds }) => bounds);
        const marks = [...lowerMeasure.marks];
        let changed = false;
        for (let markIndex = 0; markIndex < marks.length; markIndex += 1) {
          const mark = marks[markIndex];
          if (mark === undefined || !["lyric", "lyric-hyphen", "direction", "hairpin"].includes(mark.kind)) continue;
          let candidate = mark;
          let resolved = !occupied.some((bounds) => rectanglesOverlap(candidate.bounds, bounds));
          for (let attempt = 1; !resolved && attempt <= 8; attempt += 1) {
            candidate = shiftMark(mark, 0, staffSpace * 0.75 * attempt);
            resolved = !occupied.some((bounds) => rectanglesOverlap(candidate.bounds, bounds));
          }
          if (candidate !== mark) {
            marks[markIndex] = candidate;
            changed = true;
            diagnostics.push({ severity: "warning", code: "GEOMETRY_MULTI_STAFF_MARK_RECONCILED", message: `Mark ${mark.sourceId} on staff ${lower.staffId} was shifted to avoid a neighboring staff mark` });
          }
          occupied.push(candidate.bounds);
          if (!resolved) diagnostics.push({ severity: "warning", code: "GEOMETRY_MULTI_STAFF_MARK_UNRESOLVED", message: `Mark ${mark.sourceId} on staff ${lower.staffId} still overlaps a neighboring staff after bounded separation` });
        }
        if (changed) {
          const bounds = unionBounds([lowerMeasure.bounds, ...marks.map(({ bounds: markBounds }) => markBounds)]);
          const measures = [...lower.measures];
          measures[measureIndex] = { ...lowerMeasure, marks, bounds };
          geometry[indices[pair]!] = { ...lower, measures, bounds: unionBounds(measures.map(({ bounds: measureBounds }) => measureBounds)) };
        }
      }
    }
  }
  return geometry;
}

interface CrossStaffBeamCandidate {
  readonly staffIndex: number;
  readonly measureIndex: number;
  readonly voiceIndex: number;
  readonly voiceNumber: string;
  readonly event: NoteEvent | ChordEvent;
  readonly marker: BeamMarker;
}

function connectCrossStaffBeams(
  parts: readonly Part[],
  sourceGeometry: readonly StaffLayoutGeometry[],
  staffSpace: number,
  diagnostics: Diagnostic[],
): StaffLayoutGeometry[] {
  const geometry = sourceGeometry.map((staff) => ({ ...staff, measures: [...staff.measures] }));
  // A group's primary and secondary beams share one stem set, so every beam
  // level must move by the same resolved shift.
  const crossStaffBeamShifts = new Map<string, number>();
  const updateVoice = (staffIndex: number, measureIndex: number, voiceIndex: number, update: (voice: VoiceGeometry) => VoiceGeometry, extraBounds: readonly Rect[] = []): void => {
    const staff = geometry[staffIndex];
    const measure = staff?.measures[measureIndex];
    const voice = measure?.voices[voiceIndex];
    if (staff === undefined || measure === undefined || voice === undefined) return;
    const voices = [...measure.voices];
    voices[voiceIndex] = update(voice);
    const bounds = unionBounds([measure.bounds, ...extraBounds]);
    const measures = [...staff.measures];
    measures[measureIndex] = { ...measure, voices, bounds };
    geometry[staffIndex] = { ...staff, measures, bounds: unionBounds(measures.map((item) => item.bounds)) };
  };

  for (const part of parts) {
    const staffIndices = part.staves.map((staff) => geometry.findIndex((item) => item.staffId === staff.id));
    if (part.staves.length < 2 || staffIndices.some((index) => index < 0)) continue;
    const measureCount = Math.min(...part.staves.map((staff) => staff.measures.length));
    for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
      const beamCandidates = new Map<string, CrossStaffBeamCandidate[]>();
      part.staves.forEach((staff, localStaffIndex) => {
        const measure = staff.measures[measureIndex];
        if (measure === undefined) return;
        measure.voices.forEach((voice, voiceIndex) => {
          const voiceNumber = /-(\d+)$/.exec(voice.id)?.[1] ?? voice.id;
          for (const event of voice.events) {
            if (event.kind !== "note" && event.kind !== "chord") continue;
            for (const marker of event.beamMarkers ?? []) {
              const key = `${voiceNumber}:${marker.number}`;
              const candidates = beamCandidates.get(key) ?? [];
              candidates.push({ staffIndex: localStaffIndex, measureIndex, voiceIndex, voiceNumber, event, marker });
              beamCandidates.set(key, candidates);
            }
          }
        });
      });

      for (const [beamKey, candidates] of beamCandidates) {
        candidates.sort((left, right) => eventOnset(left.event) - eventOnset(right.event) || left.staffIndex - right.staffIndex || left.event.id.localeCompare(right.event.id));
        let open: CrossStaffBeamCandidate[] | undefined;
        const groups: CrossStaffBeamCandidate[][] = [];
        for (const candidate of candidates) {
          if (candidate.marker.value === "begin") open = [candidate];
          else if (candidate.marker.value === "continue") (open ??= []).push(candidate);
          else if (candidate.marker.value === "end") {
            const completed = [...(open ?? []), candidate];
            if (completed.length > 1) groups.push(completed);
            open = undefined;
          }
        }
        for (const group of groups) {
          if (new Set(group.map((item) => item.staffIndex)).size < 2) continue;
          const sourceStaff = group.find((item) => item.event.crossStaffFrom !== undefined)?.event.crossStaffFrom;
          const homeStaffLocalIndex = sourceStaff === undefined
            ? group.map((item) => item.staffIndex).sort((a, b) => group.filter((item) => item.staffIndex === b).length - group.filter((item) => item.staffIndex === a).length)[0] ?? group[0]!.staffIndex
            : Math.max(0, part.staves.findIndex((staff) => staff.id.endsWith(`-staff-${sourceStaff}`)));
          const homeMember = group.find((item) => item.staffIndex === homeStaffLocalIndex) ?? group[0]!;
          const homeGeometryIndex = staffIndices[homeStaffLocalIndex];
          if (homeGeometryIndex === undefined || homeGeometryIndex < 0) continue;

          const renderedMembers = group.flatMap((item) => {
            const geometryStaffIndex = staffIndices[item.staffIndex];
            const measureGeometry = geometry[geometryStaffIndex ?? -1]?.measures[measureIndex];
            const voiceGeometry = measureGeometry?.voices[item.voiceIndex];
            const head = voiceGeometry?.noteheads.find((candidate) => candidate.eventId === item.event.id && !candidate.grace);
            const priorStem = voiceGeometry?.stems.find((candidate) => candidate.eventId === item.event.id);
            return head === undefined || priorStem === undefined || geometryStaffIndex === undefined
              ? []
              : [{ item, geometryStaffIndex, head, priorStem }];
          }).sort((left, right) => left.head.center.x - right.head.center.x);
          if (renderedMembers.length !== group.length) {
            diagnostics.push({ severity: "warning", code: "GEOMETRY_CROSS_STAFF_BEAM_INCOMPLETE", message: `Cross-staff beam ${beamKey} is missing one or more rendered members` });
            continue;
          }
          const homeRendered = renderedMembers.find(({ item }) => item.staffIndex === homeStaffLocalIndex) ?? renderedMembers[0]!;
          const direction = homeRendered.priorStem.direction;
          const beamLevel = group[0]?.marker.number ?? 1;
          const extremeY = direction === "up"
            ? Math.min(...renderedMembers.map(({ head }) => head.center.y))
            : Math.max(...renderedMembers.map(({ head }) => head.center.y));
          const primaryBeamY = extremeY + (direction === "up" ? -1 : 1) * staffSpace * 3.5;
          const beamY = primaryBeamY + (beamLevel - 1) * (direction === "up" ? 1 : -1) * staffSpace * 0.6;
          const extendedStems = renderedMembers.map(({ head }) => {
            const stem = stemForNotehead(head, direction, staffSpace);
            const minY = Math.min(stem.start.y, beamY);
            return { ...stem, end: { x: stem.end.x, y: beamY }, bounds: { x: stem.bounds.x, y: minY, width: stem.bounds.width, height: Math.abs(beamY - stem.start.y) } };
          });
          const beam = beamForHeads(renderedMembers.map(({ head }) => head), extendedStems, `cross-staff-beam-${beamKey}-${measureIndex + 1}`, staffSpace);
          if (beam === undefined) {
            diagnostics.push({ severity: "warning", code: "GEOMETRY_CROSS_STAFF_BEAM_UNRESOLVED", message: `Cross-staff beam ${beamKey} could not resolve one consistent stem direction` });
            continue;
          }
          const memberIds = new Set(group.map((item) => item.event.id));
          if (beamLevel === 1) renderedMembers.forEach(({ item, geometryStaffIndex }, index) => {
              const replacement = extendedStems[index];
              if (replacement === undefined) return;
              updateVoice(geometryStaffIndex, measureIndex, item.voiceIndex, (voice) => ({
                ...voice,
                stems: [...voice.stems.filter((stem) => stem.eventId !== item.event.id), replacement],
                flags: voice.flags.filter((flag) => !memberIds.has(flag.eventId)),
                beams: voice.beams.filter((existing) => !existing.eventIds.some((id) => memberIds.has(id))),
              }), [replacement.bounds]);
            });
          updateVoice(homeGeometryIndex, measureIndex, homeMember.voiceIndex, (voice) => ({ ...voice, beams: [...voice.beams, beam] }), [beam.bounds]);

          const unrelatedGeometry: Array<{ readonly sourceId: string; readonly bounds: Rect }> = [];
          for (const geometryStaffIndex of new Set(renderedMembers.map(({ geometryStaffIndex }) => geometryStaffIndex))) {
            const measureGeometry = geometry[geometryStaffIndex]?.measures[measureIndex];
            if (measureGeometry === undefined) continue;
            for (const voice of measureGeometry.voices) {
              unrelatedGeometry.push(
                ...voice.noteheads.filter((head) => !head.grace && !memberIds.has(head.eventId)).map((head) => ({ sourceId: head.eventId, bounds: head.bounds })),
                ...voice.stems.filter((stem) => !memberIds.has(stem.eventId)).map((stem) => ({ sourceId: stem.sourceId, bounds: stem.bounds })),
                ...voice.rests.map((rest) => ({ sourceId: rest.eventId, bounds: rest.bounds })),
                ...voice.accidentals.filter((item) => !memberIds.has(item.eventId)).map((item) => ({ sourceId: item.sourceId, bounds: item.bounds })),
                ...voice.beams.filter((item) => !item.eventIds.some((id) => memberIds.has(id))).map((item) => ({ sourceId: item.sourceId, bounds: item.bounds })),
              );
            }
            unrelatedGeometry.push(...measureGeometry.marks.map((mark) => ({ sourceId: mark.sourceId, bounds: mark.bounds })));
          }
          const routedGeometry = [
            { sourceId: beam.sourceId, bounds: beam.bounds },
            ...extendedStems.map((stem) => ({ sourceId: stem.sourceId, bounds: stem.bounds })),
          ];
          const collision = routedGeometry.flatMap((routed) => {
            const overlap = unrelatedGeometry.find((item) => rectanglesOverlap(routed.bounds, item.bounds));
            return overlap === undefined ? [] : [{ routed, overlap }];
          })[0];
          if (collision !== undefined) {
            const shiftKey = `${beamKey}:${measureIndex}`;
            const storedShift = crossStaffBeamShifts.get(shiftKey);
            const resolved = storedShift === undefined
              ? resolveCrossStaffBeamCollision(beam, extendedStems, unrelatedGeometry, staffSpace)
              : { beam: shiftBeam(beam, storedShift), stems: extendedStems.map((stem) => shiftStemEnd(stem, storedShift)) };
            if (resolved === undefined) {
              diagnostics.push({ severity: "warning", code: "GEOMETRY_CROSS_STAFF_BEAM_COLLISION", message: `Cross-staff beam or stem ${collision.routed.sourceId} overlaps ${collision.overlap.sourceId}; bounded vertical separation was unsuccessful` });
            } else {
              if (storedShift === undefined) crossStaffBeamShifts.set(shiftKey, resolved.beam.bounds.y - beam.bounds.y);
              if (beamLevel === 1) renderedMembers.forEach(({ item, geometryStaffIndex }) => {
                const replacement = resolved.stems.find((stem) => stem.eventId === item.event.id);
                if (replacement === undefined) return;
                updateVoice(geometryStaffIndex, measureIndex, item.voiceIndex, (voice) => ({
                  ...voice,
                  stems: voice.stems.map((stem) => stem.eventId === replacement.eventId && stem.pitchIndex === replacement.pitchIndex ? replacement : stem),
                }), [replacement.bounds]);
              });
              updateVoice(homeGeometryIndex, measureIndex, homeMember.voiceIndex, (voice) => ({
                ...voice,
                beams: voice.beams.map((candidate) => candidate.sourceId === beam.sourceId ? resolved.beam : candidate),
              }), [resolved.beam.bounds]);
            }
          }
        }
      }
    }
  }
  return geometry;
}

function eventOnset(event: NoteEvent | ChordEvent): number {
  return event.onsetPosition === undefined ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
}

function resolveCrossStaffBeamCollision(
  beam: BeamGeometry,
  memberStems: readonly StemGeometry[],
  obstacles: readonly { readonly bounds: Rect }[],
  staffSpace: number,
): { readonly beam: BeamGeometry; readonly stems: readonly StemGeometry[] } | undefined {
  const collides = (candidateBeam: BeamGeometry, candidateStems: readonly StemGeometry[]): boolean =>
    obstacles.some((obstacle) => rectanglesOverlap(candidateBeam.bounds, obstacle.bounds) || candidateStems.some((stem) => rectanglesOverlap(stem.bounds, obstacle.bounds)));
  if (!collides(beam, memberStems)) return { beam, stems: memberStems };

  const step = staffSpace * 0.5;
  const preferredDirection = beam.direction === "up" ? -1 : 1;
  for (let attempt = 1; attempt <= 16; attempt += 1) {
    for (const direction of [preferredDirection, -preferredDirection]) {
      const shift = direction * attempt * step;
      const candidateBeam = shiftBeam(beam, shift);
      const candidateStems = memberStems.map((stem) => shiftStemEnd(stem, shift));
      const preservesStemDirection = candidateStems.every((stem) => beam.direction === "up" ? stem.end.y < stem.start.y : stem.end.y > stem.start.y);
      if (preservesStemDirection && !collides(candidateBeam, candidateStems)) return { beam: candidateBeam, stems: candidateStems };
    }
  }
  return undefined;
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
  allowLeadingGraceOverflow = false,
): MeasureGeometry {
  const resolved = { ...DEFAULT_OPTIONS, ...options };
  const context: GeometryMeasureContext = {
    originX: resolved.originX,
    originY: resolved.originY,
    width: resolved.measureWidth,
    staffSpace: resolved.staffSpace,
    clef: measure.clef,
    meter: measure.meter,
    ...(resolved.percussionInstruments === undefined ? {} : { percussionInstruments: resolved.percussionInstruments }),
    spacing: resolved.spacing ?? measureSpacing(measure, {
      originX: resolved.originX,
      width: resolved.measureWidth,
      staffSpace: resolved.staffSpace,
      meter: measure.meter,
      ...(resolved.percussionInstruments === undefined ? {} : { percussionInstruments: resolved.percussionInstruments }),
    }),
  };
  const staff = staffGeometry(context, measure.id);
  const voicesWithGraceSpacing = resolveCrossVoiceGraceSpacing(
    measure.voices.map((voice) => engraveVoice(voice, context, diagnostics)),
    context,
    diagnostics,
  );
  const voices = resolveSameStaffBeamCollisions(voicesWithGraceSpacing, context, diagnostics);
  const marks = resolveCollisionAwareMarks(voices, collectMarks(measure, voices, context, diagnostics), context, diagnostics);
  const graceSpacedVoices = resolveGraceNoteMarkBoundarySpacing(voices, marks, context, diagnostics, allowLeadingGraceOverflow);
  const allGeometry: GeometryBase[] = [
    staff,
    ...graceSpacedVoices.flatMap((voice) => [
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
  detectCollisions(graceSpacedVoices, marks, diagnostics);
  if (bounds.x < context.originX || bounds.x + bounds.width > context.originX + context.width) {
    diagnostics.push({
      severity: "warning",
      code: "GEOMETRY_MEASURE_OVERFLOW",
      message: `Measure ${measure.id} geometry extends beyond its allocated width`,
    });
  }
  return { kind: "measure", sourceId: measure.id, bounds, staff, voices: graceSpacedVoices, ties: [], slurs: [], marks };
}

interface GraceNoteGroup {
  readonly voiceIndex: number;
  readonly voiceId: string;
  readonly eventId: string;
  readonly heads: readonly NoteheadGeometry[];
}

function resolveCrossVoiceGraceSpacing(
  voices: readonly VoiceGeometry[],
  context: GeometryMeasureContext,
  diagnostics: Diagnostic[],
): VoiceGeometry[] {
  const resolved = voices.map((voice) => ({
    ...voice,
    noteheads: [...voice.noteheads],
    stems: [...voice.stems],
    flags: [...voice.flags],
  }));
  const groups: GraceNoteGroup[] = voices.flatMap((voice, voiceIndex) => {
    const headsByEvent = new Map<string, NoteheadGeometry[]>();
    for (const head of voice.noteheads) {
      if (head.grace !== true) continue;
      const heads = headsByEvent.get(head.eventId) ?? [];
      heads.push(head);
      headsByEvent.set(head.eventId, heads);
    }
    return [...headsByEvent].map(([eventId, heads]) => ({ voiceIndex, voiceId: voice.voiceId, eventId, heads }));
  }).sort((left, right) => {
    const leftX = Math.min(...left.heads.map(({ center }) => center.x));
    const rightX = Math.min(...right.heads.map(({ center }) => center.x));
    return leftX - rightX || left.voiceId.localeCompare(right.voiceId) || left.eventId.localeCompare(right.eventId);
  });
  const placedGraceHeads: NoteheadGeometry[] = [];
  const padding = context.staffSpace * 0.08;

  for (const group of groups) {
    const fixedGeometry = voices.flatMap((voice, voiceIndex) => voiceIndex === group.voiceIndex ? [] : [
      ...voice.noteheads.filter((head) => head.grace !== true),
      ...voice.rests,
    ]);
    const overlapsPlaced = (heads: readonly NoteheadGeometry[]): boolean => heads.some((head) =>
      [...fixedGeometry, ...placedGraceHeads].some((other) => rectanglesOverlap(expandRect(head.bounds, padding), other.bounds)),
    );
    let displacement = 0;
    if (overlapsPlaced(group.heads)) {
      let found = false;
      const step = context.staffSpace * 0.25;
      for (let attempt = 1; attempt <= 32 && !found; attempt += 1) {
        for (const candidate of [-attempt * step, attempt * step]) {
          const shifted = group.heads.map((head) => ({
            ...head,
            center: { ...head.center, x: head.center.x + candidate },
            bounds: { ...head.bounds, x: head.bounds.x + candidate },
          }));
          const inMeasure = shifted.every((head) => head.bounds.x >= context.originX && head.bounds.x + head.bounds.width <= context.originX + context.width);
          if (inMeasure && !overlapsPlaced(shifted)) {
            displacement = candidate;
            found = true;
            break;
          }
        }
      }
      if (!found) {
        diagnostics.push({
          severity: "warning",
          code: "GEOMETRY_GRACE_CROSS_VOICE_UNRESOLVED",
          message: `Grace-note group on event ${group.eventId} in voice ${group.voiceId} still collides with geometry from another voice after bounded spacing adjustment`,
        });
      }
    }

    const movedHeads = displacement === 0
      ? group.heads
      : group.heads.map((head) => ({
        ...head,
        center: { ...head.center, x: head.center.x + displacement },
        bounds: { ...head.bounds, x: head.bounds.x + displacement },
      }));
    placedGraceHeads.push(...movedHeads);
    if (displacement === 0) continue;
    const sourceIds = new Set(group.heads.map(({ sourceId }) => sourceId));
    const voice = resolved[group.voiceIndex];
    if (voice === undefined) continue;
    resolved[group.voiceIndex] = {
      ...voice,
      noteheads: voice.noteheads.map((head) => sourceIds.has(head.sourceId)
        ? { ...head, center: { ...head.center, x: head.center.x + displacement }, bounds: { ...head.bounds, x: head.bounds.x + displacement } }
        : head),
      stems: voice.stems.map((stem) => sourceIds.has(stem.sourceId)
        ? { ...stem, start: { ...stem.start, x: stem.start.x + displacement }, end: { ...stem.end, x: stem.end.x + displacement }, bounds: { ...stem.bounds, x: stem.bounds.x + displacement } }
        : stem),
      flags: voice.flags.map((flag) => sourceIds.has(flag.sourceId)
        ? { ...flag, bounds: { ...flag.bounds, x: flag.bounds.x + displacement } }
        : flag),
    };
  }
  return resolved;
}

function resolveGraceNoteMarkBoundarySpacing(
  voices: readonly VoiceGeometry[],
  marks: readonly MarkGeometry[],
  context: GeometryMeasureContext,
  diagnostics: Diagnostic[],
  allowLeadingOverflow: boolean,
): VoiceGeometry[] {
  const resolved = voices.map((voice) => ({
    ...voice,
    noteheads: [...voice.noteheads],
    stems: [...voice.stems],
    flags: [...voice.flags],
  }));
  const groups = voices.flatMap((voice, voiceIndex) => {
    const headsByEvent = new Map<string, NoteheadGeometry[]>();
    for (const head of voice.noteheads) {
      if (head.grace !== true) continue;
      const heads = headsByEvent.get(head.eventId) ?? [];
      heads.push(head);
      headsByEvent.set(head.eventId, heads);
    }
    return [...headsByEvent].map(([eventId, heads]) => ({ voiceIndex, voiceId: voice.voiceId, eventId, heads }));
  }).sort((left, right) =>
    Math.min(...left.heads.map(({ center }) => center.x)) - Math.min(...right.heads.map(({ center }) => center.x)) ||
    left.voiceId.localeCompare(right.voiceId) ||
    left.eventId.localeCompare(right.eventId),
  );
  const padding = context.staffSpace * 0.08;
  const step = context.staffSpace * 0.25;
  const maxAttempts = 32;
  const leftLimit = context.originX - (allowLeadingOverflow ? context.staffSpace * 2 : 0);
  const rightLimit = context.originX + context.width;

  for (const group of groups) {
    const sourceIds = new Set(group.heads.map(({ sourceId }) => sourceId));
    const fixedBounds = resolved.flatMap((voice) => [
      ...voice.noteheads.filter((head) => !sourceIds.has(head.sourceId)),
      ...voice.stems.filter((stem) => !sourceIds.has(stem.sourceId)),
      ...voice.rests,
      ...voice.accidentals,
      ...voice.dots,
      ...voice.flags.filter((flag) => !sourceIds.has(flag.sourceId)),
      ...voice.beams,
    ]).map(({ bounds }) => bounds).concat(marks.map(({ bounds }) => bounds));
    const principalHeads = resolved.flatMap((voice) => voice.noteheads.filter((head) => head.eventId === group.eventId && head.grace !== true));
    const candidateAt = (displacement: number): NoteheadGeometry[] => group.heads.map((head) => ({
      ...head,
      center: { ...head.center, x: head.center.x + displacement },
      bounds: { ...head.bounds, x: head.bounds.x + displacement },
    }));
    const acceptable = (heads: readonly NoteheadGeometry[]): boolean => {
      const minX = Math.min(...heads.map(({ bounds }) => bounds.x));
      const maxX = Math.max(...heads.map(({ bounds }) => bounds.x + bounds.width));
      if (minX < leftLimit || maxX > rightLimit) return false;
      if (principalHeads.some((principal) => heads.some((head) => head.center.x >= principal.center.x))) return false;
      return !heads.some((head) => fixedBounds.some((bounds) => rectanglesOverlap(expandRect(head.bounds, padding), bounds)));
    };

    let placed: NoteheadGeometry[] | undefined;
    const candidates = [0];
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) candidates.push(-attempt * step, attempt * step);
    for (const displacement of candidates) {
      const shifted = candidateAt(displacement);
      if (acceptable(shifted)) {
        placed = shifted;
        break;
      }
    }
    if (placed === undefined) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_GRACE_PLACEMENT_UNRESOLVED",
        message: `Grace-note group on event ${group.eventId} in voice ${group.voiceId} could not clear its principal note, marks, and bounded measure area`,
      });
      continue;
    }

    const displacement = placed[0] === undefined ? 0 : placed[0].center.x - (group.heads[0]?.center.x ?? 0);
    if (displacement === 0) continue;
    const voice = resolved[group.voiceIndex];
    if (voice === undefined) continue;
    resolved[group.voiceIndex] = {
      ...voice,
      noteheads: voice.noteheads.map((head) => sourceIds.has(head.sourceId)
        ? { ...head, center: { ...head.center, x: head.center.x + displacement }, bounds: { ...head.bounds, x: head.bounds.x + displacement } }
        : head),
      stems: voice.stems.map((stem) => sourceIds.has(stem.sourceId)
        ? { ...stem, start: { ...stem.start, x: stem.start.x + displacement }, end: { ...stem.end, x: stem.end.x + displacement }, bounds: { ...stem.bounds, x: stem.bounds.x + displacement } }
        : stem),
      flags: voice.flags.map((flag) => sourceIds.has(flag.sourceId)
        ? { ...flag, bounds: { ...flag.bounds, x: flag.bounds.x + displacement } }
        : flag),
    };
    if (Math.min(...placed.map(({ bounds }) => bounds.x)) < context.originX) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_GRACE_BOUNDARY_OVERFLOW",
        message: `Grace-note group on event ${group.eventId} extends before the measure; its geometry bounds retain the complete group`,
      });
    }
  }
  return resolved;
}

interface BeamCandidate {
  readonly kind: "event";
  readonly event: NoteEvent | ChordEvent | Extract<ScoreEvent, { readonly kind: "unpitched" }>;
  readonly onset: number;
  readonly heads: readonly NoteheadGeometry[];
  readonly stem: StemGeometry;
  readonly representative: NoteheadGeometry;
  readonly effectiveValue: number;
  readonly tupletSignature: string;
}

interface BeamRestCandidate {
  readonly kind: "rest";
  readonly event: RestEvent;
  readonly onset: number;
  readonly effectiveValue: number;
  readonly tupletSignature: string;
}

function beamTupletSignature(event: ScoreEvent): string {
  return event.tuplet === undefined ? "none" : `${event.tuplet.actual}:${event.tuplet.normal}`;
}

function engraveVoice(voice: Voice, context: GeometryMeasureContext, diagnostics: Diagnostic[]): VoiceGeometry {
  const noteheads: NoteheadGeometry[] = [];
  const stems: StemGeometry[] = [];
  const rests: RestGeometry[] = [];
  const accidentals: AccidentalGeometry[] = [];
  const dots: DotGeometry[] = [];
  const flags: FlagGeometry[] = [];
  const anchors: EventAnchor[] = [];
  const restRanges: Array<{ readonly left: number; readonly right: number }> = [];
  const beamInputs: Array<BeamCandidate | BeamRestCandidate | null> = [];
  let cursor = 0;

  for (const event of voice.events) {
    const onset = event.onsetPosition === undefined
      ? (event.onset ?? cursor)
      : timingPositionValue(event.onsetPosition);
    const resolvedEvent = { ...event, onset } as ScoreEvent;
    if (event.kind === "unpitched") {
      const head = makeUnpitchedNotehead(resolvedEvent as typeof event, context);
      noteheads.push(head);
      anchors.push(eventAnchor(head));
      const effective = effectiveTimingDuration(event.duration, event.tuplet);
      const effectiveValue = timingPositionValue(effective);
      dots.push(...dotsForEvent(resolvedEvent, head, context));
      if (head.whole || head.doubleWhole === true || head.longa === true || head.maxima === true) {
        beamInputs.push(null);
      } else {
        const direction = head.staffPosition < 4 ? "up" : "down";
        const stem = stemForNotehead(head, direction, context.staffSpace);
        stems.push(stem);
        const flag = flagForDuration(stem, effective, context.staffSpace);
        if (flag !== undefined) flags.push(flag);
        const graceSlash = graceSlashFor(head, flag, context.staffSpace);
        if (graceSlash !== undefined) {
          const index = noteheads.indexOf(head);
          if (index >= 0) noteheads[index] = { ...head, graceSlashGlyph: graceSlash.glyph, graceSlashBounds: graceSlash.bounds };
        }
        beamInputs.push({ kind: "event", event, onset, heads: [head], stem, representative: head, effectiveValue, tupletSignature: beamTupletSignature(event) });
      }
    } else if (event.kind === "rest") {
      const rest = restGeometry(resolvedEvent as typeof event, context);
      rests.push(rest);
      anchors.push(eventAnchor(rest));
      dots.push(...dotsForBounds(resolvedEvent, rest.bounds, context));
      restRanges.push({
        left: rest.bounds.x - context.staffSpace * 0.5,
        right: rest.bounds.x + rest.bounds.width + context.staffSpace * 0.5,
      });
      beamInputs.push({ kind: "rest", event, onset, effectiveValue: timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet)), tupletSignature: beamTupletSignature(event) });
    } else {
      const pitchedEvent = resolvedEvent as NoteEvent | ChordEvent;
      const graceNotes = event.graceNotes ?? [];
      let graceShift = 0;
      let graceHeads = graceNotes.map((grace, index) => makeGraceNotehead(pitchedEvent, grace, index, graceNotes.length, context));
      const conflictsWithPriorGeometry = (heads: readonly NoteheadGeometry[]): boolean => heads.some((head) =>
        [...noteheads, ...rests].some((prior) => rectanglesOverlap(expandRect(head.bounds, context.staffSpace * 0.08), prior.bounds)),
      );
      let attempts = 0;
      while (graceHeads.length > 0 && conflictsWithPriorGeometry(graceHeads) && attempts < 32) {
        const availableShift = Math.max(0, graceHeads[0]!.bounds.x - context.originX);
        if (availableShift <= 0) break;
        graceShift += Math.min(context.staffSpace * 0.25, availableShift);
        graceHeads = graceNotes.map((grace, index) => makeGraceNotehead(pitchedEvent, grace, index, graceNotes.length, context, graceShift));
        attempts += 1;
      }
      if (conflictsWithPriorGeometry(graceHeads)) diagnostics.push({ severity: "warning", code: "GEOMETRY_GRACE_SPACING_UNRESOLVED", message: `Grace-note group on event ${event.id} still collides with preceding geometry after local spacing adjustment` });
      for (const graceHead of graceHeads) {
        noteheads.push(graceHead);
        const graceDirection = graceHead.staffPosition < 4 ? "up" : "down";
        const graceStem = stemForNotehead(graceHead, graceDirection, context.staffSpace * 0.75);
        stems.push(graceStem);
        const graceFlag = flagForDuration(graceStem, { numerator: 1, denominator: 8 }, context.staffSpace * 0.75);
        if (graceFlag !== undefined) flags.push(graceFlag);
        const graceSlash = graceSlashFor(graceHead, graceFlag, context.staffSpace * 0.75);
        if (graceSlash !== undefined) {
          const index = noteheads.indexOf(graceHead);
          if (index >= 0) noteheads[index] = { ...graceHead, graceSlashGlyph: graceSlash.glyph, graceSlashBounds: graceSlash.bounds };
        }
      }
      const pitches = event.kind === "note" ? [event.pitch] : event.pitches;
      const eventHeads = pitches.map((pitch, pitchIndex) => makeNotehead(pitchedEvent, pitch, pitchIndex, context));
      noteheads.push(...eventHeads);
      const firstHead = eventHeads[0];
      if (firstHead !== undefined) anchors.push(eventAnchor(firstHead));

      if (firstHead === undefined) {
        beamInputs.push(null);
      } else {
        const eventAccidentals = assignAccidentalColumns(
          eventHeads
            .map((head) => accidentalGeometry(head, context))
            .filter((item): item is AccidentalGeometry => item !== undefined),
          context.staffSpace,
        );
        accidentals.push(...eventAccidentals);
        dots.push(...dotsForEvent(resolvedEvent, firstHead, context));
        const effective = effectiveTimingDuration(event.duration, event.tuplet);
        const effectiveValue = timingPositionValue(effective);
        if (firstHead.whole || firstHead.doubleWhole === true || firstHead.longa === true || firstHead.maxima === true) {
          beamInputs.push(null);
        } else {
          const direction = event.kind === "note"
            ? noteDirection(resolvedEvent as NoteEvent, context)
            : (firstHead.staffPosition < 4 ? "up" : "down");
          const stemHead = eventHeads.reduce((chosen, head) => {
            if (direction === "up") return head.staffPosition > chosen.staffPosition ? head : chosen;
            return head.staffPosition < chosen.staffPosition ? head : chosen;
          }, firstHead);
          const stem = stemForNotehead(stemHead, direction, context.staffSpace);
          stems.push(stem);
          const flag = flagForDuration(stem, effective, context.staffSpace);
          if (flag !== undefined) flags.push(flag);
          const graceSlash = graceSlashFor(firstHead, flag, context.staffSpace);
          if (graceSlash !== undefined) {
            const index = noteheads.indexOf(firstHead);
            if (index >= 0) noteheads[index] = { ...firstHead, graceSlashGlyph: graceSlash.glyph, graceSlashBounds: graceSlash.bounds };
          }
          beamInputs.push({ kind: "event", event, onset, heads: eventHeads, stem, representative: stemHead, effectiveValue, tupletSignature: beamTupletSignature(event) });
        }
      }
    }
    cursor = onset + timingPositionValue(effectiveTimingDuration(event.duration, event.tuplet));
  }

  const resolvedPercussion = resolvePercussionCollisions(noteheads, stems, context.staffSpace);
  const beamGroups = groupBeamEvents(beamInputs, restRanges, context);
  let resolvedStems = [...resolvedPercussion.stems];
  const beams = beamGroups.flatMap((group) => {
    const beam = beamForHeads(
      group.map((candidate) => candidate.representative),
      group.map((candidate) => candidate.stem),
      `${voice.id}-beam-${group[0]?.event.id ?? "empty"}`,
      context.staffSpace,
    );
    if (beam === undefined) return [];
    const memberIds = new Set(group.map((candidate) => candidate.event.id));
    const collision = resolveBeamCollision(beam, group.map((candidate) => candidate.stem), memberIds, [...noteheads, ...rests, ...accidentals], context.staffSpace, diagnostics);
    if (collision === undefined) return [beam];
    resolvedStems = resolvedStems.map((stem) => collision.stems.find((candidate) => candidate.eventId === stem.eventId && candidate.pitchIndex === stem.pitchIndex) ?? stem);
    return [collision.beam];
  });
  const beamedEvents = new Set(beams.flatMap((beam) => beam.eventIds));
  return {
    voiceId: voice.id,
    anchors,
    noteheads: resolvedPercussion.noteheads,
    stems: resolvedStems,
    rests,
    accidentals,
    dots,
    flags: flags.filter((flag) => !beamedEvents.has(flag.eventId)),
    beams,
  };
}

function resolveBeamCollision(
  beam: BeamGeometry,
  memberStems: readonly StemGeometry[],
  memberIds: ReadonlySet<string>,
  obstacles: readonly GeometryBase[],
  staffSpace: number,
  diagnostics: Diagnostic[],
): { readonly beam: BeamGeometry; readonly stems: readonly StemGeometry[] } | undefined {
  const unrelated = obstacles.filter((item) => ![...memberIds].some((eventId) => item.sourceId === eventId || item.sourceId.startsWith(`${eventId}-accidental-`)));
  if (!unrelated.some((item) => rectanglesOverlap(beam.bounds, item.bounds))) return undefined;

  const step = staffSpace * 0.5;
  const direction = beam.direction === "up" ? -1 : 1;
  for (let attempt = 1; attempt <= 16; attempt += 1) {
    const shift = direction * attempt * step;
    const candidateBeam = shiftBeam(beam, shift);
    if (unrelated.some((item) => rectanglesOverlap(candidateBeam.bounds, item.bounds))) continue;
    const candidateStems = memberStems.map((stem) => shiftStemEnd(stem, shift));
    return { beam: candidateBeam, stems: candidateStems };
  }
  diagnostics.push({ severity: "warning", code: "GEOMETRY_BEAM_COLLISION_UNRESOLVED", message: `Beam ${beam.sourceId} could not be separated from unrelated geometry within 16 deterministic lanes` });
  return { beam, stems: memberStems };
}

function shiftBeam(beam: BeamGeometry, shift: number): BeamGeometry {
  const polygon = beam.polygon.map((point) => ({ ...point, y: point.y + shift }));
  return { ...beam, polygon, bounds: { ...beam.bounds, y: beam.bounds.y + shift } };
}

function shiftStemEnd(stem: StemGeometry, shift: number): StemGeometry {
  const end = { ...stem.end, y: stem.end.y + shift };
  const minY = Math.min(stem.start.y, end.y);
  return { ...stem, end, bounds: { ...stem.bounds, y: minY, height: Math.abs(end.y - stem.start.y) } };
}

function resolveSameStaffBeamCollisions(
  sourceVoices: readonly VoiceGeometry[],
  context: GeometryMeasureContext,
  diagnostics: Diagnostic[],
): VoiceGeometry[] {
  const voices = sourceVoices.map((voice) => ({ ...voice, stems: [...voice.stems], beams: [...voice.beams] }));
  for (const [voiceIndex, voice] of voices.entries()) {
    for (const beam of voice.beams) {
      const memberIds = new Set(beam.eventIds);
      const obstacles = voices.flatMap((candidate) => [
        ...candidate.noteheads,
        ...candidate.rests,
        ...candidate.accidentals,
      ]);
      const memberStems = voice.stems.filter((stem) => memberIds.has(stem.eventId));
      const collision = resolveBeamCollision(beam, memberStems, memberIds, obstacles, context.staffSpace, diagnostics);
      if (collision === undefined) continue;
      const currentVoice = voices[voiceIndex]!;
      voices[voiceIndex] = {
        ...currentVoice,
        beams: currentVoice.beams.map((candidate) => candidate.sourceId === beam.sourceId ? collision.beam : candidate),
        stems: currentVoice.stems.map((stem) => collision.stems.find((candidate) => candidate.eventId === stem.eventId && candidate.pitchIndex === stem.pitchIndex) ?? stem),
      };
    }
  }
  return voices;
}

function resolvePercussionCollisions(noteheads: readonly NoteheadGeometry[], stems: readonly StemGeometry[], staffSpace: number): { readonly noteheads: readonly NoteheadGeometry[]; readonly stems: readonly StemGeometry[] } {
  const placed: NoteheadGeometry[] = [];
  const shifts = new Map<string, number>();
  for (const head of noteheads) {
    if (!head.unpitched) {
      placed.push(head);
      continue;
    }
    let shift = 0;
    let candidate = head;
    for (let attempt = 0; attempt < 32; attempt += 1) {
      const overlap = placed.some((prior) => prior.unpitched && Math.abs(prior.center.x - candidate.center.x) < staffSpace * 0.2 && rectanglesOverlap(prior.bounds, candidate.bounds));
      if (!overlap) break;
      shift += staffSpace * 0.5;
      candidate = shiftNotehead(head, shift);
    }
    if (shift !== 0) shifts.set(`${head.eventId}:${head.pitchIndex}`, shift);
    placed.push(candidate);
  }
  return {
    noteheads: placed,
    stems: stems.map((stem) => {
      const shift = shifts.get(`${stem.eventId}:${stem.pitchIndex}`) ?? 0;
      return shift === 0 ? stem : shiftStem(stem, shift);
    }),
  };
}

function shiftNotehead(head: NoteheadGeometry, shift: number): NoteheadGeometry {
  return { ...head, center: { ...head.center, y: head.center.y + shift }, bounds: { ...head.bounds, y: head.bounds.y + shift } };
}

function shiftStem(stem: StemGeometry, shift: number): StemGeometry {
  return { ...stem, start: { ...stem.start, y: stem.start.y + shift }, end: { ...stem.end, y: stem.end.y + shift }, bounds: { ...stem.bounds, y: stem.bounds.y + shift } };
}

function groupBeamEvents(
  inputs: readonly (BeamCandidate | BeamRestCandidate | null)[],
  restRanges: readonly { readonly left: number; readonly right: number }[],
  context: GeometryMeasureContext,
): BeamCandidate[][] {
  const result: BeamCandidate[][] = [];
  let current: BeamCandidate[] = [];
  const beatDuration = context.meter.beatUnit === 8 && context.meter.beats >= 6 && context.meter.beats % 3 === 0
    ? 3 / 8
    : 1 / context.meter.beatUnit;
  let bridgedRestInCurrent = false;
  const flush = (): void => {
    if (current.length >= 2) result.push(current);
    current = [];
    bridgedRestInCurrent = false;
  };
  let pendingRests: BeamRestCandidate[] = [];

  for (const input of inputs) {
    if (input === null || input.effectiveValue >= 1 / 4) {
      flush();
      pendingRests = [];
      continue;
    }
    if (input.kind === "rest") {
      if (current.length > 0 && current[current.length - 1]?.tupletSignature === input.tupletSignature) pendingRests.push(input);
      else {
        flush();
        pendingRests = [];
      }
      continue;
    }
    const previous = current[current.length - 1];
    const bridgesRest = pendingRests.length > 0 && previous !== undefined && explicitlyBridgesPrimaryBeamRests(previous, pendingRests, input);
    if (pendingRests.length > 0 && !bridgesRest) flush();
    if (previous !== undefined && previous.tupletSignature !== input.tupletSignature) flush();
    const eventX = input.representative.center.x;
    const previousX = previous?.representative.center.x ?? eventX;
    const crossesRest = !bridgesRest && !bridgedRestInCurrent && previous !== undefined && restRanges.some(
      (range) => range.left < eventX && range.right > previousX,
    );
    const crossesBeat = previous !== undefined &&
      Math.floor((previous.onset + 1e-9) / beatDuration) !== Math.floor((input.onset + 1e-9) / beatDuration);
    const explicitlyContinues = previous !== undefined && explicitlyContinuesPrimaryBeam(previous, input);
    const explicitlyContinuesAcrossBeat = bridgesRest || explicitlyContinues;
    const changesDirection = previous !== undefined && previous.stem.direction !== input.stem.direction;
    const tooFar = previous !== undefined && !explicitlyContinues && Math.abs(eventX - previousX) > context.staffSpace * 8;
    if (crossesRest || (crossesBeat && !explicitlyContinuesAcrossBeat) || changesDirection || tooFar) flush();
    current.push(input);
    if (bridgesRest) bridgedRestInCurrent = true;
    pendingRests = [];
  }
  flush();
  return result;
}

function explicitlyContinuesPrimaryBeam(previous: BeamCandidate, current: BeamCandidate): boolean {
  const previousMarkers = previous.event.kind === "unpitched" ? [] : previous.event.beamMarkers ?? [];
  const currentMarkers = current.event.kind === "unpitched" ? [] : current.event.beamMarkers ?? [];
  return previousMarkers.some((marker) =>
    marker.number === 1 && (marker.value === "begin" || marker.value === "continue") &&
    currentMarkers.some((candidate) => candidate.number === 1 && (candidate.value === "continue" || candidate.value === "end")),
  );
}

function explicitlyBridgesPrimaryBeamRests(previous: BeamCandidate, rests: readonly BeamRestCandidate[], current: BeamCandidate): boolean {
  const previousMarkers = previous.event.kind === "unpitched" ? [] : previous.event.beamMarkers ?? [];
  return rests.length > 0 &&
    rests.every((rest) => rest.tupletSignature === previous.tupletSignature && rest.tupletSignature === current.tupletSignature) &&
    previousMarkers.some((marker) => marker.number === 1 && (marker.value === "begin" || marker.value === "continue")) &&
    rests.every((rest) => rest.event.beamMarkers?.some((marker) => marker.number === 1 && marker.value === "continue") === true) &&
    current.event.kind !== "unpitched" && current.event.beamMarkers?.some((marker) => marker.number === 1 && (marker.value === "continue" || marker.value === "end")) === true;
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
  return (event.kind === "note" || event.kind === "chord") && event[kind] === true;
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

interface LyricAnchorRecord {
  readonly measureIndex: number;
  readonly eventId: string;
  readonly verse: string;
  readonly text: string;
  readonly syllabic?: "single" | "begin" | "middle" | "end";
  readonly extend?: "start" | "continue" | "stop";
  readonly anchor: EventAnchor;
}

function addCrossMeasureContinuationMarks(sourceMeasures: readonly Measure[], geometries: readonly MeasureGeometry[], staffSpace: number, diagnostics: Diagnostic[]): MeasureGeometry[] {
  const resolved = geometries.map((measure) => ({ ...measure, marks: [...measure.marks] }));
  const anchors: LyricAnchorRecord[] = [];
  for (const [measureIndex, measure] of sourceMeasures.entries()) {
    const geometry = geometries[measureIndex];
    if (geometry === undefined) continue;
    const anchorByEvent = new Map(geometry.voices.flatMap((voice) => voice.anchors.map((anchor) => [anchor.eventId, anchor] as const)));
    for (const voice of measure.voices) for (const event of voice.events) {
      if (event.kind !== "note" && event.kind !== "chord") continue;
      const anchor = anchorByEvent.get(event.id);
      if (anchor === undefined) continue;
      for (const lyric of event.lyricSyllables ?? []) anchors.push({ measureIndex, eventId: event.id, ...lyric, anchor });
    }
  }
  const contextFor = (index: number): GeometryMeasureContext | undefined => {
    const measure = sourceMeasures[index];
    const geometry = geometries[index];
    if (measure === undefined || geometry === undefined) return undefined;
    return { originX: geometry.staff.bounds.x, originY: geometry.staff.lineY[4] ?? geometry.staff.top, width: geometry.staff.bounds.width, staffSpace, clef: measure.clef, meter: measure.meter };
  };
  const innerLeft = (geometry: MeasureGeometry): number => geometry.staff.bounds.x + staffSpace * 2;
  const innerRight = (geometry: MeasureGeometry): number => geometry.staff.bounds.x + geometry.staff.bounds.width - staffSpace * 2;
  for (const entry of anchors) {
    const needsExtender = entry.extend === "start" || entry.extend === "continue";
    const needsHyphen = entry.syllabic === "begin" || entry.syllabic === "middle";
    if (!needsExtender && !needsHyphen) continue;
    const localNext = anchors.some((candidate) => candidate.measureIndex === entry.measureIndex && candidate.verse === entry.verse && candidate.anchor.x > entry.anchor.x + staffSpace * 0.25);
    if (localNext) continue;
    const target = anchors.filter((candidate) => candidate.verse === entry.verse && candidate.measureIndex > entry.measureIndex).sort((left, right) => left.measureIndex - right.measureIndex || left.anchor.x - right.anchor.x || left.eventId.localeCompare(right.eventId))[0];
    if (target === undefined || target.measureIndex - entry.measureIndex > 8) {
      if (needsExtender) diagnostics.push({ severity: "warning", code: "GEOMETRY_LYRIC_EXTENDER_UNRESOLVED", message: `Lyric extender for event ${entry.eventId}, verse ${entry.verse} has no bounded cross-measure target` });
      continue;
    }
    const current = resolved[entry.measureIndex];
    const context = contextFor(entry.measureIndex);
    if (needsHyphen && current !== undefined && context !== undefined) {
      const markIndex = current.marks.findIndex((mark) => mark.kind === "lyric" && mark.eventId === entry.eventId && mark.verse === entry.verse);
      if (markIndex >= 0) {
        const lyric = lyricMark(`${entry.eventId}-lyric-cross-measure-${entry.verse}`, `${entry.text}${entry.extend === "start" || entry.extend === "continue" ? " ‾" : ""}`, entry.anchor.x, context, entry.verse, 0);
        const hyphen = { ...lyricMark(`${entry.eventId}-lyric-cross-measure-hyphen-${entry.verse}`, "-", innerRight(current) - staffSpace * 1.2, context, entry.verse, 0), kind: "lyric-hyphen" as const, eventId: entry.eventId };
        const marks = [...current.marks];
        marks[markIndex] = { ...lyric, eventId: entry.eventId };
        marks.push(hyphen);
        resolved[entry.measureIndex] = { ...current, marks, bounds: unionBounds([current.bounds, ...marks.map((mark) => mark.bounds)]) };
      }
    }
    if (needsExtender) for (let index = entry.measureIndex; index <= target.measureIndex; index += 1) {
      const measure = resolved[index];
      const measureContext = contextFor(index);
      if (measure === undefined || measureContext === undefined) continue;
      const fromX = index === entry.measureIndex ? entry.anchor.x + staffSpace : innerLeft(measure);
      const toX = index === target.measureIndex ? target.anchor.x - staffSpace * 1.5 : innerRight(measure);
      const segment = lyricExtenderMark(`${entry.eventId}-lyric-${entry.verse}-cross-segment-${index - entry.measureIndex + 1}`, fromX, toX, measureContext, entry.verse, 0);
      if (segment === undefined) continue;
      const mark = { ...segment, eventId: entry.eventId };
      resolved[index] = { ...measure, marks: [...measure.marks, mark], bounds: unionBounds([measure.bounds, mark.bounds]) };
    }
  }
  for (const [endIndex, measure] of sourceMeasures.entries()) for (const hairpin of (measure.hairpins ?? []).filter((candidate) => candidate.startMeasureId !== undefined)) {
    const startIndex = sourceMeasures.findIndex((candidate) => candidate.id === hairpin.startMeasureId || candidate.id.startsWith(`${hairpin.startMeasureId}-staff-`));
    if (startIndex < 0 || startIndex >= endIndex) {
      diagnostics.push({ severity: "warning", code: "GEOMETRY_HAIRPIN_CONTINUATION_UNRESOLVED", message: `Hairpin ${hairpin.id} has no valid bounded start measure` });
      continue;
    }
    const positionX = (index: number, position: { readonly numerator: number; readonly denominator: number }): number => {
      const context = contextFor(index)!;
      const duration = context.meter.beats / context.meter.beatUnit;
      return context.originX + staffSpace * 2 + Math.max(0, Math.min(1, timingPositionValue(position) / duration)) * (context.width - staffSpace * 4);
    };
    for (let index = startIndex; index <= endIndex; index += 1) {
      const targetMeasure = resolved[index];
      const context = contextFor(index);
      if (targetMeasure === undefined || context === undefined) continue;
      const fromX = index === startIndex ? positionX(startIndex, hairpin.startPosition) : innerLeft(targetMeasure);
      const toX = index === endIndex ? positionX(endIndex, hairpin.endPosition) : innerRight(targetMeasure);
      if (toX <= fromX) continue;
      const segment = hairpinMark({ ...hairpin, id: `${hairpin.id}-segment-${index - startIndex + 1}` }, fromX, toX, context);
      resolved[index] = { ...targetMeasure, marks: [...targetMeasure.marks, segment], bounds: unionBounds([targetMeasure.bounds, segment.bounds]) };
    }
  }
  return resolved;
}

function collectMarks(measure: Measure, voices: readonly VoiceGeometry[], context: GeometryMeasureContext, diagnostics: Diagnostic[]): MarkGeometry[] {
  const anchorByEvent = new Map(voices.flatMap((voice) => voice.anchors.map((anchor) => [anchor.eventId, anchor] as const)));
  const firstX = voices[0]?.anchors[0]?.x ?? context.originX + context.staffSpace * 2;
  const verses = [...new Set(measure.voices.flatMap((voice) => voice.events.flatMap((event) =>
    event.kind === "note" || event.kind === "chord" ? (event.lyricSyllables ?? []).map((lyric) => lyric.verse) : [],
  )))].sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  const lyricLaneContext = verses.length === 0 ? context : { ...context, originY: context.originY + context.staffSpace * (3 + verses.length * 1.2) };
  const lyricAnchors: Array<{ readonly verse: string; readonly x: number }> = [];
  const lyricEntries: Array<{
    readonly eventId: string;
    readonly lyric: NonNullable<NoteEvent["lyricSyllables"]>[number];
    readonly anchorX: number;
    readonly verseIndex: number;
    readonly markIndex: number;
  }> = [];
  for (const voice of measure.voices) for (const event of voice.events) {
    if (event.kind !== "note" && event.kind !== "chord") continue;
    const x = anchorByEvent.get(event.id)?.x ?? firstX;
    for (const lyric of event.lyricSyllables ?? []) lyricAnchors.push({ verse: lyric.verse, x });
  }
  lyricAnchors.sort((left, right) => left.x - right.x || left.verse.localeCompare(right.verse, undefined, { numeric: true }));
  const measureDuration = Math.max(1e-9, context.meter.beats / context.meter.beatUnit);
  const xForPosition = (position: { readonly numerator: number; readonly denominator: number }): number => {
    const ratio = Math.max(0, Math.min(1, timingPositionValue(position) / measureDuration));
    return context.originX + context.staffSpace * 2 + ratio * (context.width - context.staffSpace * 4);
  };
  const marks = (measure.directions ?? []).map((direction, index) => directionMark(direction, direction.kind === "navigation" || direction.onsetPosition === undefined ? firstX + (direction.kind === "navigation" ? index * context.staffSpace * 3.5 : 0) : xForPosition(direction.onsetPosition), direction.placement === "below" ? lyricLaneContext : context));
  let pedalStart: number | undefined;
  for (const direction of measure.directions ?? []) {
    if (direction.kind !== "pedal") continue;
    const x = direction.onsetPosition === undefined ? firstX : xForPosition(direction.onsetPosition);
    if (direction.value === "start") pedalStart = x;
    else if (direction.value === "stop" && pedalStart !== undefined) {
      marks.push(pedalLineMark(`${direction.id}-line`, pedalStart, x, context));
      pedalStart = undefined;
    }
  }
  for (const [index, barline] of (measure.barlines ?? []).entries()) {
    if (barline.ending === undefined) continue;
    marks.push(endingMark(`${measure.id}-ending-${index + 1}`, barline.ending.number, barline.ending.type, context));
  }
  if (measure.voices.some((voice) => voice.events.length > 0)) for (const [index, control] of (measure.navigationControls ?? []).entries()) {
    const label = control.kind === "da-capo"
      ? "D.C."
      : control.kind === "dal-segno"
        ? `D.S.${control.targetId === undefined ? "" : ` al ${control.targetId}`}`
        : control.kind === "to-coda"
          ? `To Coda${control.targetId === undefined ? "" : ` ${control.targetId}`}`
          : "Fine";
    marks.push({ ...textMark(`${measure.id}-navigation-${index + 1}`, label, firstX + index * context.staffSpace * 3.5, context, false), kind: "direction", directionKind: "text" });
  }
  for (const hairpin of (measure.hairpins ?? []).filter((candidate) => candidate.startMeasureId === undefined)) {
    const hairpinContext = hairpin.placement === "above" ? context : lyricLaneContext;
    marks.push(hairpinMark(hairpin, xForPosition(hairpin.startPosition), xForPosition(hairpin.endPosition), hairpinContext));
  }
  for (const symbol of measure.chordSymbols ?? []) {
    const onset = symbol.onsetPosition.numerator / symbol.onsetPosition.denominator;
    const measureDuration = context.meter.beats / context.meter.beatUnit;
    const x = context.originX + context.staffSpace * 2 + Math.max(0, Math.min(1, onset / measureDuration)) * (context.width - context.staffSpace * 4);
    const value = chordSymbolText(symbol);
    marks.push({ ...textMark(symbol.id, value, x, context, false), kind: "chord-symbol" });
  }
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      if (event.kind !== "note" && event.kind !== "chord" && event.kind !== "unpitched") continue;
      const anchorX = anchorByEvent.get(event.id)?.x ?? firstX;
      if (event.kind !== "unpitched" && (event.lyricSyllables?.length ?? 0) > 0) {
        for (const [index, lyric] of (event.lyricSyllables ?? []).entries()) {
          const elision = lyric.elision ?? "";
          const extender = lyric.extend === "start" || lyric.extend === "continue" ? " ‾" : "";
          const verseIndex = Math.max(0, verses.indexOf(lyric.verse));
          const mark = lyricMark(`${event.id}-lyric-${lyric.verse}-${index + 1}`, `${lyric.text}${elision}${extender}`, anchorX, context, lyric.verse, verseIndex);
          const markIndex = marks.length;
          marks.push({ ...mark, eventId: event.id });
          lyricEntries.push({ eventId: event.id, lyric, anchorX, verseIndex, markIndex });
          if (lyric.extend === "start" || lyric.extend === "continue") {
            const next = lyricAnchors.find((candidate) => candidate.verse === lyric.verse && candidate.x > anchorX + context.staffSpace * 0.25);
            const extenderMark = next === undefined ? undefined : lyricExtenderMark(`${event.id}-lyric-${lyric.verse}-extender-${index + 1}`, anchorX + context.staffSpace, next.x - context.staffSpace * 1.5, context, lyric.verse, Math.max(0, verses.indexOf(lyric.verse)));
            if (extenderMark !== undefined) marks.push({ ...extenderMark, eventId: event.id });
          }
        }
      } else if (event.kind !== "unpitched") {
        for (const [index, lyric] of (event.lyrics ?? []).entries()) {
          const mark = lyricMark(`${event.id}-lyric-${index + 1}`, lyric, anchorX, context);
          marks.push({ ...mark, eventId: event.id });
        }
      }
      if (event.kind !== "unpitched" && event.text !== undefined && event.text.length > 0) {
        const mark = textMark(`${event.id}-text`, event.text, anchorX, context, false);
        marks.push({ ...mark, eventId: event.id });
      }
      for (const [index, articulation] of (event.articulations ?? []).entries()) {
        marks.push(articulationMark(`${event.id}-articulation-${index + 1}`, event.id, articulation, anchorX, index, context, event.articulationPlacement ?? "above"));
      }
      if (event.kind !== "unpitched") for (const [index, technique] of (event.stringTechniques ?? []).entries()) {
        marks.push(stringTechniqueMark(`${event.id}-technique-${index + 1}`, event.id, technique, anchorX, (event.articulations?.length ?? 0) + index, context));
      }
    }
  }
  for (const voice of measure.voices) for (const event of voice.events) {
    if (event.fermatas === undefined) continue;
    const anchorX = anchorByEvent.get(event.id)?.x ?? firstX;
    for (const [index, fermata] of event.fermatas.entries()) {
      marks.push(fermataMark(`${event.id}-fermata-${index + 1}`, event.id, fermata.type, fermata.placement, anchorX, index, context));
    }
  }
  for (const voice of measure.voices) {
    let tupletGroup: Array<{ readonly event: ScoreEvent; readonly x: number }> = [];
    const flushTuplet = (): void => {
      const first = tupletGroup[0];
      if (first !== undefined && first.event.tuplet !== undefined) {
        const last = tupletGroup[tupletGroup.length - 1] ?? first;
        marks.push(tupletMark(`${first.event.id}-tuplet`, first.event.id, String(first.event.tuplet.actual), first.x - context.staffSpace * 0.4, last.x + context.staffSpace * 1.6, context));
      }
      tupletGroup = [];
    };
    for (const event of voice.events) {
      if (event.tuplet === undefined) {
        flushTuplet();
        continue;
      }
      const x = anchorByEvent.get(event.id)?.x ?? firstX;
      if (tupletGroup.length > 0) {
        const ratio = tupletGroup[0]?.event.tuplet;
        if (ratio === undefined || ratio.actual !== event.tuplet.actual || ratio.normal !== event.tuplet.normal) flushTuplet();
      }
      tupletGroup.push({ event, x });
    }
    flushTuplet();
  }
  for (const voice of measure.voices) {
    let wavyStart: { readonly event: ScoreEvent; readonly x: number } | undefined;
    const closeWavy = (endX: number): void => {
      if (wavyStart !== undefined) marks.push(wavyLineMark(`${wavyStart.event.id}-wavy-line`, wavyStart.event.id, wavyStart.x - context.staffSpace * 0.2, endX + context.staffSpace * 0.4, context));
      wavyStart = undefined;
    };
    for (const event of voice.events) {
      if (!("wavyLine" in event) || event.wavyLine === undefined) continue;
      const x = anchorByEvent.get(event.id)?.x ?? firstX;
      if (event.wavyLine === "start") {
        closeWavy(x);
        wavyStart = { event, x };
      } else if (event.wavyLine === "stop") {
        closeWavy(x);
      }
    }
    if (wavyStart !== undefined) closeWavy(wavyStart.x + context.staffSpace * 3);
  }
  for (const voice of measure.voices) for (const event of voice.events) {
    if (!("tremolo" in event) || event.tremolo === undefined) continue;
    marks.push(tremoloMark(`${event.id}-tremolo`, event.id, event.tremolo.marks, anchorByEvent.get(event.id)?.x ?? firstX, context));
  }
  for (const voice of measure.voices) for (const event of voice.events) {
    if (!("ornaments" in event) || event.ornaments === undefined) continue;
    const anchorX = anchorByEvent.get(event.id)?.x ?? firstX;
    for (const [index, ornament] of event.ornaments.entries()) {
      marks.push(ornamentMark(`${event.id}-ornament-${index + 1}`, event.id, ornament, anchorX, index, context));
    }
  }
  for (const entry of lyricEntries) {
    const { lyric } = entry;
    if (lyric.syllabic !== "begin" && lyric.syllabic !== "middle") continue;
    const currentMark = marks[entry.markIndex];
    if (currentMark === undefined) continue;
    const next = lyricEntries
      .filter((candidate) => candidate.lyric.verse === lyric.verse && candidate.anchorX > entry.anchorX + context.staffSpace * 0.25)
      .sort((left, right) => left.anchorX - right.anchorX || left.eventId.localeCompare(right.eventId))[0];
    const elision = lyric.elision ?? "";
    const extender = lyric.extend === "start" || lyric.extend === "continue" ? " ‾" : "";
    if (next === undefined) {
      const fallback = lyricMark(currentMark.sourceId, `${lyric.text}-${elision}${extender}`, entry.anchorX, context, lyric.verse, entry.verseIndex);
      marks[entry.markIndex] = { ...fallback, eventId: entry.eventId };
      continue;
    }
    const nextMark = marks[next.markIndex];
    if (nextMark === undefined) continue;
    const gapStart = currentMark.bounds.x + currentMark.bounds.width;
    const gapEnd = nextMark.bounds.x;
    const minimumGap = context.staffSpace * 1.5;
    if (gapEnd - gapStart < minimumGap) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_LYRIC_HYPHEN_UNRESOLVED",
        message: `Lyric hyphen for event ${entry.eventId}, verse ${lyric.verse} has insufficient same-measure space; separator omitted`,
      });
      continue;
    }
    const hyphen = lyricMark(`${currentMark.sourceId}-hyphen`, "-", (gapStart + gapEnd) / 2, context, lyric.verse, entry.verseIndex);
    const placedHyphen: MarkGeometry = { ...hyphen, kind: "lyric-hyphen", eventId: entry.eventId };
    const overlapsLyricGeometry = marks.some((other, index) => {
      if (index === entry.markIndex || index === next.markIndex || (other.kind !== "lyric" && other.kind !== "lyric-hyphen") || other.verse !== lyric.verse) return false;
      return placedHyphen.bounds.x < other.bounds.x + other.bounds.width &&
        placedHyphen.bounds.x + placedHyphen.bounds.width > other.bounds.x &&
        placedHyphen.bounds.y < other.bounds.y + other.bounds.height &&
        placedHyphen.bounds.y + placedHyphen.bounds.height > other.bounds.y;
    });
    if (overlapsLyricGeometry) {
      diagnostics.push({
        severity: "warning",
        code: "GEOMETRY_LYRIC_HYPHEN_UNRESOLVED",
        message: `Lyric hyphen for event ${entry.eventId}, verse ${lyric.verse} collides with same-verse lyric geometry; separator omitted`,
      });
      continue;
    }
    marks.push(placedHyphen);
  }
  return marks;
}

function chordSymbolText(symbol: ChordSymbol): string {
  return chordSymbolLabel(symbol);
}

function resolveCollisionAwareMarks(
  voices: readonly VoiceGeometry[],
  marks: readonly MarkGeometry[],
  context: GeometryMeasureContext,
  diagnostics: Diagnostic[],
): MarkGeometry[] {
  const padding = context.staffSpace * 0.08;
  const fixedGeometry = voices.flatMap((voice) => [
    ...voice.noteheads,
    ...voice.stems,
    ...voice.rests,
    ...voice.accidentals,
    ...voice.dots,
    ...voice.flags,
    ...voice.beams,
  ]).map(({ bounds }) => bounds);
  const isTarget = (mark: MarkGeometry): boolean => mark.kind === "articulation" || mark.kind === "technique" || mark.kind === "chord-symbol" || mark.kind === "hairpin";
  const occupied = [...fixedGeometry, ...marks.filter((mark) => !isTarget(mark)).map((mark) => mark.bounds)];
  const targets = marks.map((mark, index) => ({ mark, index })).filter(({ mark }) => isTarget(mark)).sort((left, right) =>
    left.mark.anchor.x - right.mark.anchor.x || (left.mark.sourceId < right.mark.sourceId ? -1 : left.mark.sourceId > right.mark.sourceId ? 1 : 0),
  );
  const resolved = [...marks];
  const laneLimit = 12;

  for (const { mark: original, index } of targets) {
    let mark = original;
    if (mark.kind === "chord-symbol") {
      const minimumCenter = context.originX + padding + mark.bounds.width / 2;
      const maximumCenter = context.originX + context.width - padding - mark.bounds.width / 2;
      if (minimumCenter > maximumCenter) {
        diagnostics.push({ severity: "warning", code: "GEOMETRY_CHORD_SYMBOL_OVERFLOW", message: `Chord symbol ${mark.sourceId} is wider than its measure` });
        resolved[index] = mark;
        occupied.push(mark.bounds);
        continue;
      }
      const centerX = Math.max(minimumCenter, Math.min(maximumCenter, mark.anchor.x));
      mark = shiftMark(mark, centerX - mark.anchor.x, 0);
    }

    const step = Math.max(mark.bounds.height + padding * 2, context.staffSpace * (mark.kind === "chord-symbol" ? 1.2 : 0.75));
    const offsets = mark.kind === "chord-symbol"
      ? Array.from({ length: laneLimit + 1 }, (_, lane) => -lane * step)
      : articulationLaneOffsets(mark.placement ?? "above", step, laneLimit);
    let placed: MarkGeometry | undefined;
    for (const offset of offsets) {
      const candidate = shiftMark(mark, 0, offset);
      if (!occupied.some((bounds) => rectanglesOverlap(expandRect(candidate.bounds, padding), bounds))) {
        placed = candidate;
        occupied.push(candidate.bounds);
        break;
      }
    }
    if (placed === undefined) {
      const code = mark.kind === "articulation" ? "GEOMETRY_ARTICULATION_PLACEMENT_UNRESOLVED" : mark.kind === "technique" ? "GEOMETRY_STRING_TECHNIQUE_PLACEMENT_UNRESOLVED" : mark.kind === "hairpin" ? "GEOMETRY_HAIRPIN_PLACEMENT_UNRESOLVED" : "GEOMETRY_CHORD_SYMBOL_PLACEMENT_UNRESOLVED";
      diagnostics.push({ severity: "warning", code, message: `${mark.kind} ${mark.sourceId} could not be placed without overlap within ${laneLimit} deterministic lanes` });
      placed = mark;
      occupied.push(mark.bounds);
    }
    resolved[index] = placed;
  }
  return resolved;
}

function articulationLaneOffsets(placement: "above" | "below", step: number, laneLimit: number): number[] {
  return Array.from({ length: laneLimit + 1 }, (_, lane) => (placement === "above" ? -1 : 1) * lane * step);
}

function shiftMark(mark: MarkGeometry, x: number, y: number): MarkGeometry {
  return {
    ...mark,
    anchor: { x: mark.anchor.x + x, y: mark.anchor.y + y },
    bounds: { ...mark.bounds, x: mark.bounds.x + x, y: mark.bounds.y + y },
  };
}

function detectCollisions(voices: readonly VoiceGeometry[], marks: readonly MarkGeometry[], diagnostics: Diagnostic[]): void {
  const items: Array<{ readonly sourceId: string; readonly eventId?: string; readonly bounds: Rect; readonly grace?: boolean }> = voices.flatMap((voice) => [
    ...voice.noteheads.map((item) => ({ sourceId: item.grace ? item.sourceId : item.eventId, eventId: item.eventId, bounds: item.bounds, ...(item.grace ? { grace: true } : {}) })),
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
        code: left.grace === true || right.grace === true ? "GEOMETRY_GRACE_COLLISION" : "GEOMETRY_COLLISION",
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

function expandRect(bounds: Rect, padding: number): Rect {
  return { x: bounds.x - padding, y: bounds.y - padding, width: bounds.width + padding * 2, height: bounds.height + padding * 2 };
}

function unionBounds(bounds: readonly Rect[]): Rect {
  if (bounds.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const minX = Math.min(...bounds.map((item) => item.x));
  const minY = Math.min(...bounds.map((item) => item.y));
  const maxX = Math.max(...bounds.map((item) => item.x + item.width));
  const maxY = Math.max(...bounds.map((item) => item.y + item.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
