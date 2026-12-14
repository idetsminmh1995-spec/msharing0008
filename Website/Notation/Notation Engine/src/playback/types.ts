import type { Diagnostic, GuitarTechniqueKind, KeySignature, TimeSignature, Tempo } from "../model.js";
import type { Pitch } from "../pitch.js";

export interface SwingOptions {
  /** Share of the pair given to the first note. 0.5 is straight; 2:1 swing is 2/3. */
  readonly ratio?: number;
  /** Subdivision that swings: 8 for eighth-note swing, 16 for sixteenth-note swing. */
  readonly unit?: 8 | 16;
}

export interface PlaybackOptions {
  readonly ticksPerQuarter?: number;
  readonly defaultTempo?: Tempo;
  readonly defaultVelocity?: number;
  readonly maxMeasures?: number;
  readonly swing?: SwingOptions;
}

export interface PlaybackNote {
  readonly id: string;
  readonly sourceId: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly measureIndex: number;
  readonly measureNumber: string;
  readonly occurrence: number;
  readonly pitch: Pitch;
  readonly soundingPitch: Pitch;
  readonly startTick: number;
  readonly durationTicks: number;
  readonly endTick: number;
  readonly velocity: number;
  readonly velocityExplicit?: boolean;
  readonly channel: number;
  readonly percussion: boolean;
  readonly midiNote: number;
  readonly tieGroup?: string;
  /** Set when an instrument change is active for this event. */
  readonly instrumentId?: string;
}

export interface PlaybackTrack {
  readonly partId: string;
  readonly name: string;
  readonly staffNumber: number;
  readonly instrumentId?: string;
  readonly percussion: boolean;
  readonly notes: readonly PlaybackNote[];
}

export interface TempoEvent {
  readonly tick: number;
  readonly microsecondsPerQuarter: number;
  readonly beatsPerMinute: number;
  readonly beatUnit: number;
}

export interface TimeSignatureEvent {
  readonly tick: number;
  readonly time: TimeSignature;
}

export interface KeySignatureEvent {
  readonly tick: number;
  readonly key: KeySignature;
}

export interface PlaybackInstrumentChange {
  readonly id: string;
  readonly partId: string;
  readonly tick: number;
  readonly instrumentId: string;
  readonly name: string;
  readonly midiProgram?: number;
  readonly midiChannel?: number;
  readonly percussion?: boolean;
}

export interface PlaybackPerformanceEvent {
  readonly id: string;
  readonly partId: string;
  readonly tick: number;
  readonly kind: "pitch-bend" | "modulation";
  readonly value: number;
}

export interface PlaybackTechniqueEvent {
  readonly id: string;
  readonly sourceId: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly measureIndex: number;
  readonly measureNumber: string;
  readonly occurrence: number;
  readonly kind: GuitarTechniqueKind;
  readonly tick: number;
  readonly endTick: number;
  readonly durationTicks: number;
  readonly string?: number;
  readonly fret?: number;
  readonly alter?: number;
  readonly number?: number;
  readonly type?: "start" | "stop" | "continue";
  readonly direction?: "up" | "down";
  readonly hand?: "left" | "right";
  readonly text?: string;
}

export type PlaybackJumpKind = "repeat" | "da-capo" | "dal-segno" | "to-coda";

export interface PlaybackJump {
  readonly kind: PlaybackJumpKind;
  readonly fromMeasureIndex: number;
  readonly toMeasureIndex: number;
  readonly fromOccurrence: number;
  readonly tick: number;
}

export interface PlaybackMeasure {
  readonly index: number;
  readonly number: string;
  readonly occurrence: number;
  readonly startTick: number;
  readonly durationTicks: number;
  readonly jump?: PlaybackJump;
}

export interface PlaybackTimeline {
  readonly version: "0.1.0";
  readonly ticksPerQuarter: number;
  readonly durationTicks: number;
  readonly tempoEvents: readonly TempoEvent[];
  readonly timeSignatureEvents: readonly TimeSignatureEvent[];
  readonly keySignatureEvents: readonly KeySignatureEvent[];
  readonly measures: readonly PlaybackMeasure[];
  readonly jumps?: readonly PlaybackJump[];
  readonly performanceEvents: readonly PlaybackPerformanceEvent[];
  readonly techniqueEvents?: readonly PlaybackTechniqueEvent[];
  readonly instrumentChanges?: readonly PlaybackInstrumentChange[];
  readonly tracks: readonly PlaybackTrack[];
  readonly notes: readonly PlaybackNote[];
  readonly diagnostics: readonly Diagnostic[];
}
