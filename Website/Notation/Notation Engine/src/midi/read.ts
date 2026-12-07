import type { Diagnostic } from "../model.js";
import {
  diagnostic,
  resolveOptions,
  type LossReport,
  type ReadOptions,
  type ReadResult,
} from "../read/types.js";
import {
  MIDI_READER_VERSION,
  type MidiControllerEvent,
  type MidiFile,
  type MidiKeySignatureEvent,
  type MidiMarkerEvent,
  type MidiNote,
  type MidiProgramChangeEvent,
  type MidiTempoEvent,
  type MidiTimeSignatureEvent,
  type MidiTrack,
} from "./types.js";

const HEADER_SIGNATURE = 0x4d546864;
const TRACK_SIGNATURE = 0x4d54726b;
const DEFAULT_MICROSECONDS_PER_QUARTER = 500_000;

interface OpenNote {
  readonly startTick: number;
  readonly velocity: number;
  readonly program: number;
  readonly bank?: number;
}

interface TrackMeta {
  readonly index: number;
  readonly name?: string;
  readonly endTick: number;
  readonly channelPrefixes: readonly number[];
  readonly eventCount: number;
}

interface MidiReaderResult {
  readonly midi?: MidiFile;
  readonly diagnostics: readonly Diagnostic[];
  readonly losses: readonly LossReport[];
}

function roundSeconds(value: number): number {
  return Math.round(value * 1e9) / 1e9;
}

function readU16(bytes: Uint8Array, offset: number): number | undefined {
  if (offset + 2 > bytes.length) return undefined;
  return (bytes[offset]! << 8) | bytes[offset + 1]!;
}

function readU32(bytes: Uint8Array, offset: number): number | undefined {
  if (offset + 4 > bytes.length) return undefined;
  return ((bytes[offset]! << 24) | (bytes[offset + 1]! << 16) | (bytes[offset + 2]! << 8) | bytes[offset + 3]!) >>> 0;
}

function readVlq(bytes: Uint8Array, offset: number, end: number): { readonly value: number; readonly next: number } | undefined {
  let value = 0;
  let count = 0;
  while (offset < end && count < 4) {
    const byte = bytes[offset]!;
    offset += 1;
    value = (value << 7) | (byte & 0x7f);
    count += 1;
    if ((byte & 0x80) === 0) return { value, next: offset };
  }
  return undefined;
}

function decodeText(bytes: Uint8Array, start: number, end: number): string {
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(start, end));
}

function isMidiFileBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && readU32(bytes, 0) === HEADER_SIGNATURE;
}

class MidiReader {
  private readonly bytes: Uint8Array;
  private readonly limits: Required<Omit<ReadOptions, "filename">>;
  private readonly diagnostics: Diagnostic[] = [];
  private readonly losses: LossReport[] = [];
  private readonly notes: MidiNote[] = [];
  private readonly tempos: MidiTempoEvent[] = [];
  private readonly timeSignatures: MidiTimeSignatureEvent[] = [];
  private readonly keySignatures: MidiKeySignatureEvent[] = [];
  private readonly controllers: MidiControllerEvent[] = [];
  private readonly programChanges: MidiProgramChangeEvent[] = [];
  private readonly markers: MidiMarkerEvent[] = [];
  private readonly trackMeta: TrackMeta[] = [];
  private format: 0 | 1 = 0;
  private ticksPerQuarter = 480;
  private eventCount = 0;

  constructor(bytes: Uint8Array, options: ReadOptions | undefined) {
    this.bytes = bytes;
    this.limits = {
      maxInputBytes: options?.maxInputBytes ?? 32 * 1024 * 1024,
      maxXmlDepth: options?.maxXmlDepth ?? 100,
      maxXmlNodes: options?.maxXmlNodes ?? 200_000,
      maxXmlTextBytes: options?.maxXmlTextBytes ?? 16 * 1024 * 1024,
      maxZipEntries: options?.maxZipEntries ?? 2_000,
      maxZipUncompressedBytes: options?.maxZipUncompressedBytes ?? 64 * 1024 * 1024,
      maxMeasures: options?.maxMeasures ?? 10_000,
      maxEvents: options?.maxEvents ?? 500_000,
      maxMidiTracks: options?.maxMidiTracks ?? 128,
      maxMidiEvents: options?.maxMidiEvents ?? 1_000_000,
      maxMidiTicks: options?.maxMidiTicks ?? 2_000_000_000,
      maxAbcLines: options?.maxAbcLines ?? 10_000,
      maxAbcLineLength: options?.maxAbcLineLength ?? 10_000,
    };
  }

  read(): MidiReaderResult {
    if (!isMidiFileBytes(this.bytes)) {
      return { diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "The input is not a Standard MIDI File")], losses: [] };
    }
    const headerLength = readU32(this.bytes, 4);
    if (headerLength === undefined || headerLength < 6) {
      return { diagnostics: [diagnostic("MALFORMED_MIDI", "The MIDI header is truncated")], losses: [] };
    }
    const format = readU16(this.bytes, 8);
    const trackCount = readU16(this.bytes, 10);
    const division = readU16(this.bytes, 12);
    if (format === undefined || trackCount === undefined || division === undefined) {
      return { diagnostics: [diagnostic("MALFORMED_MIDI", "The MIDI header is truncated")], losses: [] };
    }
    if (format !== 0 && format !== 1) {
      return { diagnostics: [diagnostic("UNSUPPORTED_MIDI_FORMAT", `MIDI format ${format} is not supported`)], losses: [] };
    }
    this.format = format;
    if ((division & 0x8000) !== 0) {
      return { diagnostics: [diagnostic("UNSUPPORTED_SMPTE_DIVISION", "SMPTE MIDI time division is not supported")], losses: [] };
    }
    if (division === 0) return { diagnostics: [diagnostic("INVALID_MIDI_DIVISION", "MIDI ticks per quarter must be positive")], losses: [] };
    this.ticksPerQuarter = division;
    if (trackCount > this.limits.maxMidiTracks) {
      return { diagnostics: [diagnostic("MIDI_TRACK_LIMIT_EXCEEDED", `MIDI has more than ${this.limits.maxMidiTracks} tracks`)], losses: [] };
    }
    let offset = 8 + headerLength;
    if (offset > this.bytes.length) return { diagnostics: [diagnostic("TRUNCATED_MIDI", "The MIDI header extends past the file")], losses: [] };
    for (let trackIndex = 0; trackIndex < trackCount; trackIndex += 1) {
      if (offset + 8 > this.bytes.length || readU32(this.bytes, offset) !== TRACK_SIGNATURE) {
        this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} is missing or truncated`));
        break;
      }
      const length = readU32(this.bytes, offset + 4);
      if (length === undefined) {
        this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} length is truncated`));
        break;
      }
      const dataStart = offset + 8;
      const dataEnd = dataStart + length;
      if (dataEnd > this.bytes.length) {
        this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} extends past the file`));
        break;
      }
      this.parseTrack(trackIndex, dataStart, dataEnd);
      offset = dataEnd;
    }
    if (this.trackMeta.length < trackCount) this.diagnostics.push(diagnostic("MIDI_TRACK_COUNT_MISMATCH", "Fewer MIDI tracks were read than the header declares", undefined, "warning"));
    return this.finish();
  }

  private parseTrack(trackIndex: number, start: number, end: number): void {
    let offset = start;
    let tick = 0;
    let runningStatus: number | undefined;
    let name: string | undefined;
    const channelPrefixes = new Set<number>();
    const currentProgram = new Array<number>(16).fill(0);
    const bankMsb = new Array<number | undefined>(16).fill(undefined);
    const bankLsb = new Array<number | undefined>(16).fill(undefined);
    const openNotes = new Map<string, OpenNote[]>();
    const occurrence = new Map<string, number>();
    let trackEventCount = 0;
    let stopped = false;
    while (offset < end && !stopped) {
      const delta = readVlq(this.bytes, offset, end);
      if (delta === undefined) {
        this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has an invalid delta time`));
        break;
      }
      offset = delta.next;
      tick += delta.value;
      if (tick > this.limits.maxMidiTicks) {
        this.diagnostics.push(diagnostic("MIDI_TICK_LIMIT_EXCEEDED", `MIDI track ${trackIndex} exceeds ${this.limits.maxMidiTicks} ticks`));
        break;
      }
      if (offset >= end) {
        this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} ends before an event`));
        break;
      }
      let status = this.bytes[offset]!;
      if (status < 0x80) {
        if (runningStatus === undefined) {
          this.diagnostics.push(diagnostic("MALFORMED_MIDI", `MIDI track ${trackIndex} uses running status without a status byte`));
          break;
        }
        status = runningStatus;
      } else {
        offset += 1;
        if (status < 0xf0) runningStatus = status;
      }
      if (status === 0xff) {
        if (offset >= end) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated meta event`));
          break;
        }
        const type = this.bytes[offset]!;
        offset += 1;
        const length = readVlq(this.bytes, offset, end);
        if (length === undefined) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated meta length`));
          break;
        }
        offset = length.next;
        const dataEnd = offset + length.value;
        if (dataEnd > end) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a meta event past its end`));
          break;
        }
        const ended = this.parseMeta(trackIndex, tick, type, offset, dataEnd, (value) => { name = value; }, channelPrefixes);
        offset = dataEnd;
        if (ended) stopped = true;
      } else if (status === 0xf0 || status === 0xf7) {
        const length = readVlq(this.bytes, offset, end);
        if (length === undefined) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated SysEx length`));
          break;
        }
        offset = length.next + length.value;
        if (offset > end) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a SysEx event past its end`));
          break;
        }
        this.losses.push({ code: "SYSEX_NOT_REPRESENTED", message: "SysEx data is not represented", path: `tracks[${trackIndex}]` });
      } else if (status >= 0xf0) {
        this.losses.push({ code: "UNSUPPORTED_MIDI_EVENT", message: `MIDI status 0x${status.toString(16)} is not represented`, path: `tracks[${trackIndex}]` });
        break;
      } else {
        const command = status & 0xf0;
        const channel = status & 0x0f;
        const dataLength = command === 0xc0 || command === 0xd0 ? 1 : 2;
        if (offset + dataLength > end) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated channel event`));
          break;
        }
        const first = this.bytes[offset]!;
        const second = dataLength === 2 ? this.bytes[offset + 1]! : 0;
        offset += dataLength;
        if (first >= 0x80 || second >= 0x80) {
          this.diagnostics.push(diagnostic("MALFORMED_MIDI", `MIDI track ${trackIndex} has a data byte with the high bit set`));
          break;
        }
        if (command === 0x80) {
          this.closeNote(trackIndex, channel, first, second, tick, openNotes, occurrence);
        } else if (command === 0x90) {
          if (second === 0) this.closeNote(trackIndex, channel, first, 0, tick, openNotes, occurrence);
          else this.openNote(trackIndex, channel, first, second, tick, currentProgram, bankMsb, bankLsb, openNotes);
        } else if (command === 0xa0) {
          this.losses.push({ code: "AFTERTOUCH_NOT_REPRESENTED", message: "Polyphonic aftertouch is not represented", path: `tracks[${trackIndex}]` });
        } else if (command === 0xb0) {
          this.controllers.push({ track: trackIndex, tick, time: 0, channel, controller: first, value: second });
          if (first === 0) bankMsb[channel] = second;
          else if (first === 32) bankLsb[channel] = second;
          else if (first === 120 || first === 123) this.closeAllNotes(trackIndex, channel, tick, openNotes, occurrence);
        } else if (command === 0xc0) {
          currentProgram[channel] = first;
          const bank = bankMsb[channel] === undefined && bankLsb[channel] === undefined
            ? undefined
            : ((bankMsb[channel] ?? 0) << 7) | (bankLsb[channel] ?? 0);
          this.programChanges.push({ track: trackIndex, tick, time: 0, channel, program: first, ...(bank === undefined ? {} : { bank }) });
        } else if (command === 0xd0) {
          this.losses.push({ code: "CHANNEL_AFTERTOUCH_NOT_REPRESENTED", message: "Channel aftertouch is not represented", path: `tracks[${trackIndex}]` });
        } else {
          this.losses.push({ code: "PITCH_BEND_NOT_REPRESENTED", message: "Pitch bend is not represented", path: `tracks[${trackIndex}]` });
        }
      }
      trackEventCount += 1;
      this.eventCount += 1;
      if (this.eventCount > this.limits.maxMidiEvents) {
        this.diagnostics.push(diagnostic("MIDI_EVENT_LIMIT_EXCEEDED", `MIDI has more than ${this.limits.maxMidiEvents} events`));
        break;
      }
    }
    for (const [key, queue] of openNotes) {
      const parts = key.split(":");
      const channel = Number(parts[1]);
      const pitch = Number(parts[2]);
      for (const open of queue) {
        this.createNote(trackIndex, channel, pitch, open, tick, 0, occurrence);
      }
      if (queue.length > 0) this.diagnostics.push(diagnostic("UNTERMINATED_NOTE", `MIDI note ${pitch} on channel ${channel} has no note off`, `tracks[${trackIndex}]`, "warning"));
    }
    openNotes.clear();
    this.trackMeta.push({
      index: trackIndex,
      ...(name === undefined ? {} : { name }),
      endTick: tick,
      channelPrefixes: [...channelPrefixes].sort((left, right) => left - right),
      eventCount: trackEventCount,
    });
  }

  private parseMeta(
    trackIndex: number,
    tick: number,
    type: number,
    start: number,
    end: number,
    setName: (value: string) => void,
    channelPrefixes: Set<number>,
  ): boolean {
    const data = this.bytes.subarray(start, end);
    if (type === 0x2f) return true;
    if (type === 0x51) {
      if (data.length < 3) {
        this.diagnostics.push(diagnostic("MALFORMED_MIDI", "A MIDI tempo event is truncated", `tracks[${trackIndex}]`));
        return false;
      }
      const microsecondsPerQuarter = (data[0]! << 16) | (data[1]! << 8) | data[2]!;
      if (microsecondsPerQuarter === 0) {
        this.diagnostics.push(diagnostic("INVALID_MIDI_TEMPO", "A MIDI tempo of zero is invalid", `tracks[${trackIndex}]`));
        return false;
      }
      this.tempos.push({ track: trackIndex, tick, time: 0, microsecondsPerQuarter, beatsPerMinute: 60_000_000 / microsecondsPerQuarter });
      return false;
    }
    if (type === 0x58) {
      if (data.length < 2) {
        this.diagnostics.push(diagnostic("MALFORMED_MIDI", "A MIDI time signature is truncated", `tracks[${trackIndex}]`));
        return false;
      }
      this.timeSignatures.push({
        track: trackIndex,
        tick,
        time: 0,
        numerator: data[0]!,
        denominator: 2 ** data[1]!,
        clocksPerClick: data[2] ?? 24,
        thirtySeconds: data[3] ?? 8,
      });
      return false;
    }
    if (type === 0x59) {
      if (data.length < 2) {
        this.diagnostics.push(diagnostic("MALFORMED_MIDI", "A MIDI key signature is truncated", `tracks[${trackIndex}]`));
        return false;
      }
      this.keySignatures.push({
        track: trackIndex,
        tick,
        time: 0,
        sharpsFlats: data[0]! >= 128 ? data[0]! - 256 : data[0]!,
        majorMinor: data[1] === 1 ? "minor" : "major",
      });
      return false;
    }
    if (type === 0x03) {
      setName(decodeText(this.bytes, start, end));
      return false;
    }
    if (type === 0x06) {
      this.markers.push({ track: trackIndex, tick, time: 0, text: decodeText(this.bytes, start, end) });
      return false;
    }
    if (type === 0x20) {
      if (data.length > 0) channelPrefixes.add(data[0]!);
      return false;
    }
    if (type === 0x04 || type === 0x01 || type === 0x05 || type === 0x07) {
      this.losses.push({ code: "TEXT_META_NOT_REPRESENTED", message: `MIDI meta 0x${type.toString(16)} is not represented`, path: `tracks[${trackIndex}]` });
      return false;
    }
    this.losses.push({ code: "UNSUPPORTED_META_EVENT", message: `MIDI meta 0x${type.toString(16)} is not represented`, path: `tracks[${trackIndex}]` });
    return false;
  }

  private openNote(
    trackIndex: number,
    channel: number,
    pitch: number,
    velocity: number,
    tick: number,
    currentProgram: readonly number[],
    bankMsb: readonly (number | undefined)[],
    bankLsb: readonly (number | undefined)[],
    openNotes: Map<string, OpenNote[]>,
  ): void {
    const bank = bankMsb[channel] === undefined && bankLsb[channel] === undefined
      ? undefined
      : ((bankMsb[channel] ?? 0) << 7) | (bankLsb[channel] ?? 0);
    const key = `${trackIndex}:${channel}:${pitch}`;
    const queue = openNotes.get(key) ?? [];
    queue.push({ startTick: tick, velocity, program: currentProgram[channel] ?? 0, ...(bank === undefined ? {} : { bank }) });
    openNotes.set(key, queue);
  }

  private closeNote(
    trackIndex: number,
    channel: number,
    pitch: number,
    releaseVelocity: number,
    tick: number,
    openNotes: Map<string, OpenNote[]>,
    occurrence: Map<string, number>,
  ): void {
    const key = `${trackIndex}:${channel}:${pitch}`;
    const queue = openNotes.get(key);
    if (queue === undefined || queue.length === 0) {
      this.diagnostics.push(diagnostic("UNMATCHED_NOTE_OFF", `MIDI note off for ${pitch} on channel ${channel} has no note on`, `tracks[${trackIndex}]`, "warning"));
      return;
    }
    const open = queue.shift()!;
    this.createNote(trackIndex, channel, pitch, open, tick, releaseVelocity, occurrence);
    if (queue.length === 0) openNotes.delete(key);
  }

  private closeAllNotes(
    trackIndex: number,
    channel: number,
    tick: number,
    openNotes: Map<string, OpenNote[]>,
    occurrence: Map<string, number>,
  ): void {
    for (const [key, queue] of openNotes) {
      const parts = key.split(":");
      if (Number(parts[1]) !== channel) continue;
      for (const open of queue) this.createNote(trackIndex, channel, Number(parts[2]), open, tick, 0, occurrence);
      openNotes.delete(key);
    }
  }

  private createNote(
    trackIndex: number,
    channel: number,
    pitch: number,
    open: OpenNote,
    endTick: number,
    releaseVelocity: number,
    occurrence: Map<string, number>,
  ): void {
    const key = `${trackIndex}:${channel}:${pitch}`;
    const index = occurrence.get(key) ?? 0;
    occurrence.set(key, index + 1);
    this.notes.push({
      id: `midi-${trackIndex}-${channel}-${pitch}-${open.startTick}-${index}`,
      track: trackIndex,
      channel,
      pitch,
      velocity: open.velocity,
      releaseVelocity,
      startTick: open.startTick,
      endTick,
      startTime: 0,
      endTime: 0,
      duration: 0,
      program: open.program,
      ...(open.bank === undefined ? {} : { bank: open.bank }),
    });
  }

  private finish(): MidiReaderResult {
    if (this.tempos.length === 0) {
      this.tempos.push({ track: 0, tick: 0, time: 0, microsecondsPerQuarter: DEFAULT_MICROSECONDS_PER_QUARTER, beatsPerMinute: 120 });
      this.diagnostics.push(diagnostic("DEFAULT_MIDI_TEMPO", "No MIDI tempo is present; 120 BPM is used", undefined, "warning"));
    }
    const tempos = [...this.tempos].sort((left, right) => left.tick - right.tick || left.track - right.track);
    const secondsAtTick = (tick: number): number => {
      let seconds = 0;
      let lastTick = 0;
      let microseconds = DEFAULT_MICROSECONDS_PER_QUARTER;
      for (const tempo of tempos) {
        if (tempo.tick > tick) break;
        seconds += ((tempo.tick - lastTick) * microseconds) / (this.ticksPerQuarter * 1_000_000);
        lastTick = tempo.tick;
        microseconds = tempo.microsecondsPerQuarter;
      }
      seconds += ((tick - lastTick) * microseconds) / (this.ticksPerQuarter * 1_000_000);
      return seconds;
    };
    const tempoEvents: MidiTempoEvent[] = tempos.map((tempo) => ({ ...tempo, time: roundSeconds(secondsAtTick(tempo.tick)) }));
    const timeSignatures = [...this.timeSignatures]
      .sort((left, right) => left.tick - right.tick || left.track - right.track)
      .map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
    const keySignatures = [...this.keySignatures]
      .sort((left, right) => left.tick - right.tick || left.track - right.track)
      .map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
    const controllers = [...this.controllers]
      .sort((left, right) => left.tick - right.tick || left.track - right.track || left.channel - right.channel)
      .map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
    const programChanges = [...this.programChanges]
      .sort((left, right) => left.tick - right.tick || left.track - right.track || left.channel - right.channel)
      .map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
    const markers = [...this.markers]
      .sort((left, right) => left.tick - right.tick || left.track - right.track)
      .map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
    const notes = this.notes.map((note) => {
      const startTime = roundSeconds(secondsAtTick(note.startTick));
      const endTime = roundSeconds(secondsAtTick(note.endTick));
      return { ...note, startTime, endTime, duration: roundSeconds(endTime - startTime) };
    }).sort((left, right) => left.startTick - right.startTick || left.track - right.track || left.channel - right.channel || left.pitch - right.pitch || left.endTick - right.endTick || left.id.localeCompare(right.id));
    const tracks: MidiTrack[] = this.trackMeta.map((track) => ({
      ...track,
      noteCount: notes.filter((note) => note.track === track.index).length,
    }));
    return {
      midi: {
        format: this.format,
        ticksPerQuarter: this.ticksPerQuarter,
        tracks,
        notes,
        tempos: tempoEvents,
        timeSignatures,
        keySignatures,
        controllers,
        programChanges,
        markers,
      },
      diagnostics: this.diagnostics,
      losses: this.losses,
    };
  }
}

export function readMidiFile(bytes: Uint8Array, options?: ReadOptions): ReadResult {
  const limits = resolveOptions(options);
  if (!isMidiFileBytes(bytes)) {
    return {
      format: "unknown",
      container: "binary",
      readerVersion: MIDI_READER_VERSION,
      fidelity: "event-timing",
      diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "The input is not a Standard MIDI File")],
      losses: [],
    };
  }
  if (bytes.length > limits.maxInputBytes) {
    return {
      format: "midi",
      container: "binary",
      readerVersion: MIDI_READER_VERSION,
      fidelity: "event-timing",
      diagnostics: [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)],
      losses: [],
    };
  }
  const result = new MidiReader(bytes, options).read();
  return {
    format: "midi",
    container: "binary",
    readerVersion: MIDI_READER_VERSION,
    fidelity: "event-timing",
    ...(result.midi === undefined ? {} : { midi: result.midi }),
    diagnostics: result.diagnostics,
    losses: result.losses,
  };
}

export { isMidiFileBytes };
