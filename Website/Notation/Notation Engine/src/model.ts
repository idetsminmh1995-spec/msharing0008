import type { Fraction } from "./fraction.js";
import type { Pitch } from "./pitch.js";
import type { TupletRatio, WrittenDuration } from "./duration.js";

export const SCHEMA_VERSION = 1 as const;

export type DiagnosticSeverity = "error" | "warning" | "info";

export interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: string;
}

export interface Tie {
  readonly start?: boolean;
  readonly stop?: boolean;
}

export interface GraceNote {
  readonly slash?: boolean;
  readonly stealTimePrevious?: Fraction;
  readonly stealTimeFollowing?: Fraction;
  readonly makeTime?: Fraction;
}

export interface DynamicMark {
  readonly value: string;
  readonly placement?: "above" | "below";
}

export interface Lyric {
  readonly verse: string;
  readonly text: string;
  readonly syllabic?: "single" | "begin" | "middle" | "end";
  readonly extend?: boolean;
}

export interface ChordSymbol {
  readonly id: string;
  readonly position: Fraction;
  readonly value: string;
  readonly kind?: string;
  readonly degrees?: readonly string[];
}

export interface NoteEvent {
  readonly kind: "note";
  readonly id: string;
  readonly position: Fraction;
  readonly duration: Fraction;
  readonly writtenDuration: WrittenDuration;
  readonly pitch: Pitch;
  readonly soundingPitch?: Pitch;
  readonly tie?: Tie;
  readonly grace?: GraceNote;
  readonly articulations?: readonly string[];
  readonly ornaments?: readonly string[];
  readonly dynamics?: readonly DynamicMark[];
  readonly lyrics?: readonly Lyric[];
  readonly stem?: "up" | "down" | "auto";
  readonly notehead?: string;
  readonly beam?: string;
}

export interface RestEvent {
  readonly kind: "rest";
  readonly id: string;
  readonly position: Fraction;
  readonly duration: Fraction;
  readonly writtenDuration: WrittenDuration;
}

export interface ChordTone {
  readonly id: string;
  readonly pitch: Pitch;
  readonly soundingPitch?: Pitch;
  readonly tie?: Tie;
  readonly notehead?: string;
}

export interface ChordEvent {
  readonly kind: "chord";
  readonly id: string;
  readonly position: Fraction;
  readonly duration: Fraction;
  readonly writtenDuration: WrittenDuration;
  readonly tones: readonly ChordTone[];
  readonly articulations?: readonly string[];
  readonly ornaments?: readonly string[];
  readonly dynamics?: readonly DynamicMark[];
  readonly lyrics?: readonly Lyric[];
  readonly stem?: "up" | "down" | "auto";
  readonly beam?: string;
}

export interface UnpitchedEvent {
  readonly kind: "unpitched";
  readonly id: string;
  readonly position: Fraction;
  readonly duration: Fraction;
  readonly writtenDuration: WrittenDuration;
  readonly instrumentId: string;
  readonly tie?: Tie;
  readonly articulations?: readonly string[];
  readonly ornaments?: readonly string[];
  readonly dynamics?: readonly DynamicMark[];
  readonly lyrics?: readonly Lyric[];
  readonly stem?: "up" | "down" | "auto";
  readonly notehead?: string;
}

export type ScoreEvent = NoteEvent | RestEvent | ChordEvent | UnpitchedEvent;

export interface Clef {
  readonly sign: "G" | "F" | "C" | "percussion" | "TAB" | "none";
  readonly line?: number;
  readonly octaveChange?: number;
}

export interface KeySignature {
  readonly fifths: number;
  readonly mode?: "major" | "minor";
}

export interface TimeSignature {
  readonly beats: number;
  readonly beatUnit: number;
  readonly symbol?: "common" | "cut";
}

export interface Tempo {
  readonly beatsPerMinute: number;
  readonly beatUnit: number;
  readonly dots?: number;
}

export interface MeasureAttributes {
  readonly clef?: Clef;
  readonly key?: KeySignature;
  readonly time?: TimeSignature;
  readonly tempo?: Tempo;
}

export interface Barline {
  readonly location: "left" | "right" | "middle";
  readonly style?: string;
  readonly repeat?: { readonly direction: "forward" | "backward"; readonly times?: number };
  readonly ending?: { readonly number: string; readonly type: "start" | "stop" | "discontinue" };
}

export interface Direction {
  readonly id: string;
  readonly position: Fraction;
  readonly kind: "tempo" | "dynamic" | "text" | "navigation" | "pedal" | "ottava" | "wedge" | "rehearsal";
  readonly value: string;
  readonly placement?: "above" | "below";
  readonly targetId?: string;
  readonly beatUnit?: number;
  readonly beatUnitDots?: number;
  readonly pedalType?: "start" | "stop" | "change" | "continue";
  readonly octaveShift?: { readonly size: 8 | 15 | 22; readonly direction: "up" | "down" };
  readonly wedge?: { readonly type: "crescendo" | "diminuendo" | "stop"; readonly number?: number };
}

export interface NavigationControl {
  readonly kind: "da-capo" | "dal-segno" | "to-coda" | "fine";
  readonly targetId?: string;
}

export interface Voice {
  readonly id: string;
  readonly number: number;
  readonly events: readonly ScoreEvent[];
}

export interface Measure {
  readonly id: string;
  readonly number: string;
  readonly implicit?: boolean;
  readonly length?: Fraction;
  readonly attributes?: MeasureAttributes;
  readonly voices: readonly Voice[];
  readonly barlines?: readonly Barline[];
  readonly directions?: readonly Direction[];
  readonly chordSymbols?: readonly ChordSymbol[];
  readonly navigation?: readonly NavigationControl[];
}

export interface Staff {
  readonly id: string;
  readonly number: number;
  readonly lines?: number;
  readonly measures: readonly Measure[];
}

export interface Instrument {
  readonly id: string;
  readonly name: string;
  readonly transposition?: { readonly chromatic: number; readonly diatonic?: number };
  readonly percussion?: boolean;
}

export interface Part {
  readonly id: string;
  readonly name: string;
  readonly instrumentId?: string;
  readonly staves: readonly Staff[];
}

export interface ScoreDocument {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly title?: string;
  readonly composer?: string;
  readonly instruments: readonly Instrument[];
  readonly parts: readonly Part[];
}
