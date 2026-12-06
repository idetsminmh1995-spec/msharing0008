import type { Diagnostic } from "../diagnostics.js";
import type { Part, ScoreDocument, ScoreEvent } from "../document/model.js";
import { validateScore } from "../document/model.js";
import { duration, timingPosition, type Pitch, type Tempo } from "../music/primitives.js";

export interface MidiParseResult {
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
}

interface MidiNote { readonly channel: number; readonly note: number; readonly start: number; readonly end: number; }
interface MidiPercussion { readonly note: number; readonly id: string; readonly name: string; readonly displayStep: Pitch["step"]; readonly displayOctave: number; }

const percussionNotes: readonly MidiPercussion[] = [
  { note: 36, id: "midi-kick", name: "Bass Drum 1", displayStep: "C", displayOctave: 4 },
  { note: 38, id: "midi-snare", name: "Snare", displayStep: "E", displayOctave: 5 },
  { note: 42, id: "midi-closed-hi-hat", name: "Closed Hi-Hat", displayStep: "G", displayOctave: 5 },
  { note: 45, id: "midi-low-tom", name: "Low Tom", displayStep: "D", displayOctave: 5 },
  { note: 46, id: "midi-open-hi-hat", name: "Open Hi-Hat", displayStep: "A", displayOctave: 5 },
  { note: 49, id: "midi-crash", name: "Crash Cymbal", displayStep: "C", displayOctave: 6 },
  { note: 50, id: "midi-high-tom", name: "High Tom", displayStep: "F", displayOctave: 5 },
  { note: 51, id: "midi-ride", name: "Ride Cymbal", displayStep: "D", displayOctave: 6 },
  { note: 54, id: "midi-tambourine", name: "Tambourine", displayStep: "F", displayOctave: 6 },
  { note: 56, id: "midi-cowbell", name: "Cowbell", displayStep: "E", displayOctave: 6 },
  { note: 81, id: "midi-triangle", name: "Triangle", displayStep: "A", displayOctave: 6 },
];

export function parseMidi(input: Uint8Array, maxEvents = 100_000): MidiParseResult {
  const diagnostics: Diagnostic[] = [];
  if (input.byteLength < 14 || text(input, 0, 4) !== "MThd") return failure("MIDI_HEADER_INVALID", "MIDI input must begin with an MThd header", diagnostics);
  const headerLength = u32(input, 4);
  if (headerLength !== 6 || input.byteLength < 14 + headerLength) return failure("MIDI_HEADER_INVALID", "MIDI header length must be exactly 6 bytes", diagnostics);
  const format = u16(input, 8);
  const trackCount = u16(input, 10);
  const division = u16(input, 12);
  if (format > 1 || trackCount === 0 || (division & 0x8000) !== 0 || division === 0) return failure("MIDI_HEADER_UNSUPPORTED", "Only format 0/1 MIDI with positive PPQ division is supported", diagnostics);
  let offset = 14;
  const notes: MidiNote[] = [];
  const tempos = new Map<number, Tempo>();
  const channels = new Set<number>();
  const channelNames = new Map<number, string>();
  for (let track = 0; track < trackCount; track += 1) {
    if (offset + 8 > input.byteLength || text(input, offset, 4) !== "MTrk") return failure("MIDI_TRACK_INVALID", `MIDI track ${track + 1} header is invalid`, diagnostics);
    const length = u32(input, offset + 4);
    const start = offset + 8;
    const end = start + length;
    if (end > input.byteLength) return failure("MIDI_TRACK_TRUNCATED", `MIDI track ${track + 1} exceeds the input bounds`, diagnostics);
    parseTrack(input.subarray(start, end), track, notes, tempos, channels, channelNames, diagnostics, maxEvents);
    if (diagnostics.some(({ severity }) => severity === "error")) return { document: null, diagnostics };
    offset = end;
  }
  if (notes.length === 0) return failure("MIDI_NO_PITCHED_NOTES", "MIDI input contains no closed pitched note events", diagnostics);
  const maxTick = Math.max(...notes.map(({ end }) => end));
  const measureTicks = 4 * division;
  const measureCount = Math.max(1, Math.ceil(maxTick / measureTicks));
  const sortedTempos = [...tempos.entries()].sort(([left], [right]) => left - right);
  for (const [tick] of sortedTempos) {
    if (tick % measureTicks !== 0) {
      diagnostics.push({ severity: "warning", code: "MIDI_TEMPO_CHANGE_MID_MEASURE", message: `MIDI tempo change at tick ${tick} is not representable by the measure-level tempo model` });
    }
  }
  const parts: Part[] = [];
  for (const channel of [...channels].sort((a, b) => a - b)) {
    const channelNotes = notes.filter((note) => note.channel === channel);
    const percussion = channel === 9;
    const partName = channelNames.get(channel) ?? (percussion ? "MIDI Percussion" : `MIDI channel ${channel + 1}`);
    const supportedPercussion = new Map(percussionNotes.map((entry) => [entry.note, entry] as const));
    const measures = Array.from({ length: measureCount }, (_, index) => {
      const tempo = tempoAtTick(sortedTempos, index * measureTicks);
      const measure = {
        id: `midi-part-${channel + 1}-measure-${index + 1}`,
        number: index + 1,
        meter: { beats: 4, beatUnit: 4 } as const,
        clef: percussion ? ({ sign: "percussion", line: 2 } as const) : ({ sign: "G", line: 2 } as const),
        keySignature: percussion ? ({ fifths: 0, mode: "none" } as const) : ({ fifths: 0, mode: "major" } as const),
        voices: [{ id: `midi-channel-${channel + 1}-measure-${index + 1}-voice`, events: [] as ScoreEvent[] }],
      };
      return tempo === undefined ? measure : { ...measure, tempo };
    });
    for (const note of channelNotes) {
      const measureIndex = Math.floor(note.start / measureTicks);
      const measure = measures[measureIndex];
      if (measure === undefined || note.end > (measureIndex + 1) * measureTicks) {
        diagnostics.push({ severity: "warning", code: "MIDI_NOTE_CROSSES_MEASURE", message: `MIDI note ${note.note} crosses the bounded 4/4 measure boundary and was omitted` });
        continue;
      }
      const percussionNote = percussion ? supportedPercussion.get(note.note) : undefined;
      if (percussion && percussionNote === undefined) {
        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MIDI_PERCUSSION_NOTE", message: `MIDI percussion note ${note.note} has no bounded canonical mapping and was omitted` });
        continue;
      }
      const event: ScoreEvent = percussion
        ? { kind: "unpitched", id: `midi-ch${channel + 1}-note-${note.start}-${note.note}`, onsetPosition: timingPosition(note.start % measureTicks, measureTicks), duration: duration(note.end - note.start, 4 * division), displayStep: percussionNote!.displayStep, displayOctave: percussionNote!.displayOctave, instrumentId: percussionNote!.id }
        : { kind: "note", id: `midi-ch${channel + 1}-note-${note.start}-${note.note}`, onsetPosition: timingPosition(note.start % measureTicks, measureTicks), duration: duration(note.end - note.start, 4 * division), pitch: midiPitch(note.note) };
      measure.voices[0]!.events.push(event);
    }
    const instrumentDeclarations = percussion ? percussionNotes.map(({ id, name }) => ({ id, name })) : undefined;
    parts.push({ id: `midi-part-${channel + 1}`, name: partName, staves: [{ id: `midi-part-${channel + 1}-staff-1`, name: partName, measures }], ...(instrumentDeclarations === undefined ? {} : { instrumentDeclarations }) });
  }
  if (parts.length === 0) return failure("MIDI_NO_SUPPORTED_CHANNELS", "MIDI input contains no supported pitched channels", diagnostics);
  const document: ScoreDocument = { schemaVersion: 1, id: "midi-score", title: "MIDI Import", parts };
  diagnostics.push(...validateScore(document));
  return { document: diagnostics.some(({ severity }) => severity === "error") ? null : document, diagnostics };
}

function parseTrack(bytes: Uint8Array, track: number, notes: MidiNote[], tempos: Map<number, Tempo>, channels: Set<number>, channelNames: Map<number, string>, diagnostics: Diagnostic[], maxEvents: number): void {
  let offset = 0; let tick = 0; let running = 0; let trackName: string | undefined; const trackChannels = new Set<number>(); const active = new Map<string, { channel: number; note: number; start: number }>(); let eventCount = 0;
  while (offset < bytes.length) {
    const delta = readVlq(bytes, offset); if (delta === null) { diagnostics.push({ severity: "error", code: "MIDI_DELTA_INVALID", message: `MIDI track ${track + 1} contains an invalid delta-time` }); return; }
    tick += delta.value; offset = delta.next; if (offset >= bytes.length) break;
    let status = bytes[offset]!; if (status < 0x80) { if (running === 0) { diagnostics.push({ severity: "error", code: "MIDI_RUNNING_STATUS_INVALID", message: `MIDI track ${track + 1} uses running status before a channel event` }); return; } status = running; } else offset += 1;
    eventCount += 1; if (eventCount > maxEvents) { diagnostics.push({ severity: "error", code: "MIDI_EVENT_LIMIT_EXCEEDED", message: `MIDI track ${track + 1} exceeds the event limit` }); return; }
    if (status === 0xff) {
      if (offset >= bytes.length) return;
      const type = bytes[offset++]!;
      const size = readVlq(bytes, offset);
      if (size === null || size.next + size.value > bytes.length) { diagnostics.push({ severity: "error", code: "MIDI_META_TRUNCATED", message: `MIDI track ${track + 1} meta event is truncated` }); return; }
      if (type === 0x03 && size.value > 0) {
        try { const value = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(size.next, size.next + size.value)).trim(); if (value.length > 0) trackName = value; }
        catch { diagnostics.push({ severity: "warning", code: "MIDI_TRACK_NAME_INVALID", message: `MIDI track ${track + 1} name is not valid UTF-8 and was ignored` }); }
      } else if (type === 0x51 && size.value === 3) {
        const us = (bytes[size.next]! << 16) | (bytes[size.next + 1]! << 8) | bytes[size.next + 2]!;
        tempos.set(tick, { beatsPerMinute: 60_000_000 / us, beatUnit: 4 });
      } else if (type !== 0x2f) {
        diagnostics.push({ severity: "warning", code: "MIDI_META_UNSUPPORTED", message: `MIDI meta event 0x${type.toString(16).padStart(2, "0")} on track ${track + 1} was ignored` });
      }
      offset = size.next + size.value;
      continue;
    }
    if (status === 0xf0 || status === 0xf7) { const size = readVlq(bytes, offset); if (size === null || size.next + size.value > bytes.length) return; offset = size.next + size.value; continue; }
    const kind = status & 0xf0; const channel = status & 0x0f; const dataLength = kind === 0xc0 || kind === 0xd0 ? 1 : 2;
    if (offset + dataLength > bytes.length) { diagnostics.push({ severity: "error", code: "MIDI_EVENT_TRUNCATED", message: `MIDI track ${track + 1} channel event is truncated` }); return; }
    const first = bytes[offset++]!; const second = dataLength === 2 ? bytes[offset++]! : 0; if (kind >= 0x80 && kind <= 0xe0) running = status;
    if (kind === 0x90 && second > 0) { const key = `${channel}:${first}`; const open = active.get(key); if (open !== undefined) { diagnostics.push({ severity: "warning", code: "MIDI_OVERLAPPING_NOTE", message: `MIDI note ${first} on channel ${channel + 1} overlaps its previous open note` }); if (tick > open.start) notes.push({ ...open, end: tick }); active.delete(key); } active.set(key, { channel, note: first, start: tick }); channels.add(channel); trackChannels.add(channel); }
    else if (kind === 0x80 || (kind === 0x90 && second === 0)) { const key = `${channel}:${first}`; const open = active.get(key); if (open !== undefined) { notes.push({ ...open, end: tick }); active.delete(key); channels.add(channel); trackChannels.add(channel); } }
  }
  for (const open of active.values()) diagnostics.push({ severity: "warning", code: "MIDI_UNCLOSED_NOTE", message: `MIDI note ${open.note} on channel ${open.channel + 1} has no note-off and was omitted` });
  if (trackName !== undefined) for (const channel of trackChannels) if (!channelNames.has(channel)) channelNames.set(channel, trackName);
}

function tempoAtTick(entries: readonly (readonly [number, Tempo])[], tick: number): Tempo | undefined {
  let selected: Tempo | undefined;
  for (const [tempoTick, tempo] of entries) {
    if (tempoTick > tick) break;
    selected = tempo;
  }
  return selected;
}

function midiPitch(value: number): Pitch { const names: Array<[Pitch["step"], number]> = [["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0], ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]]; const [step, alter] = names[value % 12]!; return { step, alter, octave: Math.floor(value / 12) - 1 }; }
function readVlq(bytes: Uint8Array, start: number): { readonly value: number; readonly next: number } | null { let value = 0; let offset = start; for (let count = 0; count < 4; count += 1) { if (offset >= bytes.length) return null; const byte = bytes[offset++]!; value = value * 128 + (byte & 0x7f); if ((byte & 0x80) === 0) return { value, next: offset }; } return null; }
function u16(bytes: Uint8Array, offset: number): number { return (bytes[offset]! << 8) | bytes[offset + 1]!; }
function u32(bytes: Uint8Array, offset: number): number { return (bytes[offset]! * 0x1000000) + (bytes[offset + 1]! << 16) + (bytes[offset + 2]! << 8) + bytes[offset + 3]!; }
function text(bytes: Uint8Array, offset: number, length: number): string { return String.fromCharCode(...bytes.subarray(offset, offset + length)); }
function failure(code: string, message: string, diagnostics: Diagnostic[]): MidiParseResult { diagnostics.push({ severity: "error", code, message }); return { document: null, diagnostics }; }
