export const MIDI_READER_VERSION = "0.1.0";

export interface MidiNote {
  readonly id: string;
  readonly track: number;
  readonly channel: number;
  readonly pitch: number;
  readonly velocity: number;
  readonly releaseVelocity: number;
  readonly startTick: number;
  readonly endTick: number;
  readonly startTime: number;
  readonly endTime: number;
  readonly duration: number;
  readonly program?: number;
  readonly bank?: number;
}

export interface MidiTempoEvent {
  readonly track: number;
  readonly tick: number;
  readonly time: number;
  readonly microsecondsPerQuarter: number;
  readonly beatsPerMinute: number;
}

export interface MidiTimeSignatureEvent {
  readonly track: number;
  readonly tick: number;
  readonly time: number;
  readonly numerator: number;
  readonly denominator: number;
  readonly clocksPerClick: number;
  readonly thirtySeconds: number;
}

export interface MidiKeySignatureEvent {
  readonly track: number;
  readonly tick: number;
  readonly time: number;
  readonly sharpsFlats: number;
  readonly majorMinor: "major" | "minor";
}

export interface MidiControllerEvent {
  readonly track: number;
  readonly tick: number;
  readonly time: number;
  readonly channel: number;
  readonly controller: number;
  readonly value: number;
}

export interface MidiProgramChangeEvent {
  readonly track: number;
  readonly tick: number;
  readonly time: number;
  readonly channel: number;
  readonly program: number;
  readonly bank?: number;
}

export interface MidiMarkerEvent {
  readonly track: number;
  readonly tick: number;
  readonly time: number;
  readonly text: string;
}

export interface MidiTrack {
  readonly index: number;
  readonly name?: string;
  readonly endTick: number;
  readonly channelPrefixes: readonly number[];
  readonly eventCount: number;
  readonly noteCount: number;
}

export interface MidiFile {
  readonly format: 0 | 1;
  readonly ticksPerQuarter: number;
  readonly tracks: readonly MidiTrack[];
  readonly notes: readonly MidiNote[];
  readonly tempos: readonly MidiTempoEvent[];
  readonly timeSignatures: readonly MidiTimeSignatureEvent[];
  readonly keySignatures: readonly MidiKeySignatureEvent[];
  readonly controllers: readonly MidiControllerEvent[];
  readonly programChanges: readonly MidiProgramChangeEvent[];
  readonly markers: readonly MidiMarkerEvent[];
}
