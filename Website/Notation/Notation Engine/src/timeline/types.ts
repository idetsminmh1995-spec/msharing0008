import type { Fraction } from "../fraction.js";
import type { Diagnostic, DynamicMark, Tempo } from "../model.js";
import type { Pitch } from "../pitch.js";

export const TIMELINE_VERSION = "0.1.0";

export interface TimelineMarks {
  readonly dynamics: readonly DynamicMark[];
  readonly articulations: readonly string[];
  readonly ornaments: readonly string[];
}

export interface TimelineEvent {
  readonly sourceId: string;
  readonly sourceIds: readonly string[];
  readonly eventId: string;
  readonly measureIndex: number;
  readonly measureNumber: string;
  readonly offset: Fraction;
  readonly scorePosition: Fraction;
  readonly time: number;
  readonly duration: number;
  readonly writtenPitch?: Pitch;
  readonly soundingPitch?: Pitch;
  readonly partId: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly percussionIdentity?: string;
  readonly iteration: number;
  readonly marks: TimelineMarks;
}

export interface TempoMapPoint {
  readonly scorePosition: Fraction;
  readonly time: number;
  readonly beatsPerMinute: number;
  readonly beatUnit: number;
  readonly dots?: number;
}

export interface PlaybackTimeline {
  readonly timelineVersion: string;
  readonly events: readonly TimelineEvent[];
  readonly tempoMap: readonly TempoMapPoint[];
  readonly totalDuration: number;
  readonly diagnostics: readonly Diagnostic[];
}

export interface BuildTimelineOptions {
  readonly maxMeasureVisits?: number;
  readonly maxJumps?: number;
  readonly defaultTempo?: Tempo;
}
