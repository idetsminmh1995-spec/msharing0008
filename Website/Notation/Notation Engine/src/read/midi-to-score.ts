import { fraction, fractionToNumber } from "../fraction.js";
import { singleLineText } from "../text.js";
import { pitch, transposePitch, type Pitch } from "../pitch.js";
import { writtenDurationToFraction, type DurationBase, type WrittenDuration } from "../duration.js";
import {
  makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makeRest, makeScore,
  makeStaff, makeTempo, makeTime, makeVoice, makeWrittenDuration,
} from "../build.js";
import type { Diagnostic, Direction, MeasureAttributes, PerformanceEvent, ScoreDocument, ScoreEvent, StringSetup, Voice } from "../model.js";
import type { MidiFile, MidiNote } from "./midi.js";
import { DRUM_PROFILE, profileForInstrumentName, profileForMidiProgram, type InstrumentProfile } from "../mapping/instruments.js";
import { drumDisplayFor, drumDisplayKey, type DrumMode } from "../mapping/drums.js";
import { finalizeStringFrets, resolveStringSetup } from "../mapping/string-setup.js";

export interface MidiScoreOptions {
  readonly title?: string;
  readonly maxMeasures?: number;
}

interface NoteGroup {
  readonly track: number;
  readonly channel: number;
  readonly name: string;
  readonly percussion: boolean;
  readonly profile: InstrumentProfile;
  readonly program?: number;
  readonly bank?: number;
  readonly volume?: number;
  readonly pan?: number;
  readonly stringSetup?: StringSetup;
  readonly notes: readonly MidiNote[];
}

const DURATION_BASES: readonly DurationBase[] = [1, 2, 4, 8, 16, 32, 64, 128];

const SHARP_SPELLINGS: readonly [Pitch["step"], number][] = [
  ["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0],
  ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0],
];
const FLAT_SPELLINGS: readonly [Pitch["step"], number][] = [
  ["C", 0], ["D", -1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
  ["G", -1], ["G", 0], ["A", -1], ["A", 0], ["B", -1], ["B", 0],
];

function midiPitch(note: number, fifths = 0): Pitch {
  const octave = Math.floor(note / 12) - 1;
  const pitchClass = ((note % 12) + 12) % 12;
  const spellings = fifths < 0 ? FLAT_SPELLINGS : SHARP_SPELLINGS;
  const [step, alter] = spellings[pitchClass]!;
  return pitch(step, alter, octave);
}

export function writtenPitchForMidi(note: MidiNote, profile: InstrumentProfile, fifths = 0): Pitch {
  const sounding = midiPitch(note.note, fifths);
  if (profile.transposeChromatic === 0 && profile.transposeDiatonic === 0) return sounding;
  return transposePitch(sounding, -profile.transposeChromatic, -profile.transposeDiatonic);
}

function durationForTicks(ticks: number, ticksPerQuarter: number): WrittenDuration | undefined {
  const target = fractionToNumber(fraction(ticks, ticksPerQuarter * 4));
  let best: { duration: WrittenDuration; score: number } | undefined;
  for (const base of DURATION_BASES) {
    for (let dots = 0; dots <= 3; dots += 1) {
      const duration = makeWrittenDuration(base, dots === 0 ? {} : { dots });
      const distance = Math.abs(fractionToNumber(writtenDurationToFraction(duration)) - target);
      const score = distance + dots * 0.01;
      if (best === undefined || score < best.score) best = { duration, score };
    }
  }
  return best?.duration;
}

function controllerAt(midi: MidiFile, track: number, channel: number, controller: number, tick: number): number | undefined {
  let latest: number | undefined;
  for (const change of midi.controllerChanges ?? []) {
    if (change.track !== track || change.channel !== channel || change.controller !== controller) continue;
    if (change.tick <= tick) latest = change.value;
  }
  return latest;
}

function programStateAt(midi: MidiFile, track: number, channel: number, tick: number): { program: number; bank?: number } | undefined {
  const changes = (midi.programChanges ?? [])
    .filter((change) => change.track === track && change.channel === channel)
    .sort((left, right) => left.tick - right.tick);
  let state: { program: number; bank?: number } | undefined;
  for (const change of changes) {
    if (change.tick <= tick) state = { program: change.program, ...(change.bank === undefined ? {} : { bank: change.bank }) };
    else break;
  }
  const selected = state ?? changes[0];
  return selected === undefined ? undefined : { program: selected.program, ...(selected.bank === undefined ? {} : { bank: selected.bank }) };
}

function groupsOf(midi: MidiFile): NoteGroup[] {
  const byTrack = new Map<number, MidiNote[]>();
  for (const note of midi.notes) {
    const list = byTrack.get(note.track) ?? [];
    list.push(note);
    byTrack.set(note.track, list);
  }
  const groups: NoteGroup[] = [];
  for (const [trackIndex, notes] of [...byTrack.entries()].sort((left, right) => left[0] - right[0])) {
    const trackName = midi.tracks[trackIndex]?.name === undefined ? undefined : singleLineText(midi.tracks[trackIndex]!.name!);
    const byChannel = new Map<number, MidiNote[]>();
    for (const note of notes) {
      const list = byChannel.get(note.channel) ?? [];
      list.push(note);
      byChannel.set(note.channel, list);
    }
    for (const [channel, channelNotes] of [...byChannel.entries()].sort((left, right) => left[0] - right[0])) {
      const percussion = channel === 9 || /drum|percussion|kit/i.test(trackName ?? "");
      const programGroups = new Map<number | undefined, MidiNote[]>();
      for (const note of channelNotes) {
        const program = percussion ? undefined : programStateAt(midi, trackIndex, channel, note.startTick)?.program;
        const list = programGroups.get(program) ?? [];
        list.push(note);
        programGroups.set(program, list);
      }
      for (const [program, notes] of [...programGroups.entries()].sort((left, right) => (left[0] ?? -1) - (right[0] ?? -1))) {
        const firstTick = notes.reduce((minimum, note) => Math.min(minimum, note.startTick), Number.POSITIVE_INFINITY);
        const atFirst = percussion ? undefined : programStateAt(midi, trackIndex, channel, firstTick);
        const effectiveProgram = program ?? atFirst?.program;
        const bank = atFirst?.program === effectiveProgram ? atFirst?.bank : undefined;
        const profile = percussion
          ? DRUM_PROFILE
          : profileForInstrumentName(trackName) ?? (effectiveProgram === undefined ? profileForMidiProgram(0) : profileForMidiProgram(effectiveProgram));
        const genericName = trackName === undefined || /^Track \d+$/i.test(trackName);
        const suffix = byChannel.size > 1 ? ` · Ch ${channel + 1}` : "";
        const programSuffix = programGroups.size > 1 ? ` · Prog ${(program ?? 0) + 1}` : "";
        const name = percussion ? "Drums" : `${genericName ? profile.name : trackName}${suffix}${programSuffix}`;
        const stringSetup = percussion ? undefined : resolveStringSetup(name, effectiveProgram);
        const volume = percussion ? undefined : controllerAt(midi, trackIndex, channel, 7, firstTick);
        const pan = percussion ? undefined : controllerAt(midi, trackIndex, channel, 10, firstTick);
        groups.push({
          track: trackIndex,
          channel,
          name,
          percussion,
          profile,
          ...(percussion || effectiveProgram === undefined ? {} : { program: effectiveProgram }),
          ...(percussion || bank === undefined ? {} : { bank }),
          ...(volume === undefined ? {} : { volume: volume / 127 }),
          ...(pan === undefined ? {} : { pan: Math.max(-1, Math.min(1, (pan - 64) / 64)) }),
          ...(stringSetup === undefined ? {} : { stringSetup }),
          notes,
        });
      }
    }
  }
  return groups;
}

function pitchedVoices(notes: readonly MidiNote[], measureStart: number, measureEnd: number, ticksPerQuarter: number, voiceId: string, profile: InstrumentProfile, fifths: number): Voice[] {
  const byStart = new Map<number, MidiNote[]>();
  for (const note of notes) {
    if (note.startTick >= measureEnd || note.endTick <= measureStart) continue;
    const start = Math.max(note.startTick, measureStart);
    const list = byStart.get(start) ?? [];
    list.push(note);
    byStart.set(start, list);
  }
  const starts = [...byStart.keys()].sort((left, right) => left - right);
  const lanes: { end: number; groups: { start: number; end: number; notes: MidiNote[] }[] }[] = [];
  for (const start of starts) {
    const group = byStart.get(start)!;
    const end = Math.min(measureEnd, ...group.map((note) => note.endTick));
    if (end <= start) continue;
    let lane = lanes.find((candidate) => candidate.end <= start);
    if (lane === undefined) {
      lane = { end: 0, groups: [] };
      lanes.push(lane);
    }
    lane.groups.push({ start, end, notes: group });
    lane.end = Math.max(lane.end, end);
  }
  return lanes.map((lane, laneIndex) => {
    const events: ScoreEvent[] = [];
    for (const [index, item] of lane.groups.entries()) {
      const duration = durationForTicks(item.end - item.start, ticksPerQuarter);
      if (duration === undefined) continue;
      const position = fraction(item.start - measureStart, ticksPerQuarter * 4);
      const id = `${voiceId}-v${laneIndex + 1}-e${index + 1}`;
      const tieFor = (note: MidiNote): { start?: boolean; stop?: boolean } | undefined => {
        const tie = {
          ...(note.startTick < measureStart ? { stop: true } : {}),
          ...(note.endTick > measureEnd ? { start: true } : {}),
        };
        return Object.keys(tie).length === 0 ? undefined : tie;
      };
      if (item.notes.length === 1) {
        const note = item.notes[0]!;
        const tie = tieFor(note);
        events.push(makeNote({
          id, position, writtenDuration: duration,
          pitch: writtenPitchForMidi(note, profile, fifths),
          soundingPitch: midiPitch(note.note, fifths),
          velocity: note.velocity / 127,
          ...(tie === undefined ? {} : { tie }),
        }));
      } else {
        events.push(makeChord({
          id, position, writtenDuration: duration,
          pitches: item.notes.map((note) => writtenPitchForMidi(note, profile, fifths)),
          soundingPitches: item.notes.map((note) => midiPitch(note.note, fifths)),
          velocity: item.notes.reduce((sum, note) => sum + note.velocity, 0) / item.notes.length / 127,
          toneTies: item.notes.map((note) => tieFor(note)),
        }));
      }
      const next = lane.groups[index + 1];
      const gapEnd = next?.start ?? measureEnd;
      if (item.end < gapEnd) {
        const restDuration = durationForTicks(gapEnd - item.end, ticksPerQuarter);
        if (restDuration !== undefined) {
          events.push(makeRest({
            id: `${voiceId}-v${laneIndex + 1}-r${index + 1}`,
            position: fraction(item.end - measureStart, ticksPerQuarter * 4),
            writtenDuration: restDuration,
          }));
        }
      }
    }
    return makeVoice({ id: `${voiceId}-v${laneIndex + 1}`, number: laneIndex + 1, events });
  });
}

function percussionDisplayKey(note: MidiNote, mode: DrumMode): string {
  const display = drumDisplayFor(note.note, mode);
  if (display !== undefined) {
    return `${display.step}${display.octave}:${display.notehead ?? ""}`;
  }
  const value = midiPitch(note.note);
  return `${value.step}${value.alter}${value.octave}:`;
}

function percussionVoice(notes: readonly MidiNote[], measureStart: number, measureEnd: number, ticksPerQuarter: number, voiceId: string, voiceNumber: number, mode: DrumMode): Voice {
  const seen = new Set<string>();
  const sorted = notes
    .filter((note) => note.startTick >= measureStart && note.startTick < measureEnd)
    .sort((left, right) => left.startTick - right.startTick)
    .filter((note) => {
      const key = `${note.startTick}:${percussionDisplayKey(note, mode)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const collapsed: MidiNote[] = [];
  const collapseTicks = Math.max(1, Math.round(ticksPerQuarter / 8));
  for (const note of sorted) {
    const previous = collapsed.at(-1);
    if (previous !== undefined && note.startTick - previous.startTick <= collapseTicks) continue;
    collapsed.push(note);
  }
  const events: ScoreEvent[] = [];
  const counts = new Map<number, number>();
  for (let index = 1; index < collapsed.length; index += 1) {
    const ticks = collapsed[index]!.startTick - collapsed[index - 1]!.startTick;
    if (ticks > 0) counts.set(ticks, (counts.get(ticks) ?? 0) + 1);
  }
  const gridTicks = [...counts.entries()].sort((left, right) => right[1] - left[1] || left[0] - right[0])[0]?.[0];
  const shortThreshold = ticksPerQuarter / 8;
  const fallbackTicks = gridTicks === undefined ? ticksPerQuarter / 4 : Math.min(gridTicks, ticksPerQuarter);
  for (const [index, note] of collapsed.entries()) {
    // A drum is a one-shot sound. Keep a real MIDI note-off, but replace a
    // very short one with this drum's onset grid: a 16th hi-hat must not
    // become a 32nd-note with extra flags, and a quarter kick must stay a
    // quarter instead of stretching to the next hit two beats later.
    const noteTicks = note.endTick - note.startTick;
    const writtenTicks = noteTicks > 0 && noteTicks >= shortThreshold ? noteTicks : fallbackTicks;
    const following = collapsed[index + 1];
    const end = Math.min(following?.startTick ?? measureEnd, note.startTick + writtenTicks);
    const duration = durationForTicks(end - note.startTick, ticksPerQuarter);
    if (duration === undefined || end <= note.startTick) continue;
    const display = drumDisplayFor(note.note, mode);
    events.push(makeNote({
      id: `${voiceId}-e${index + 1}`,
      position: fraction(note.startTick - measureStart, ticksPerQuarter * 4),
      writtenDuration: duration,
      pitch: display === undefined ? midiPitch(note.note) : pitch(display.step, 0, display.octave),
      soundingPitch: midiPitch(note.note),
      velocity: note.velocity / 127,
      ...(display?.notehead === undefined ? {} : { notehead: display.notehead }),
      ...(display?.stem === undefined ? {} : { stem: display.stem }),
    }));
  }
  return makeVoice({ id: voiceId, number: voiceNumber, events });
}

function ticksForTime(time: { numerator: number; denominator: number }, ticksPerQuarter: number): number {
  const beats = Math.max(1, time.numerator);
  const beatUnit = Math.max(1, time.denominator);
  return Math.max(1, Math.round(ticksPerQuarter * beats * 4 / beatUnit));
}

function latestAt<T extends { tick: number }>(events: readonly T[], tick: number): T | undefined {
  let latest: T | undefined;
  for (const event of events) {
    if (event.tick <= tick && (latest === undefined || event.tick >= latest.tick)) latest = event;
  }
  return latest;
}

function pedalDirectionsForGroup(
  midi: MidiFile,
  group: NoteGroup,
  measureBounds: readonly number[],
  ticksPerQuarter: number,
): Map<number, Direction[]> {
  const result = new Map<number, Direction[]>();
  if (group.percussion) return result;
  const changes = (midi.controllerChanges ?? [])
    .filter((change) => change.track === group.track && change.channel === group.channel && change.controller === 64)
    .sort((left, right) => left.tick - right.tick);
  if (changes.length === 0) return result;
  let pedalOn = false;
  for (let measureIndex = 0; measureIndex < measureBounds.length - 1; measureIndex += 1) {
    const start = measureBounds[measureIndex]!;
    const end = measureBounds[measureIndex + 1]!;
    const directions: Direction[] = [];
    for (const change of changes) {
      if (change.tick < start || change.tick >= end) continue;
      const nextOn = change.value >= 64;
      const type = nextOn ? (pedalOn ? "change" : "start") : "stop";
      directions.push({
        id: `midi-pedal-${measureIndex + 1}-${change.tick}`,
        position: fraction(change.tick - start, ticksPerQuarter * 4),
        kind: "pedal",
        value: type,
        pedal: { type },
      });
      pedalOn = nextOn;
    }
    if (directions.length > 0) result.set(measureIndex, directions);
  }
  return result;
}


const SCORE_TICKS_PER_QUARTER = 960;

function performanceForGroup(midi: MidiFile, group: NoteGroup, partId: string): PerformanceEvent[] {
  if (group.percussion) return [];
  const scale = SCORE_TICKS_PER_QUARTER / midi.ticksPerQuarter;
  const events: PerformanceEvent[] = [];
  for (const change of midi.controllerChanges ?? []) {
    if (change.track !== group.track || change.channel !== group.channel || change.controller !== 1) continue;
    events.push({
      id: `midi-mod-${change.track}-${change.channel}-${change.tick}`,
      partId,
      tick: Math.round(change.tick * scale),
      kind: "modulation",
      value: Math.max(0, Math.min(1, change.value / 127)),
    });
  }
  for (const bend of midi.pitchBends ?? []) {
    if (bend.track !== group.track || bend.channel !== group.channel) continue;
    events.push({
      id: `midi-bend-${bend.track}-${bend.channel}-${bend.tick}`,
      partId,
      tick: Math.round(bend.tick * scale),
      kind: "pitch-bend",
      value: Math.max(-1, Math.min(1, (bend.value - 8192) / 8192)),
    });
  }
  return events;
}

export interface MidiScoreResult {
  readonly score: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

/** Convert a bounded MIDI timeline into a notation preview and report its diagnostics. */
export function midiToScoreWithDiagnostics(midi: MidiFile, options: MidiScoreOptions = {}): MidiScoreResult {
  const mode: DrumMode = midi.drumMode ?? "gm";
  const ticksPerQuarter = Math.max(1, midi.ticksPerQuarter);
  const defaultTime = { numerator: 4, denominator: 4 };
  const timeChanges = [...midi.timeSignatures].sort((left, right) => left.tick - right.tick);
  const changeTicks = [...new Set([
    ...midi.timeSignatures.map((event) => event.tick),
    ...midi.keySignatures.map((event) => event.tick),
    ...midi.tempos.map((event) => event.tick),
  ])].filter((tick) => tick > 0).sort((left, right) => left - right);
  const maxEnd = midi.notes.reduce((maximum, note) => Math.max(maximum, note.endTick), 0);
  const maxMeasures = options.maxMeasures ?? 2048;
  const measureBounds = [0];
  let cursor = 0;
  let timeIndex = 0;
  let activeTime = timeChanges[0] ?? defaultTime;
  while (measureBounds.length - 1 < maxMeasures && cursor < maxEnd) {
    while (timeIndex < timeChanges.length && timeChanges[timeIndex]!.tick <= cursor) {
      activeTime = timeChanges[timeIndex]!;
      timeIndex += 1;
    }
    let end = cursor + ticksForTime(activeTime, ticksPerQuarter);
    const nextChangeTick = changeTicks.find((tick) => tick > cursor && tick < end);
    if (nextChangeTick !== undefined) end = nextChangeTick;
    measureBounds.push(end);
    cursor = end;
  }
  if (measureBounds.length === 1) measureBounds.push(ticksForTime(activeTime, ticksPerQuarter));
  const measureCount = measureBounds.length - 1;
  const groups = groupsOf(midi);
  const parts = groups.map((group, partIndex) => {
    const clef = group.percussion ? makeClef("percussion") : group.profile.clef;
    const pedalByMeasure = pedalDirectionsForGroup(midi, group, measureBounds, ticksPerQuarter);
    const measures = Array.from({ length: measureCount }, (_, measureIndex) => {
      const measureStart = measureBounds[measureIndex]!;
      const measureEnd = measureBounds[measureIndex + 1]!;
      const time = latestAt(timeChanges, measureStart) ?? defaultTime;
      const key = latestAt(midi.keySignatures, measureStart);
      const tempo = latestAt(midi.tempos, measureStart);
      const fifths = key?.fifths ?? 0;
      const attributes: MeasureAttributes = {
        time: makeTime(time.numerator, time.denominator),
        ...(tempo === undefined ? {} : { tempo: makeTempo(Math.round(60_000_000 / tempo.microsecondsPerQuarter), time.denominator) }),
        ...(key === undefined ? {} : { key: makeKey(key.fifths, key.mode) }),
      };
      let voices: Voice[];
      if (group.percussion) {
        const byDrum = new Map<number, MidiNote[]>();
        const seen = new Set<string>();
        for (const note of group.notes) {
          if (note.startTick < measureStart || note.startTick >= measureEnd) continue;
          const key = `${note.startTick}:${percussionDisplayKey(note, mode)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const list = byDrum.get(note.note) ?? [];
          list.push(note);
          byDrum.set(note.note, list);
        }
        voices = [...byDrum.entries()]
          .sort((left, right) => left[0] - right[0])
          .map(([drum, notes], voiceIndex) => percussionVoice(
            notes, measureStart, measureEnd, ticksPerQuarter,
            `midi-p${partIndex}-m${measureIndex + 1}-v${voiceIndex + 1}`, voiceIndex + 1, mode,
          ));
      } else {
        voices = pitchedVoices(group.notes, measureStart, measureEnd, ticksPerQuarter, `midi-p${partIndex}-m${measureIndex + 1}`, group.profile, fifths);
      }
      if (voices.length === 0) {
        const whole = durationForTicks(measureEnd - measureStart, ticksPerQuarter);
        voices = [makeVoice({
          id: `midi-p${partIndex}-m${measureIndex + 1}-v1`,
          number: 1,
          events: whole === undefined ? [] : [makeRest({
            id: `midi-p${partIndex}-m${measureIndex + 1}-r1`,
            position: fraction(0, 1),
            writtenDuration: whole,
          })],
        })];
      }
      const directions = pedalByMeasure.get(measureIndex);
      return makeMeasure({
        id: `midi-p${partIndex}-m${measureIndex + 1}`,
        number: String(measureIndex + 1),
        attributes: { ...attributes, clef },
        voices,
        ...(directions === undefined ? {} : { directions }),
      });
    });
    return makePart({
      id: `midi-p${partIndex}`,
      name: group.name,
      instrumentId: `midi-instrument-${partIndex}`,
      ...(group.stringSetup === undefined ? {} : { stringSetup: group.stringSetup }),
      staves: [makeStaff({ id: `midi-p${partIndex}-s1`, number: 1, measures })],
    });
  });
  const performance = groups
    .flatMap((group, index) => performanceForGroup(midi, group, `midi-p${index}`))
    .sort((left, right) => left.tick - right.tick || left.partId.localeCompare(right.partId) || left.id.localeCompare(right.id));
  const score = makeScore({
    id: "midi-score",
    title: options.title ?? "MIDI preview",
    instruments: parts.map((part, index) => {
      const group = groups[index];
      return makeInstrument({
        id: `midi-instrument-${index}`,
        name: part.name,
        percussion: group?.percussion ?? false,
        ...(group?.program === undefined ? {} : { midiProgram: group.program }),
        ...(group?.bank === undefined ? {} : { midiBank: group.bank }),
        ...(group?.volume === undefined ? {} : { midiVolume: group.volume }),
        ...(group?.pan === undefined ? {} : { midiPan: group.pan }),
        ...(group === undefined ? {} : { midiChannel: group.percussion ? 9 : group.channel }),
      });
    }),
    parts,
    ...(performance.length === 0 ? {} : { performance, performanceTicksPerQuarter: SCORE_TICKS_PER_QUARTER }),
  });
  const finalized = finalizeStringFrets(score, new Map(groups.map((group, index) => [`midi-p${index}`, group.program ?? 0])));
  const diagnostics: Diagnostic[] = [];
  if (midi.notes.length === 0) diagnostics.push({ code: "MIDI_EMPTY", severity: "warning", message: "MIDI has no note events; the preview contains empty measures" });
  else diagnostics.push({ code: "MIDI_PREVIEW_APPROXIMATED", severity: "info", message: "MIDI notation is a generated preview; spelling, voice numbering and beaming are inferred" });
  if (measureCount >= maxMeasures && maxEnd > measureBounds[measureBounds.length - 1]!) {
    diagnostics.push({ code: "MIDI_PREVIEW_LIMIT_REACHED", severity: "warning", message: `MIDI preview stopped after ${measureCount} measures` });
  }
  return { score: finalized.score, diagnostics: [...diagnostics, ...finalized.diagnostics] };
}

/** Convert a bounded MIDI timeline into a notation preview. */
export function midiToScore(midi: MidiFile, options: MidiScoreOptions = {}): ScoreDocument {
  return midiToScoreWithDiagnostics(midi, options).score;
}
