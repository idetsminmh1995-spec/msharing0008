import { fraction, compareFractions } from "../fraction.js";
import { pitch, type Pitch } from "../pitch.js";
import { writtenDurationToFraction, type DurationBase, type WrittenDuration } from "../duration.js";
import {
  makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makeScore,
  makeStaff, makeTempo, makeTime, makeVoice, makeWrittenDuration,
} from "../build.js";
import type { MeasureAttributes, ScoreDocument, ScoreEvent, Voice } from "../model.js";
import type { MidiFile, MidiNote } from "./midi.js";

export interface MidiScoreOptions {
  readonly title?: string;
  readonly maxMeasures?: number;
}

interface NoteGroup {
  readonly track: number;
  readonly channel: number;
  readonly name: string;
  readonly percussion: boolean;
  readonly notes: readonly MidiNote[];
}

const DURATION_BASES: readonly DurationBase[] = [1, 2, 4, 8, 16, 32, 64, 128];

const DRUM_DISPLAY: Readonly<Record<number, { readonly step: Pitch["step"]; readonly octave: number; readonly notehead?: string; readonly stem?: "up" | "down" }>> = {
  35: { step: "F", octave: 4, stem: "down" },
  36: { step: "F", octave: 4, stem: "down" },
  37: { step: "C", octave: 5, stem: "up" },
  38: { step: "C", octave: 5, stem: "up" },
  39: { step: "C", octave: 5, stem: "up" },
  40: { step: "C", octave: 5, stem: "up" },
  41: { step: "A", octave: 4, stem: "down" },
  42: { step: "G", octave: 5, notehead: "x", stem: "up" },
  43: { step: "A", octave: 4, stem: "down" },
  44: { step: "G", octave: 5, notehead: "x", stem: "up" },
  45: { step: "B", octave: 4, stem: "down" },
  46: { step: "G", octave: 5, notehead: "x", stem: "up" },
  47: { step: "B", octave: 4, stem: "down" },
  48: { step: "D", octave: 5, stem: "down" },
  49: { step: "A", octave: 5, notehead: "x", stem: "up" },
  50: { step: "D", octave: 5, stem: "down" },
  51: { step: "F", octave: 5, notehead: "x", stem: "up" },
  52: { step: "A", octave: 5, notehead: "x", stem: "up" },
  53: { step: "F", octave: 5, notehead: "x", stem: "up" },
  54: { step: "B", octave: 5, notehead: "x", stem: "up" },
  55: { step: "A", octave: 5, notehead: "x", stem: "up" },
  56: { step: "B", octave: 5, notehead: "x", stem: "up" },
  57: { step: "A", octave: 5, notehead: "x", stem: "up" },
  58: { step: "B", octave: 5, stem: "up" },
  59: { step: "F", octave: 5, notehead: "x", stem: "up" },
};

function midiPitch(note: number): Pitch {
  const octave = Math.floor(note / 12) - 1;
  const pitchClass = ((note % 12) + 12) % 12;
  const spellings: readonly [Pitch["step"], number][] = [
    ["C", 0], ["C", 1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
    ["F", 1], ["G", 0], ["A", -1], ["A", 0], ["B", -1], ["B", 0],
  ];
  const [step, alter] = spellings[pitchClass]!;
  return pitch(step, alter, octave);
}

function durationForTicks(ticks: number, ticksPerQuarter: number): WrittenDuration | undefined {
  const target = fraction(ticks, ticksPerQuarter * 4);
  let best: { duration: WrittenDuration; value: ReturnType<typeof writtenDurationToFraction> } | undefined;
  for (const base of DURATION_BASES) {
    for (let dots = 0; dots <= 3; dots += 1) {
      const duration = makeWrittenDuration(base, dots === 0 ? {} : { dots });
      const value = writtenDurationToFraction(duration);
      if (compareFractions(value, target) > 0) continue;
      if (best === undefined || compareFractions(value, best.value) > 0) best = { duration, value };
    }
  }
  return best?.duration;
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
    const trackName = midi.tracks[trackIndex]?.name;
    const byChannel = new Map<number, MidiNote[]>();
    for (const note of notes) {
      const list = byChannel.get(note.channel) ?? [];
      list.push(note);
      byChannel.set(note.channel, list);
    }
    for (const [channel, channelNotes] of [...byChannel.entries()].sort((left, right) => left[0] - right[0])) {
      const percussion = channel === 9 || /drum|percussion|kit/i.test(trackName ?? "");
      const suffix = byChannel.size > 1 ? ` · Ch ${channel + 1}` : "";
      groups.push({
        track: trackIndex,
        channel,
        name: percussion ? "Drums" : `${trackName || `Track ${trackIndex + 1}`}${suffix}`,
        percussion,
        notes: channelNotes,
      });
    }
  }
  return groups;
}

function pitchedVoice(notes: readonly MidiNote[], measureStart: number, measureEnd: number, ticksPerQuarter: number, voiceId: string): Voice {
  const byStart = new Map<number, MidiNote[]>();
  for (const note of notes) {
    if (note.startTick < measureStart || note.startTick >= measureEnd) continue;
    const list = byStart.get(note.startTick) ?? [];
    list.push(note);
    byStart.set(note.startTick, list);
  }
  const starts = [...byStart.keys()].sort((left, right) => left - right);
  const events: ScoreEvent[] = [];
  for (const [index, start] of starts.entries()) {
    const group = byStart.get(start)!;
    const next = starts[index + 1] ?? measureEnd;
    const end = Math.min(next, measureEnd, ...group.map((note) => note.endTick));
    const duration = durationForTicks(end - start, ticksPerQuarter);
    if (duration === undefined || end <= start) continue;
    const position = fraction(start - measureStart, ticksPerQuarter * 4);
    const id = `${voiceId}-e${index + 1}`;
    if (group.length === 1) {
      const note = group[0]!;
      events.push(makeNote({ id, position, writtenDuration: duration, pitch: midiPitch(note.note) }));
    } else {
      events.push(makeChord({ id, position, writtenDuration: duration, pitches: group.map((note) => midiPitch(note.note)) }));
    }
  }
  return makeVoice({ id: voiceId, number: 1, events });
}

function percussionDisplayKey(note: MidiNote): string {
  const display = DRUM_DISPLAY[note.note];
  if (display !== undefined) return `${display.step}${display.octave}:${display.notehead ?? ""}`;
  const pitch = midiPitch(note.note);
  return `${pitch.step}${pitch.alter}${pitch.octave}:`;
}

function percussionVoice(notes: readonly MidiNote[], measureStart: number, measureEnd: number, ticksPerQuarter: number, voiceId: string, voiceNumber: number): Voice {
  const seen = new Set<string>();
  const sorted = notes
    .filter((note) => note.startTick >= measureStart && note.startTick < measureEnd)
    .sort((left, right) => left.startTick - right.startTick)
    .filter((note) => {
      const key = `${note.startTick}:${percussionDisplayKey(note)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const events: ScoreEvent[] = [];
  for (const [index, note] of sorted.entries()) {
    const next = sorted[index + 1]?.startTick ?? measureEnd;
    const end = Math.min(next, measureEnd, note.endTick);
    const duration = durationForTicks(end - note.startTick, ticksPerQuarter);
    if (duration === undefined || end <= note.startTick) continue;
    const display = DRUM_DISPLAY[note.note];
    events.push(makeNote({
      id: `${voiceId}-e${index + 1}`,
      position: fraction(note.startTick - measureStart, ticksPerQuarter * 4),
      writtenDuration: duration,
      pitch: display === undefined ? midiPitch(note.note) : pitch(display.step, 0, display.octave),
      ...(display?.notehead === undefined ? {} : { notehead: display.notehead }),
      ...(display?.stem === undefined ? {} : { stem: display.stem }),
    }));
  }
  return makeVoice({ id: voiceId, number: voiceNumber, events });
}

/** Convert a bounded MIDI timeline into a notation preview. */
export function midiToScore(midi: MidiFile, options: MidiScoreOptions = {}): ScoreDocument {
  const ticksPerQuarter = Math.max(1, midi.ticksPerQuarter);
  const time = midi.timeSignatures[0] ?? { numerator: 4, denominator: 4 };
  const beats = Math.max(1, time.numerator);
  const beatUnit = Math.max(1, time.denominator);
  const measureTicks = Math.max(1, Math.round(ticksPerQuarter * beats * 4 / beatUnit));
  const maxEnd = midi.notes.reduce((maximum, note) => Math.max(maximum, note.endTick), 0);
  const measureCount = Math.min(options.maxMeasures ?? 2048, Math.max(1, Math.ceil(maxEnd / measureTicks)));
  const tempo = midi.tempos[0];
  const key = midi.keySignatures[0];
  const attributes: MeasureAttributes = {
    time: makeTime(beats, beatUnit),
    ...(tempo === undefined ? {} : { tempo: makeTempo(Math.round(60_000_000 / tempo.microsecondsPerQuarter), beatUnit) }),
    ...(key === undefined ? {} : { key: makeKey(key.fifths, key.mode) }),
  };
  const groups = groupsOf(midi);
  const parts = groups.map((group, partIndex) => {
    const clef = group.percussion
      ? makeClef("percussion")
      : group.notes.reduce((sum, note) => sum + note.note, 0) / Math.max(1, group.notes.length) < 60
        ? makeClef("F", 4)
        : makeClef("G", 2);
    const measures = Array.from({ length: measureCount }, (_, measureIndex) => {
      const measureStart = measureIndex * measureTicks;
      const measureEnd = measureStart + measureTicks;
      let voices: Voice[];
      if (group.percussion) {
        const byDrum = new Map<number, MidiNote[]>();
        const seen = new Set<string>();
        for (const note of group.notes) {
          if (note.startTick < measureStart || note.startTick >= measureEnd) continue;
          const key = `${note.startTick}:${percussionDisplayKey(note)}`;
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
            `midi-p${partIndex}-m${measureIndex + 1}-v${voiceIndex + 1}`, voiceIndex + 1,
          ));
      } else {
        voices = [pitchedVoice(group.notes, measureStart, measureEnd, ticksPerQuarter, `midi-p${partIndex}-m${measureIndex + 1}-v1`)];
      }
      if (voices.length === 0) voices = [makeVoice({ id: `midi-p${partIndex}-m${measureIndex + 1}-v1`, number: 1, events: [] })];
      return makeMeasure({
        id: `midi-p${partIndex}-m${measureIndex + 1}`,
        number: String(measureIndex + 1),
        ...(measureIndex === 0 ? { attributes: { ...attributes, clef } } : {}),
        voices,
      });
    });
    return makePart({
      id: `midi-p${partIndex}`,
      name: group.name,
      instrumentId: `midi-instrument-${partIndex}`,
      staves: [makeStaff({ id: `midi-p${partIndex}-s1`, number: 1, measures })],
    });
  });
  return makeScore({
    id: "midi-score",
    title: options.title ?? "MIDI preview",
    instruments: parts.map((part, index) => makeInstrument({
      id: `midi-instrument-${index}`,
      name: part.name,
      percussion: groups[index]?.percussion ?? false,
    })),
    parts,
  });
}
