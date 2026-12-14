import { buildPlaybackTimeline } from "../playback/timeline.js";
import type { PlaybackOptions } from "../playback/types.js";
import type { Diagnostic, Instrument, ScoreDocument } from "../model.js";
import { validateScore } from "../validate.js";

export interface MidiExportOptions extends PlaybackOptions {
  readonly trackName?: string;
}

export interface MidiExportResult {
  readonly bytes?: Uint8Array;
  readonly diagnostics: readonly Diagnostic[];
}

interface MidiEvent {
  readonly tick: number;
  readonly order: number;
  readonly bytes: readonly number[];
}

function variableLength(value: number): number[] {
  const clamped = Math.max(0, Math.min(0x0fffffff, Math.round(value)));
  const bytes = [clamped & 0x7f];
  let rest = Math.floor(clamped / 128);
  while (rest > 0) {
    bytes.unshift((rest & 0x7f) | 0x80);
    rest = Math.floor(rest / 128);
  }
  return bytes;
}

function meta(type: number, data: readonly number[]): number[] {
  return [0xff, type, ...variableLength(data.length), ...data];
}

function instrumentFor(score: ScoreDocument, partId: string): Instrument | undefined {
  const part = score.parts.find((candidate) => candidate.id === partId);
  if (part === undefined) return undefined;
  return score.instruments.find((candidate) => candidate.id === part.instrumentId);
}

function channelFor(score: ScoreDocument, partId: string): number {
  const part = score.parts.find((candidate) => candidate.id === partId);
  const instrument = part === undefined ? undefined : instrumentFor(score, part.id);
  return Math.max(0, Math.min(15, instrument?.percussion === true ? 9 : instrument?.midiChannel ?? 0));
}

export function exportMidi(score: ScoreDocument, options: MidiExportOptions = {}): MidiExportResult {
  const validation = validateScore(score);
  if (validation.some((diagnostic) => diagnostic.severity === "error")) return { diagnostics: validation };
  const timeline = buildPlaybackTimeline(score, options);
  const diagnostics: Diagnostic[] = [...validation, ...timeline.diagnostics];
  const events: MidiEvent[] = [];
  const add = (tick: number, order: number, bytes: readonly number[]): void => { events.push({ tick: Math.max(0, Math.round(tick)), order, bytes }); };

  add(0, 0, meta(0x03, [...new TextEncoder().encode(options.trackName ?? "M Sharing Export")]));
  for (const tempo of timeline.tempoEvents) {
    const microseconds = Math.max(1, Math.min(0xffffff, Math.round(tempo.microsecondsPerQuarter)));
    add(tempo.tick, 0, meta(0x51, [(microseconds >> 16) & 0xff, (microseconds >> 8) & 0xff, microseconds & 0xff]));
  }
  for (const time of timeline.timeSignatureEvents) {
    const log2 = Math.log2(time.time.beatUnit);
    const denominator = Number.isFinite(log2) ? Math.max(0, Math.min(31, Math.round(log2))) : 2;
    add(time.tick, 0, meta(0x58, [Math.max(1, Math.min(255, time.time.beats)), denominator, 24, 8]));
  }
  for (const key of timeline.keySignatureEvents) {
    add(key.tick, 0, meta(0x59, [((key.key.fifths % 256) + 256) % 256, key.key.mode === "minor" ? 1 : 0]));
  }
  const seenChannels = new Set<number>();
  for (const part of score.parts) {
    const instrument = instrumentFor(score, part.id);
    const channel = channelFor(score, part.id);
    if (seenChannels.has(channel)) continue;
    seenChannels.add(channel);
    if (instrument?.midiBank !== undefined) {
      const bank = Math.max(0, Math.min(16383, Math.round(instrument.midiBank)));
      add(0, 1, [0xb0 | channel, 0, (bank >> 7) & 0x7f]);
      add(0, 1, [0xb0 | channel, 32, bank & 0x7f]);
    }
    if (instrument?.midiProgram !== undefined) add(0, 1, [0xc0 | channel, Math.max(0, Math.min(127, Math.round(instrument.midiProgram)))]);
    if (instrument?.midiVolume !== undefined) add(0, 1, [0xb0 | channel, 7, Math.max(0, Math.min(127, Math.round(instrument.midiVolume * 127)))]);
    if (instrument?.midiPan !== undefined) add(0, 1, [0xb0 | channel, 10, Math.max(0, Math.min(127, Math.round((instrument.midiPan + 1) * 63.5)))]);
  }
  for (const note of timeline.notes) {
    const channel = Math.max(0, Math.min(15, note.channel));
    const midiNote = Math.max(0, Math.min(127, note.midiNote));
    const velocity = Math.max(1, Math.min(127, Math.round(note.velocity * 127)));
    add(note.startTick, 3, [0x90 | channel, midiNote, velocity]);
    add(note.endTick, 2, [0x80 | channel, midiNote, 0]);
  }
  events.sort((left, right) => left.tick - right.tick || left.order - right.order);
  const track: number[] = [];
  let previousTick = 0;
  for (const event of events) {
    track.push(...variableLength(event.tick - previousTick), ...event.bytes);
    previousTick = event.tick;
  }
  track.push(...variableLength(0), ...meta(0x2f, []));
  const bytes: number[] = [];
  const u16 = (value: number): void => { bytes.push((value >> 8) & 0xff, value & 0xff); };
  const u32 = (value: number): void => { bytes.push((value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff); };
  bytes.push(0x4d, 0x54, 0x68, 0x64);
  u32(6);
  u16(0);
  u16(1);
  u16(Math.max(1, Math.min(0x7fff, timeline.ticksPerQuarter)));
  bytes.push(0x4d, 0x54, 0x72, 0x6b);
  u32(track.length);
  bytes.push(...track);
  return { bytes: new Uint8Array(bytes), diagnostics };
}
