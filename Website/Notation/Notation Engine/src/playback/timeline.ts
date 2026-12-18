import { compareFractions, fraction, type Fraction } from "../fraction.js";
import type { Diagnostic, Measure, Part, ScoreDocument, ScoreEvent, Tempo } from "../model.js";
import { pitchToMidi, type Pitch } from "../pitch.js";
import { endingPasses } from "../repeats.js";
import { percussionKeyForNote } from "../mapping/drums.js";
import { dynamicVelocity } from "./dynamics.js";
import type {
  KeySignatureEvent, PlaybackInstrumentChange, PlaybackJump, PlaybackMeasure, PlaybackNote, PlaybackOptions, PlaybackPerformanceEvent, PlaybackTechniqueEvent, PlaybackTimeline, PlaybackTrack,
  TempoEvent, TimeSignatureEvent,
} from "./types.js";

export const TICKS_PER_QUARTER = 960;
const DEFAULT_TEMPO: Tempo = { beatsPerMinute: 120, beatUnit: 4 };
const GRACE_PLAYBACK_TICKS = 60;
const DEFAULT_VELOCITY = 0.8;
const STACCATO_SCALE = 0.5;
const STACCATISSIMO_SCALE = 0.25;
const ACCENT_VELOCITY = 0.15;
const MARCATO_VELOCITY = 0.25;

interface Occurrence {
  readonly measureIndex: number;
  readonly occurrence: number;
  readonly startTick: number;
  readonly durationTicks: number;
  readonly jump?: PlaybackJump;
}

function ticks(value: Fraction, tpq: number, diagnostics: Diagnostic[], path: string): number {
  const numerator = value.numerator * 4 * tpq;
  if (numerator % value.denominator !== 0) {
    diagnostics.push({ code: "NON_INTEGER_TICK", severity: "warning", message: `Duration ${value.numerator}/${value.denominator} does not land on the ${tpq} tick grid`, path });
  }
  return Math.round(numerator / value.denominator);
}

function measureDuration(measure: Measure): Fraction {
  if (measure.length !== undefined) return measure.length;
  const time = measure.attributes?.time;
  if (time !== undefined && time.beats > 0 && time.beatUnit > 0) return fraction(time.beats, time.beatUnit);
  let end = fraction(0, 1);
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      const value = fraction(event.position.numerator * event.duration.denominator + event.duration.numerator * event.position.denominator, event.position.denominator * event.duration.denominator);
      if (compareFractions(value, end) > 0) end = value;
    }
  }
  return end.numerator === 0 ? fraction(4, 4) : end;
}

function swingTiming(startTick: number, durationTicks: number, tpq: number, swing: PlaybackOptions["swing"]): { startTick: number; durationTicks: number } {
  if (swing === undefined) return { startTick, durationTicks };
  const ratio = Math.min(0.9, Math.max(0.5, swing.ratio ?? 2 / 3));
  const unitTicks = Math.max(1, Math.round((tpq * 4) / (swing.unit ?? 8)));
  const pairTicks = unitTicks * 2;
  const offset = ((startTick % pairTicks) + pairTicks) % pairTicks;
  if (Math.abs(offset - pairTicks / 2) > 1 || durationTicks > unitTicks) return { startTick, durationTicks };
  const shift = Math.round((ratio - 0.5) * pairTicks);
  return { startTick: startTick + shift, durationTicks: Math.max(1, Math.min(durationTicks, unitTicks - shift)) };
}

function articulationDurationScale(articulations: readonly string[] | undefined): number {
  if (articulations === undefined) return 1;
  if (articulations.includes("staccatissimo")) return STACCATISSIMO_SCALE;
  if (articulations.includes("staccato")) return STACCATO_SCALE;
  return 1;
}

function articulationVelocity(articulations: readonly string[] | undefined, velocity: number): number {
  if (articulations === undefined) return velocity;
  let result = velocity;
  if (articulations.includes("accent")) result += ACCENT_VELOCITY;
  if (articulations.includes("marcato")) result += MARCATO_VELOCITY;
  return Math.round(Math.min(1, Math.max(0, result)) * 1000) / 1000;
}

function microsecondsPerQuarter(tempo: Tempo): number {
  return Math.round((60_000_000 * tempo.beatUnit) / (tempo.beatsPerMinute * 4));
}

function measureSequence(measures: readonly Measure[], measureTicks: readonly number[], maxMeasures: number, diagnostics: Diagnostic[]): Occurrence[] {
  const result: Occurrence[] = [];
  const ending = endingPasses(measures);
  let cursor = 0;
  let index = 0;
  let steps = 0;
  const repeatStack: { start: number; count: number; times: number; pass: number }[] = [];
  let skipForwardAt = -1;
  let retiredPass: number | undefined;
  const hasNavigationJump = measures.some((measure) => measure.navigation?.some((control) => control.kind === "da-capo" || control.kind === "dal-segno") === true);
  const takenNavigation = new Set<string>();
  let navigationJumped = false;
  let pendingJump: Omit<PlaybackJump, "tick"> | undefined;
  while (index >= 0 && index < measures.length && steps < maxMeasures) {
    const measure = measures[index]!;
    const durationTicks = measureTicks[index] ?? 0;
    const bars = measure.barlines ?? [];
    const forward = bars.find((barline) => barline.location !== "right" && barline.repeat?.direction === "forward");
    if (forward !== undefined) {
      if (skipForwardAt === index) skipForwardAt = -1;
      else {
        repeatStack.push({ start: Math.min(index + (forward.location === "left" ? 0 : 1), measures.length), count: 0, times: 2, pass: 1 });
        retiredPass = undefined;
      }
    }
    const currentPass = repeatStack[repeatStack.length - 1]?.pass ?? retiredPass ?? 1;
    const passes = ending.get(index);
    const skip = passes !== undefined && !passes.includes(currentPass);
    if (!skip) {
      const jump = pendingJump;
      pendingJump = undefined;
      result.push({
        measureIndex: index, occurrence: steps, startTick: cursor, durationTicks,
        ...(jump === undefined ? {} : { jump: { ...jump, tick: cursor } }),
      });
      cursor += durationTicks;
    }
    let next = index + 1;
    let repeatJump = false;
    const backward = bars.find((barline) => barline.location !== "left" && barline.repeat?.direction === "backward");
    if (backward !== undefined) {
      let frame = repeatStack[repeatStack.length - 1];
      if (frame === undefined) {
        frame = { start: 0, count: 0, times: 2, pass: 1 };
        repeatStack.push(frame);
      }
      const times = backward.repeat?.times ?? frame.times;
      frame.times = Number.isInteger(times) && times >= 2 ? times : 2;
      if (frame.count < frame.times - 1) {
        frame.count += 1;
        frame.pass += 1;
        skipForwardAt = frame.start;
        next = frame.start;
        pendingJump = { kind: "repeat", fromMeasureIndex: index, toMeasureIndex: frame.start, fromOccurrence: steps };
        repeatJump = true;
      } else {
        retiredPass = frame.pass;
        repeatStack.pop();
      }
    }
    if (repeatStack.length === 0 && backward === undefined && bars.some((barline) => barline.endings?.some((entry) => entry.type === "stop" || entry.type === "discontinue"))) retiredPass = undefined;
    const navigation = skip ? undefined : measure.navigation?.find((control) => control.kind === "da-capo" || control.kind === "dal-segno" || control.kind === "to-coda" || control.kind === "fine");
    if (navigation !== undefined) {
      if (navigation.kind === "fine") {
        if (!hasNavigationJump || navigationJumped) break;
      }
      if (navigation.kind === "da-capo" || navigation.kind === "dal-segno") {
        const key = `${measure.id}:${navigation.kind}`;
        if (!takenNavigation.has(key)) {
          let target = 0;
          if (navigation.kind === "dal-segno") {
            target = navigation.targetId === undefined ? -1 : measures.findIndex((candidate) => candidate.id === navigation.targetId);
            if (target === -1) diagnostics.push({ code: navigation.targetId === undefined ? "NAVIGATION_TARGET_MISSING" : "NAVIGATION_TARGET_NOT_FOUND", severity: "warning", message: navigation.targetId === undefined ? `${navigation.kind} has no target measure` : `Navigation target ${navigation.targetId} does not name a measure` });
          }
          if (target >= 0) {
            takenNavigation.add(key);
            next = target;
            pendingJump = { kind: navigation.kind, fromMeasureIndex: index, toMeasureIndex: target, fromOccurrence: steps };
            navigationJumped = true;
          }
        }
      }
      if (navigation.kind === "to-coda" && (!hasNavigationJump || navigationJumped)) {
        const key = `${measure.id}:to-coda`;
        if (!takenNavigation.has(key)) {
          if (navigation.targetId !== undefined) {
            const target = measures.findIndex((candidate) => candidate.id === navigation.targetId);
            if (target === -1) diagnostics.push({ code: "NAVIGATION_TARGET_NOT_FOUND", severity: "warning", message: `Navigation target ${navigation.targetId} does not name a measure` });
            else {
              takenNavigation.add(key);
              next = target;
              pendingJump = { kind: "to-coda", fromMeasureIndex: index, toMeasureIndex: target, fromOccurrence: steps };
            }
          } else {
            diagnostics.push({ code: "NAVIGATION_TARGET_MISSING", severity: "warning", message: `${navigation.kind} has no target measure` });
          }
        }
      }
    }
    if (!repeatJump && next === index) {
      diagnostics.push({ code: "PLAYBACK_NAVIGATION_LOOP", severity: "warning", message: `Measure ${measure.id} navigates to itself; playback stops` });
      break;
    }
    index = next;
    steps += 1;
  }
  if (steps >= maxMeasures) diagnostics.push({ code: "PLAYBACK_LIMIT_REACHED", severity: "warning", message: `Playback expansion stopped after ${maxMeasures} measures` });
  return result;
}

function shiftPitchOctaves(pitch: Pitch, octaves: number): Pitch {
  return octaves === 0 ? pitch : { ...pitch, octave: pitch.octave + octaves };
}

function octaveShiftSteps(size: number): number {
  return Math.max(1, Math.round(size / 8));
}

function partIsPercussion(score: ScoreDocument, part: Part): boolean {
  return score.instruments.find((instrument) => instrument.id === part.instrumentId)?.percussion === true;
}

function addNote(
  notes: PlaybackNote[],
  openTies: Map<string, PlaybackNote>,
  input: {
    sourceId: string; partId: string; staffNumber: number; voiceNumber: number; measureIndex: number; measureNumber: string;
    occurrence: number; pitch: PlaybackNote["pitch"]; soundingPitch: PlaybackNote["soundingPitch"]; midiNote: number; startTick: number; durationTicks: number;
    velocity: number; velocityExplicit?: boolean; percussion: boolean; channel: number; tieStart: boolean; tieStop: boolean; instrumentId?: string;
  },
  diagnostics: Diagnostic[],
): void {
  const key = `${input.partId}:${input.staffNumber}:${input.voiceNumber}:${input.pitch.step}:${input.pitch.alter}:${input.pitch.octave}`;
  const existing = openTies.get(key);
  if (input.tieStop && existing !== undefined) {
    const endTick = input.startTick + input.durationTicks;
    const merged: PlaybackNote = { ...existing, durationTicks: Math.max(0, endTick - existing.startTick), endTick: Math.max(existing.endTick, endTick) };
    const position = notes.findIndex((note) => note.id === existing.id);
    if (position >= 0) notes[position] = merged;
    if (input.tieStart) openTies.set(key, merged);
    else openTies.delete(key);
    return;
  }
  if (input.tieStop) diagnostics.push({ code: "UNMATCHED_TIE_STOP", severity: "warning", message: `Tie stop at ${input.sourceId} has no matching start` });
  const note: PlaybackNote = {
    id: `${input.sourceId}@${input.occurrence}`, sourceId: input.sourceId, partId: input.partId, staffNumber: input.staffNumber,
    voiceNumber: input.voiceNumber, measureIndex: input.measureIndex, measureNumber: input.measureNumber, occurrence: input.occurrence,
    pitch: input.pitch, soundingPitch: input.soundingPitch, startTick: input.startTick, durationTicks: input.durationTicks,
    endTick: input.startTick + input.durationTicks, velocity: input.velocity, ...(input.velocityExplicit === true ? { velocityExplicit: true } : {}), channel: input.channel,
    percussion: input.percussion, midiNote: input.midiNote,
    ...(input.instrumentId === undefined ? {} : { instrumentId: input.instrumentId }),
    ...(input.tieStart ? { tieGroup: key } : {}),
  };
  notes.push(note);
  if (input.tieStart) openTies.set(key, note);
}

export function buildPlaybackTimeline(score: ScoreDocument, options: PlaybackOptions = {}): PlaybackTimeline {
  const tpq = options.ticksPerQuarter ?? TICKS_PER_QUARTER;
  const maxMeasures = options.maxMeasures ?? 10_000;
  const velocity = options.defaultVelocity ?? DEFAULT_VELOCITY;
  const diagnostics: Diagnostic[] = [];
  const firstStaff = score.parts[0]?.staves[0];
  const measures = firstStaff?.measures ?? [];
  const measureTicks = measures.map((measure) => ticks(measureDuration(measure), tpq, diagnostics, `measures[${measure.id}]`));
  const occurrences = measureSequence(measures, measureTicks, maxMeasures, diagnostics);
  const notes: PlaybackNote[] = [];
  const techniqueEvents: PlaybackTechniqueEvent[] = [];
  const instrumentChanges: PlaybackInstrumentChange[] = [];
  const tempoEvents: TempoEvent[] = [];
  const timeSignatureEvents: TimeSignatureEvent[] = [];
  const keySignatureEvents: KeySignatureEvent[] = [];
  const openTies = new Map<string, PlaybackNote>();
  const octaveShiftByStaff = new Map<string, number>();
  const velocityByPart = new Map<string, number>();
  const statedDynamicByPart = new Map<string, boolean>();
  const channelByPart = new Map(score.parts.map((part) => {
    const instrument = score.instruments.find((candidate) => candidate.id === part.instrumentId);
    return [part.id, instrument?.percussion === true ? 9 : instrument?.midiChannel ?? 0] as const;
  }));
  const addTechniqueEvents = (
    event: ScoreEvent,
    sourceId: string,
    partId: string,
    staffNumber: number,
    voiceNumber: number,
    measureIndex: number,
    measureNumber: string,
    occurrence: number,
    startTick: number,
    durationTicks: number,
    stringNumber?: number,
    fret?: number,
  ): void => {
    for (const [index, technique] of (event.kind === "rest" ? [] : event.guitarTechniques ?? []).entries()) {
      techniqueEvents.push({
        id: `${sourceId}-technique-${index + 1}`, sourceId, partId, staffNumber, voiceNumber,
        measureIndex, measureNumber, occurrence, kind: technique.kind, tick: startTick,
        endTick: startTick + durationTicks, durationTicks,
        ...(stringNumber === undefined ? {} : { string: stringNumber }),
        ...(fret === undefined ? {} : { fret }),
        ...(technique.alter === undefined ? {} : { alter: technique.alter }),
        ...(technique.number === undefined ? {} : { number: technique.number }),
        ...(technique.type === undefined ? {} : { type: technique.type }),
        ...(technique.direction === undefined ? {} : { direction: technique.direction }),
        ...(technique.hand === undefined ? {} : { hand: technique.hand }),
        ...(technique.text === undefined ? {} : { text: technique.text }),
      });
    }
  };
  let lastTempo = "";
  let lastTime = "";
  let lastKey = "";
  for (const occurrence of occurrences) {
    const measure = measures[occurrence.measureIndex];
    if (measure === undefined) continue;
    const tempo = measure.attributes?.tempo ?? options.defaultTempo ?? DEFAULT_TEMPO;
    const tempoKey = `${tempo.beatsPerMinute}:${tempo.beatUnit}`;
    if (tempoKey !== lastTempo) {
      tempoEvents.push({ tick: occurrence.startTick, microsecondsPerQuarter: microsecondsPerQuarter(tempo), beatsPerMinute: tempo.beatsPerMinute, beatUnit: tempo.beatUnit });
      lastTempo = tempoKey;
    }
    const time = measure.attributes?.time ?? { beats: 4, beatUnit: 4 };
    const timeKey = `${time.beats}:${time.beatUnit}`;
    if (timeKey !== lastTime) {
      timeSignatureEvents.push({ tick: occurrence.startTick, time });
      lastTime = timeKey;
    }
    const key = measure.attributes?.key ?? { fifths: 0 };
    const keyKey = `${key.fifths}:${key.mode ?? "major"}`;
    if (keyKey !== lastKey) {
      keySignatureEvents.push({ tick: occurrence.startTick, key });
      lastKey = keyKey;
    }
    for (const part of score.parts) {
      const percussion = partIsPercussion(score, part);
      const channel = channelByPart.get(part.id) ?? 0;
      const instrumentChangesInMeasure = part.staves
        .flatMap((staff) => staff.measures[occurrence.measureIndex]?.instrumentChanges ?? [])
        .filter((change, index, values) => values.findIndex((candidate) => candidate.id === change.id) === index)
        .sort((left, right) => compareFractions(left.position, right.position));
      for (const change of instrumentChangesInMeasure) {
        const instrument = score.instruments.find((candidate) => candidate.id === change.instrumentId);
        instrumentChanges.push({
          id: `${change.id}@${occurrence.occurrence}`, partId: part.id,
          tick: occurrence.startTick + ticks(change.position, tpq, diagnostics, `${change.id}.position`),
          instrumentId: change.instrumentId, name: change.name,
          ...(change.midiProgram === undefined ? {} : { midiProgram: change.midiProgram }),
          ...(change.midiChannel === undefined ? {} : { midiChannel: change.midiChannel }),
          ...((change.percussion ?? instrument?.percussion) === true ? { percussion: true } : {}),
        });
      }
      const activeInstrumentAt = (position: Fraction): string | undefined => {
        let current = part.instrumentId;
        for (const change of instrumentChangesInMeasure) {
          if (compareFractions(change.position, position) > 0) break;
          current = change.instrumentId;
        }
        return current === part.instrumentId ? undefined : current;
      };
      const dynamicChanges = part.staves
        .flatMap((staff) => staff.measures[occurrence.measureIndex]?.directions ?? [])
        .filter((direction) => direction.kind === "dynamic")
        .map((direction) => ({ position: direction.position, value: direction.value }))
        .sort((left, right) => compareFractions(left.position, right.position));
      const inheritedDynamic = statedDynamicByPart.get(part.id) ?? false;
      const initialVelocity = velocityByPart.get(part.id) ?? velocity;
      const velocityAt = (position: Fraction): number => {
        let current = initialVelocity;
        for (const change of dynamicChanges) {
          if (compareFractions(change.position, position) > 0) break;
          current = dynamicVelocity(change.value, current) ?? current;
        }
        return current;
      };
      let finalVelocity = initialVelocity;
      for (const change of dynamicChanges) finalVelocity = dynamicVelocity(change.value, finalVelocity) ?? finalVelocity;
      velocityByPart.set(part.id, finalVelocity);
      const statedDynamicAt = (position: Fraction): boolean => inheritedDynamic || dynamicChanges.some((change) => compareFractions(change.position, position) <= 0);
      statedDynamicByPart.set(part.id, inheritedDynamic || dynamicChanges.length > 0);
      for (const staff of part.staves) {
        const staffMeasure = staff.measures[occurrence.measureIndex];
        if (staffMeasure === undefined) continue;
        const shiftKey = `${part.id}:${staff.number}`;
        const initialShift = octaveShiftByStaff.get(shiftKey) ?? 0;
        const shiftChanges = (staff.number === 1 ? staffMeasure.directions ?? [] : [])
          .filter((direction) => direction.kind === "ottava" && direction.octaveShift !== undefined && direction.octaveShift.type !== "continue")
          .map((direction) => ({
            position: direction.position,
            octaves: direction.octaveShift?.type === "stop" ? 0 : octaveShiftSteps(direction.octaveShift?.size ?? 8) * (direction.octaveShift?.type === "down" ? -1 : 1),
          }))
          .sort((left, right) => compareFractions(left.position, right.position));
        const shiftAt = (position: Fraction): number => {
          let value = initialShift;
          for (const change of shiftChanges) {
            if (compareFractions(change.position, position) > 0) break;
            value = change.octaves;
          }
          return value;
        };
        let finalShift = initialShift;
        for (const change of shiftChanges) finalShift = change.octaves;
        octaveShiftByStaff.set(shiftKey, finalShift);
        for (const voice of staffMeasure.voices) {
          const events = [...voice.events].sort((left, right) => compareFractions(left.position, right.position));
          for (const event of events) {
            const startTick = occurrence.startTick + ticks(event.position, tpq, diagnostics, `${event.id}.position`);
            const durationTicks = ticks(event.duration, tpq, diagnostics, `${event.id}.duration`);
            // A grace note keeps its own short duration. It leans on the previous
            // beat when there is room; at a bar or score start it plays at the
            // main note's tick instead of being dropped.
            const graceTicks = event.grace === true ? GRACE_PLAYBACK_TICKS : 0;
            if (event.kind === "rest") continue;
            const playbackStart = event.grace === true ? Math.max(0, startTick - graceTicks) : startTick;
            const playbackDuration = event.grace === true ? graceTicks : durationTicks;
            const swung = event.grace === true ? { startTick: playbackStart, durationTicks: playbackDuration } : swingTiming(playbackStart, playbackDuration, tpq, options.swing);
            const marks = event.dynamics;
            const markVelocity = dynamicVelocity(marks?.[marks.length - 1]?.value, velocityAt(event.position));
            const eventVelocity = event.velocity ?? markVelocity ?? velocityAt(event.position);
            const velocityExplicit = event.velocity !== undefined || (marks?.length ?? 0) > 0 || statedDynamicAt(event.position);
            const articulationScale = articulationDurationScale(event.articulations);
            const articulatedDuration = Math.max(1, Math.round(swung.durationTicks * articulationScale));
            const articulatedVelocity = articulationVelocity(event.articulations, eventVelocity);
            const activeInstrument = activeInstrumentAt(event.position);
            if (event.kind === "note") {
              const soundingPitch = shiftPitchOctaves(event.soundingPitch, shiftAt(event.position));
              const percussionKey = percussion ? percussionKeyForNote({ pitch: event.pitch, soundingPitch, ...(event.notehead === undefined ? {} : { notehead: event.notehead }), ...(event.stem === undefined ? {} : { stem: event.stem }) }) : undefined;
              if (percussion && percussionKey === undefined) {
                diagnostics.push({ code: "UNSUPPORTED_PERCUSSION_MAPPING", severity: "warning", message: `Percussion event ${event.id} has no GM drum lane for ${event.pitch.step}${event.pitch.octave}` });
                continue;
              }
              addNote(notes, openTies, {
                sourceId: event.id, partId: part.id, staffNumber: staff.number, voiceNumber: voice.number,
                measureIndex: occurrence.measureIndex, measureNumber: staffMeasure.number, occurrence: occurrence.occurrence,
                pitch: event.pitch, soundingPitch, midiNote: percussion ? percussionKey!.key : pitchToMidi(soundingPitch), startTick: swung.startTick, durationTicks: articulatedDuration, velocity: articulatedVelocity, ...(velocityExplicit ? { velocityExplicit: true } : {}), percussion, channel, ...(activeInstrument === undefined ? {} : { instrumentId: activeInstrument }),
                tieStart: event.tie?.start === true, tieStop: event.tie?.stop === true,
              }, diagnostics);
              addTechniqueEvents(event, event.id, part.id, staff.number, voice.number, occurrence.measureIndex, staffMeasure.number, occurrence.occurrence, swung.startTick, articulatedDuration, event.string, event.fret);
              continue;
            }
            for (const [toneIndex, tone] of event.tones.entries()) {
              const soundingPitch = shiftPitchOctaves(tone.soundingPitch, shiftAt(event.position));
              const percussionKey = percussion ? percussionKeyForNote({ pitch: tone.pitch, soundingPitch, ...(tone.notehead === undefined ? {} : { notehead: tone.notehead }), ...(event.stem === undefined ? {} : { stem: event.stem }) }) : undefined;
              if (percussion && percussionKey === undefined) {
                diagnostics.push({ code: "UNSUPPORTED_PERCUSSION_MAPPING", severity: "warning", message: `Percussion event ${event.id} tone ${toneIndex + 1} has no GM drum lane for ${tone.pitch.step}${tone.pitch.octave}` });
                continue;
              }
              addNote(notes, openTies, {
                sourceId: `${event.id}-tone-${toneIndex + 1}`, partId: part.id, staffNumber: staff.number, voiceNumber: voice.number,
                measureIndex: occurrence.measureIndex, measureNumber: staffMeasure.number, occurrence: occurrence.occurrence,
                pitch: tone.pitch, soundingPitch, midiNote: percussion ? percussionKey!.key : pitchToMidi(soundingPitch), startTick: swung.startTick, durationTicks: articulatedDuration, velocity: articulatedVelocity, ...(velocityExplicit ? { velocityExplicit: true } : {}), percussion, channel, ...(activeInstrument === undefined ? {} : { instrumentId: activeInstrument }),
                tieStart: tone.tie?.start === true, tieStop: tone.tie?.stop === true,
              }, diagnostics);
              addTechniqueEvents(event, `${event.id}-tone-${toneIndex + 1}`, part.id, staff.number, voice.number, occurrence.measureIndex, staffMeasure.number, occurrence.occurrence, swung.startTick, articulatedDuration, tone.string, tone.fret);
            }
          }
        }
      }
    }
  }
  for (const [key, note] of openTies) {
    diagnostics.push({ code: "UNMATCHED_TIE_START", severity: "warning", message: `Tie start ${note.sourceId} has no matching stop` });
    void key;
  }
  notes.sort((left, right) => left.startTick - right.startTick || left.partId.localeCompare(right.partId) || left.staffNumber - right.staffNumber || left.voiceNumber - right.voiceNumber || left.sourceId.localeCompare(right.sourceId));
  const tracks: PlaybackTrack[] = [];
  for (const part of score.parts) {
    for (const staff of part.staves) {
      tracks.push({
        partId: part.id, name: part.name, staffNumber: staff.number,
        ...(part.instrumentId === undefined ? {} : { instrumentId: part.instrumentId }),
        percussion: partIsPercussion(score, part),
        notes: notes.filter((note) => note.partId === part.id && note.staffNumber === staff.number),
      });
    }
  }
  const playbackMeasures: PlaybackMeasure[] = occurrences.map((occurrence) => {
    const measure = measures[occurrence.measureIndex];
    return {
      index: occurrence.measureIndex, number: measure?.number ?? String(occurrence.measureIndex + 1),
      occurrence: occurrence.occurrence, startTick: occurrence.startTick, durationTicks: occurrence.durationTicks,
      ...(occurrence.jump === undefined ? {} : { jump: occurrence.jump }),
    };
  });
  const jumps = occurrences.flatMap((occurrence) => occurrence.jump === undefined ? [] : [occurrence.jump]);
  const durationTicks = occurrences.reduce((end, occurrence) => Math.max(end, occurrence.startTick + occurrence.durationTicks), 0);
  const performanceTicksPerQuarter = score.performanceTicksPerQuarter ?? tpq;
  const performanceEvents: PlaybackPerformanceEvent[] = (score.performance ?? [])
    .map((event) => ({ ...event, tick: Math.round((event.tick * tpq) / performanceTicksPerQuarter) }))
    .sort((left, right) => left.tick - right.tick || left.partId.localeCompare(right.partId) || left.id.localeCompare(right.id));
  techniqueEvents.sort((left, right) => left.tick - right.tick || left.partId.localeCompare(right.partId) || left.sourceId.localeCompare(right.sourceId) || left.kind.localeCompare(right.kind));
  return { version: "0.1.0", ticksPerQuarter: tpq, durationTicks, tempoEvents, timeSignatureEvents, keySignatureEvents, measures: playbackMeasures, ...(jumps.length === 0 ? {} : { jumps }), performanceEvents, ...(techniqueEvents.length === 0 ? {} : { techniqueEvents }), ...(instrumentChanges.length === 0 ? {} : { instrumentChanges }), tracks, notes, diagnostics };
}
