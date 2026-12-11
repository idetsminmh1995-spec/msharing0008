import type { Diagnostic } from "../model.js";
import type { DrumMode } from "../mapping/drums.js";
import type { ReadOptions, ReadResult } from "./types.js";

export interface MidiNote {
  readonly track: number;
  readonly channel: number;
  readonly note: number;
  readonly velocity: number;
  readonly startTick: number;
  readonly endTick: number;
}

export interface MidiTempo {
  readonly tick: number;
  readonly microsecondsPerQuarter: number;
}

export interface MidiTimeSignature {
  readonly tick: number;
  readonly numerator: number;
  readonly denominator: number;
}

export interface MidiKeySignature {
  readonly tick: number;
  readonly fifths: number;
  readonly mode: "major" | "minor";
}

export interface MidiProgramChange {
  readonly track: number;
  readonly channel: number;
  readonly tick: number;
  readonly program: number;
  readonly bank?: number;
}

export interface MidiControllerChange {
  readonly track: number;
  readonly channel: number;
  readonly tick: number;
  readonly controller: number;
  readonly value: number;
}

export interface MidiPitchBend {
  readonly track: number;
  readonly channel: number;
  readonly tick: number;
  /** 14-bit value: 0 is the lowest bend, 8192 is centre, 16383 is the highest. */
  readonly value: number;
}

export interface MidiTrack {
  readonly index: number;
  readonly name?: string;
  readonly eventCount: number;
}

export interface MidiFile {
  readonly format: number;
  readonly drumMode?: DrumMode;
  readonly ticksPerQuarter: number;
  readonly tracks: readonly MidiTrack[];
  readonly notes: readonly MidiNote[];
  readonly tempos: readonly MidiTempo[];
  readonly timeSignatures: readonly MidiTimeSignature[];
  readonly keySignatures: readonly MidiKeySignature[];
  readonly programChanges?: readonly MidiProgramChange[];
  readonly controllerChanges?: readonly MidiControllerChange[];
  readonly pitchBends?: readonly MidiPitchBend[];
}

class Reader {
  readonly bytes: Uint8Array;
  offset = 0;

  constructor(bytes: Uint8Array) { this.bytes = bytes; }

  byte(): number {
    if (this.offset >= this.bytes.length) throw new RangeError("Unexpected end of MIDI data");
    return this.bytes[this.offset++]!;
  }

  peek(): number {
    if (this.offset >= this.bytes.length) throw new RangeError("Unexpected end of MIDI data");
    return this.bytes[this.offset]!;
  }

  u16(): number { return (this.byte() << 8) | this.byte(); }
  u32(): number { return ((this.byte() << 24) | (this.byte() << 16) | (this.byte() << 8) | this.byte()) >>> 0; }

  varlen(): number {
    let value = 0;
    for (let count = 0; count < 4; count += 1) {
      const byte = this.byte();
      value = (value << 7) | (byte & 0x7f);
      if ((byte & 0x80) === 0) return value;
    }
    throw new RangeError("MIDI variable-length quantity is too long");
  }

  skip(count: number): void {
    if (this.offset + count > this.bytes.length) throw new RangeError("Unexpected end of MIDI data");
    this.offset += count;
  }
}

function parseTrack(reader: Reader, trackIndex: number, trackEnd: number, notes: MidiNote[], tempos: MidiTempo[], timeSignatures: MidiTimeSignature[], keySignatures: MidiKeySignature[], programChanges: MidiProgramChange[], controllerChanges: MidiControllerChange[], pitchBends: MidiPitchBend[], diagnostics: Diagnostic[], drumMode: { value?: DrumMode }): MidiTrack {
  let tick = 0;
  let runningStatus: number | undefined;
  let name: string | undefined;
  let eventCount = 0;
  const open = new Map<string, { startTick: number; velocity: number }[]>();
  const bankSelect = new Map<string, { msb: number; lsb: number }>();
  while (reader.offset < trackEnd) {
    tick += reader.varlen();
    let status = reader.peek();
    if (status < 0x80) {
      if (runningStatus === undefined) throw new RangeError("MIDI running status has no previous status");
      status = runningStatus;
    } else reader.byte();
    runningStatus = status;
    eventCount += 1;
    if (status === 0xff) {
      const type = reader.byte();
      const length = reader.varlen();
      const start = reader.offset;
      if (type === 0x2f) { reader.skip(length); break; }
      if (type === 0x03) name = new TextDecoder("utf-8", { fatal: false }).decode(reader.bytes.slice(start, start + length)).replace(/\0/g, "").trim();
      if (type === 0x51 && length === 3) {
        const value = (reader.bytes[start]! << 16) | (reader.bytes[start + 1]! << 8) | reader.bytes[start + 2]!;
        if (value > 0) tempos.push({ tick, microsecondsPerQuarter: value });
      }
      if (type === 0x58 && length >= 2) timeSignatures.push({ tick, numerator: reader.bytes[start]!, denominator: 2 ** reader.bytes[start + 1]! });
      if (type === 0x59 && length >= 2) {
        const signed = reader.bytes[start]! > 127 ? reader.bytes[start]! - 256 : reader.bytes[start]!;
        keySignatures.push({ tick, fifths: signed, mode: reader.bytes[start + 1] === 1 ? "minor" : "major" });
      }
      reader.skip(length);
      continue;
    }
    if (status === 0xf0 || status === 0xf7) {
      const length = reader.varlen();
      const start = reader.offset;
      const detected = detectDrumMode(reader.bytes.slice(start, start + length));
      if (detected !== undefined) drumMode.value = detected;
      reader.skip(length);
      runningStatus = undefined;
      continue;
    }
    const kind = status & 0xf0;
    const channel = status & 0x0f;
    if (kind === 0x80 || kind === 0x90) {
      const note = reader.byte();
      const velocity = reader.byte();
      const key = `${channel}:${note}`;
      if (kind === 0x90 && velocity > 0) {
        const pending = open.get(key) ?? [];
        pending.push({ startTick: tick, velocity });
        open.set(key, pending);
      } else {
        const pending = open.get(key);
        const started = pending?.shift();
        if (started !== undefined) {
          notes.push({ track: trackIndex, channel, note, velocity: started.velocity, startTick: started.startTick, endTick: tick });
          if (pending !== undefined && pending.length === 0) open.delete(key);
        }
      }
      continue;
    }
    if (kind === 0xc0) {
      const bank = bankSelect.get(`${channel}`);
      programChanges.push({ track: trackIndex, channel, tick, program: reader.byte(), ...(bank === undefined ? {} : { bank: (bank.msb << 7) | bank.lsb }) });
      continue;
    }
    if (kind === 0xb0) {
      const controller = reader.byte();
      const value = reader.byte();
      controllerChanges.push({ track: trackIndex, channel, tick, controller, value });
      if (controller === 0 || controller === 32) {
        const bank = bankSelect.get(`${channel}`) ?? { msb: 0, lsb: 0 };
        if (controller === 0) bank.msb = value;
        else bank.lsb = value;
        bankSelect.set(`${channel}`, bank);
      }
      continue;
    }
    if (kind === 0xe0) {
      const least = reader.byte();
      const most = reader.byte();
      pitchBends.push({ track: trackIndex, channel, tick, value: (most << 7) | least });
      continue;
    }
    if (kind === 0xa0) { reader.skip(2); continue; }
    if (kind === 0xd0) { reader.skip(1); continue; }
    throw new RangeError(`Unsupported MIDI status 0x${status.toString(16)}`);
  }
  for (const [key, pending] of open) {
    const [channelText, noteText] = key.split(":");
    for (const started of pending) {
      diagnostics.push({ code: "MIDI_NOTE_WITHOUT_END", severity: "warning", message: `Track ${trackIndex} note ${noteText} has no note-off; it closes at the track end` });
      notes.push({ track: trackIndex, channel: Number(channelText), note: Number(noteText), velocity: started.velocity, startTick: started.startTick, endTick: tick });
    }
  }
  return { index: trackIndex, ...(name === undefined ? {} : { name }), eventCount };
}

function containsBytes(bytes: Uint8Array, pattern: readonly number[]): boolean {
  for (let index = 0; index + pattern.length <= bytes.length; index += 1) {
    if (pattern.every((value, offset) => bytes[index + offset] === value)) return true;
  }
  return false;
}

function detectDrumMode(payload: Uint8Array): DrumMode | undefined {
  if (payload[0] === 0x43 && containsBytes(payload, [0x4c, 0x00, 0x00, 0x7e])) return "xg";
  if (payload[0] === 0x41 && containsBytes(payload, [0x40, 0x00, 0x7f])) return "gs";
  if (payload[0] === 0x7e && payload[1] === 0x7f && payload[2] === 0x09) {
    if (payload[3] === 0x03) return "gm2";
    if (payload[3] === 0x01) return "gm";
  }
  return undefined;
}

export function readMidiFile(bytes: Uint8Array, options: ReadOptions = {}): ReadResult {
  const diagnostics: Diagnostic[] = [];
  const maxBytes = options.maxBytes ?? 20_000_000;
  if (bytes.byteLength > maxBytes) return { format: "midi", diagnostics: [{ code: "FILE_TOO_LARGE", severity: "error", message: `File exceeds ${maxBytes} bytes` }] };
  try {
    const reader = new Reader(bytes);
    if (reader.u32() !== 0x4d546864) throw new RangeError("Missing MIDI MThd header");
    const headerLength = reader.u32();
    if (headerLength < 6) throw new RangeError("MIDI header is too short");
    const format = reader.u16();
    const trackCount = reader.u16();
    const division = reader.u16();
    reader.skip(headerLength - 6);
    if ((division & 0x8000) !== 0) return { format: "midi", diagnostics: [{ code: "UNSUPPORTED_MIDI_SMPTE", severity: "error", message: "SMPTE MIDI timing is outside the bounded reader" }] };
    const notes: MidiNote[] = [];
    const tempos: MidiTempo[] = [];
    const timeSignatures: MidiTimeSignature[] = [];
    const keySignatures: MidiKeySignature[] = [];
    const programChanges: MidiProgramChange[] = [];
    const controllerChanges: MidiControllerChange[] = [];
    const pitchBends: MidiPitchBend[] = [];
    const tracks: MidiTrack[] = [];
    const drumMode: { value?: DrumMode } = {};
    for (let index = 0; index < trackCount; index += 1) {
      if (reader.offset + 8 > bytes.length) throw new RangeError("MIDI track chunk is truncated");
      const id = reader.u32();
      const length = reader.u32();
      if (id !== 0x4d54726b) throw new RangeError("Expected a MIDI MTrk chunk");
      const end = reader.offset + length;
      if (end > bytes.length) throw new RangeError("MIDI track length is past the end of the file");
      tracks.push(parseTrack(reader, index, end, notes, tempos, timeSignatures, keySignatures, programChanges, controllerChanges, pitchBends, diagnostics, drumMode));
      reader.offset = end;
    }
    return { format: "midi", midi: { format, ...(drumMode.value === undefined ? {} : { drumMode: drumMode.value }), ticksPerQuarter: division, tracks, notes, tempos, timeSignatures, keySignatures, programChanges, controllerChanges, pitchBends }, diagnostics };
  } catch (error) {
    diagnostics.push({ code: "INVALID_MIDI", severity: "error", message: error instanceof Error ? error.message : String(error) });
    return { format: "midi", diagnostics };
  }
}
