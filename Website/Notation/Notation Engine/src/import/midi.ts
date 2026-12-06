import type { Diagnostic } from "../diagnostics.js";
import type { Part, ScoreDocument, ScoreEvent } from "../document/model.js";
import { validateScore } from "../document/model.js";
import { duration, timingPosition, type Pitch, type Tempo } from "../music/primitives.js";

export interface MidiParseResult {
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
}

interface MidiNote { readonly channel: number; readonly note: number; readonly start: number; readonly end: number; }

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
  for (let track = 0; track < trackCount; track += 1) {
    if (offset + 8 > input.byteLength || text(input, offset, 4) !== "MTrk") return failure("MIDI_TRACK_INVALID", `MIDI track ${track + 1} header is invalid`, diagnostics);
    const length = u32(input, offset + 4);
    const start = offset + 8;
    const end = start + length;
    if (end > input.byteLength) return failure("MIDI_TRACK_TRUNCATED", `MIDI track ${track + 1} exceeds the input bounds`, diagnostics);
    parseTrack(input.subarray(start, end), track, notes, tempos, channels, diagnostics, maxEvents);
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
    if (channel === 9) {
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MIDI_PERCUSSION_CHANNEL", message: "MIDI percussion channel 10 is outside this pitched-note import subset" });
      continue;
    }
    const channelNotes = notes.filter((note) => note.channel === channel);
    const measures = Array.from({ length: measureCount }, (_, index) => {
      const tempo = tempoAtTick(sortedTempos, index * measureTicks);
      const measure = {
        id: `midi-part-${channel + 1}-measure-${index + 1}`,
        number: index + 1,
        meter: { beats: 4, beatUnit: 4 } as const,
        clef: { sign: "G", line: 2 } as const,
        keySignature: { fifths: 0, mode: "major" } as const,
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
      const event = { kind: "note" as const, id: `midi-ch${channel + 1}-note-${note.start}-${note.note}`, onsetPosition: timingPosition(note.start % measureTicks, measureTicks), duration: duration(note.end - note.start, 4 * division), pitch: midiPitch(note.note) };
      measure.voices[0]!.events.push(event);
    }
    parts.push({ id: `midi-part-${channel + 1}`, name: `MIDI channel ${channel + 1}`, staves: [{ id: `midi-part-${channel + 1}-staff-1`, name: `MIDI channel ${channel + 1}`, measures }] });
  }
  if (parts.length === 0) return failure("MIDI_NO_SUPPORTED_CHANNELS", "MIDI input contains no supported pitched channels", diagnostics);
  const document: ScoreDocument = { schemaVersion: 1, id: "midi-score", title: "MIDI Import", parts };
  diagnostics.push(...validateScore(document));
  return { document: diagnostics.some(({ severity }) => severity === "error") ? null : document, diagnostics };
}

function parseTrack(bytes: Uint8Array, track: number, notes: MidiNote[], tempos: Map<number, Tempo>, channels: Set<number>, diagnostics: Diagnostic[], maxEvents: number): void {
  let offset = 0; let tick = 0; let running = 0; const active = new Map<string, { channel: number; note: number; start: number }>(); let eventCount = 0;
  while (offset < bytes.length) {
    const delta = readVlq(bytes, offset); if (delta === null) { diagnostics.push({ severity: "error", code: "MIDI_DELTA_INVALID", message: `MIDI track ${track + 1} contains an invalid delta-time` }); return; }
    tick += delta.value; offset = delta.next; if (offset >= bytes.length) break;
    let status = bytes[offset]!; if (status < 0x80) { if (running === 0) { diagnostics.push({ severity: "error", code: "MIDI_RUNNING_STATUS_INVALID", message: `MIDI track ${track + 1} uses running status before a channel event` }); return; } status = running; } else offset += 1;
    eventCount += 1; if (eventCount > maxEvents) { diagnostics.push({ severity: "error", code: "MIDI_EVENT_LIMIT_EXCEEDED", message: `MIDI track ${track + 1} exceeds the event limit` }); return; }
    if (status === 0xff) { if (offset >= bytes.length) return; const type = bytes[offset++]!; const size = readVlq(bytes, offset); if (size === null || size.next + size.value > bytes.length) { diagnostics.push({ severity: "error", code: "MIDI_META_TRUNCATED", message: `MIDI track ${track + 1} meta event is truncated` }); return; } if (type === 0x51 && size.value === 3) { const us = (bytes[size.next]! << 16) | (bytes[size.next + 1]! << 8) | bytes[size.next + 2]!; tempos.set(tick, { beatsPerMinute: 60_000_000 / us, beatUnit: 4 }); } offset = size.next + size.value; continue; }
    if (status === 0xf0 || status === 0xf7) { const size = readVlq(bytes, offset); if (size === null || size.next + size.value > bytes.length) return; offset = size.next + size.value; continue; }
    const kind = status & 0xf0; const channel = status & 0x0f; const dataLength = kind === 0xc0 || kind === 0xd0 ? 1 : 2;
    if (offset + dataLength > bytes.length) { diagnostics.push({ severity: "error", code: "MIDI_EVENT_TRUNCATED", message: `MIDI track ${track + 1} channel event is truncated` }); return; }
    const first = bytes[offset++]!; const second = dataLength === 2 ? bytes[offset++]! : 0; if (kind >= 0x80 && kind <= 0xe0) running = status;
    if (kind === 0x90 && second > 0) { active.set(`${channel}:${first}`, { channel, note: first, start: tick }); channels.add(channel); }
    else if (kind === 0x80 || (kind === 0x90 && second === 0)) { const key = `${channel}:${first}`; const open = active.get(key); if (open !== undefined) { notes.push({ ...open, end: tick }); active.delete(key); channels.add(channel); } }
  }
  for (const open of active.values()) diagnostics.push({ severity: "warning", code: "MIDI_UNCLOSED_NOTE", message: `MIDI note ${open.note} on channel ${open.channel + 1} has no note-off and was omitted` });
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
