import type { Fraction } from "./fraction.js";
import type { Pitch } from "./pitch.js";
import type { WrittenDuration } from "./duration.js";

export const SCHEMA_VERSION = 1 as const;

export type DiagnosticSeverity = "error" | "warning" | "info";

export interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly path?: string;
}

export interface Instrument {
  readonly id: string;
  readonly name: string;
  readonly percussion?: boolean;
  readonly midiProgram?: number;
  readonly midiBank?: number;
  readonly midiChannel?: number;
  readonly midiVolume?: number;
  readonly midiPan?: number;
}

/** A fretted instrument's open strings, low string first, in sounding pitch. */
export interface StringSetup {
  readonly count: number;
  readonly tuning: readonly Pitch[];
  readonly capo?: number;
}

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
  /** Additive numerator groups, e.g. [3, 2, 2] for 3+2+2/8. */
  readonly beatsDisplay?: readonly number[];
}

export interface Tempo {
  readonly beatsPerMinute: number;
  readonly beatUnit: number;
  readonly dots?: number;
}

/** Page-layout distances in staff spaces, read from MusicXML tenths. */
export interface LayoutSpacing {
  readonly systemDistance?: number;
  readonly topSystemDistance?: number;
  /** Keyed by the MusicXML staff number that owns the gap below that staff. */
  readonly staffDistances?: Readonly<Record<string, number>>;
}

export interface ClefChange {
  /** Position from the start of the measure. */
  readonly position: Fraction;
  readonly clef: Clef;
}

export interface MeasureAttributes {
  /** The clef in force at the start of the measure. */
  readonly clef?: Clef;
  /** Clef changes after the measure start, sorted by position. */
  readonly clefChanges?: readonly ClefChange[];
  readonly key?: KeySignature;
  readonly time?: TimeSignature;
  readonly tempo?: Tempo;
}

export interface Tie {
  readonly start?: boolean;
  readonly stop?: boolean;
}

export interface WavyLine {
  readonly type: "start" | "continue" | "stop";
  readonly number?: number;
}

export interface Slur {
  readonly start?: boolean;
  readonly stop?: boolean;
  readonly number?: number;
  readonly placement?: VerticalPlacement;
}

export interface Lyric {
  readonly verse: string;
  readonly text: string;
  readonly syllabic?: "single" | "begin" | "middle" | "end";
  readonly extend?: "start" | "continue" | "stop";
  readonly placement?: VerticalPlacement;
}

export interface Arpeggio {
  readonly direction?: "up" | "down";
  readonly number?: number;
}

export interface NonArpeggio {
  readonly direction?: "up" | "down";
  readonly number?: number;
}

export interface Tremolo {
  readonly marks: number;
  readonly type: "single" | "start" | "stop";
}

export interface Glissando {
  readonly type: "start" | "stop";
  readonly number?: number;
  readonly lineType?: "solid" | "wavy";
  readonly text?: string;
}

export interface DynamicMark {
  readonly value: string;
  readonly placement?: VerticalPlacement;
}

export interface BaseEvent {
  readonly id: string;
  readonly position: Fraction;
  readonly duration: Fraction;
  readonly writtenDuration: WrittenDuration;
  /** The file stated an exact duration that differs from the written value (tremolo, measure rest, irregular). */
  readonly durationStated?: boolean;
  readonly grace?: boolean;
  readonly graceSlash?: boolean;
  /** MuseScore staffMove: draw this event on staff number + staffMove while it belongs to this staff's voice. */
  readonly staffMove?: number;
  /** Voice number that owns the beam when staffMove places the event in another staff's voice list. */
  readonly beamVoice?: number;
  /** Source staff that owns the beam when staffMove places the event in another staff's voice list. */
  readonly beamStaff?: number;
}

export interface InstrumentChange {
  readonly id: string;
  readonly position: Fraction;
  readonly instrumentId: string;
  readonly name: string;
  readonly text?: string;
  readonly midiProgram?: number;
  readonly midiChannel?: number;
  readonly percussion?: boolean;
}

export type AccidentalDisplay = "normal" | "cautionary" | "editorial" | "parentheses";

export interface NoteEvent extends BaseEvent {
  readonly kind: "note";
  readonly pitch: Pitch;
  readonly soundingPitch: Pitch;
  readonly velocity?: number;
  readonly tie?: Tie;
  readonly accidentalDisplay?: AccidentalDisplay;
  readonly slur?: Slur;
  readonly lyrics?: readonly Lyric[];
  readonly articulations?: readonly string[];
  /** Explicit MusicXML above/below placement keyed by articulation name. */
  readonly articulationPlacements?: Readonly<Record<string, VerticalPlacement>>;
  readonly ornaments?: readonly string[];
  /** Explicit MusicXML above/below placement keyed by ornament name. */
  readonly ornamentPlacements?: Readonly<Record<string, VerticalPlacement>>;
  readonly fingering?: readonly string[];
  readonly guitarTechniques?: readonly GuitarTechnique[];
  readonly wavyLines?: readonly WavyLine[];
  readonly dynamics?: readonly DynamicMark[];
  readonly arpeggio?: Arpeggio;
  readonly nonArpeggiate?: NonArpeggio;
  readonly tremolo?: Tremolo;
  readonly glissando?: Glissando;
  readonly stem?: "up" | "down";
  readonly notehead?: string;
  /** MusicXML <notehead parentheses="yes">, the ghost-note spelling. */
  readonly noteheadParentheses?: boolean;
  readonly beam?: string;
  readonly cue?: boolean;
  readonly noteSize?: number;
  readonly string?: number;
  readonly fret?: number;
}

export interface ChordTone {
  readonly id: string;
  readonly pitch: Pitch;
  readonly soundingPitch: Pitch;
  readonly tie?: Tie;
  readonly accidentalDisplay?: AccidentalDisplay;
  readonly notehead?: string;
  readonly noteheadParentheses?: boolean;
  readonly string?: number;
  readonly fret?: number;
}

export interface ChordEvent extends BaseEvent {
  readonly kind: "chord";
  readonly tones: readonly ChordTone[];
  readonly velocity?: number;
  readonly slur?: Slur;
  readonly lyrics?: readonly Lyric[];
  readonly articulations?: readonly string[];
  /** Explicit MusicXML above/below placement keyed by articulation name. */
  readonly articulationPlacements?: Readonly<Record<string, VerticalPlacement>>;
  readonly ornaments?: readonly string[];
  /** Explicit MusicXML above/below placement keyed by ornament name. */
  readonly ornamentPlacements?: Readonly<Record<string, VerticalPlacement>>;
  readonly fingering?: readonly string[];
  readonly guitarTechniques?: readonly GuitarTechnique[];
  readonly wavyLines?: readonly WavyLine[];
  readonly dynamics?: readonly DynamicMark[];
  readonly arpeggio?: Arpeggio;
  readonly nonArpeggiate?: NonArpeggio;
  readonly tremolo?: Tremolo;
  readonly glissando?: Glissando;
  readonly stem?: "up" | "down";
  readonly beam?: string;
  readonly cue?: boolean;
  readonly noteSize?: number;
  readonly string?: number;
  readonly fret?: number;
}

export interface RestEvent extends BaseEvent {
  readonly kind: "rest";
  /** MusicXML <rest><display-step>/<display-octave> placement. */
  readonly displayPitch?: Pitch;
}

export type ScoreEvent = NoteEvent | ChordEvent | RestEvent;

export interface Voice {
  readonly id: string;
  readonly number: number;
  readonly events: readonly ScoreEvent[];
}

export interface Repeat {
  readonly direction: "forward" | "backward";
  readonly times?: number;
}

export interface Ending {
  readonly number: string;
  readonly type: "start" | "stop" | "discontinue";
}

export interface Barline {
  readonly location: "left" | "right";
  readonly style?: string;
  readonly repeat?: Repeat;
  readonly endings?: readonly Ending[];
}

export type VerticalPlacement = "above" | "below";

export interface OctaveShift {
  readonly type: "up" | "down" | "stop" | "continue";
  readonly size: number;
  readonly number?: number;
}

export interface Pedal {
  readonly type: "start" | "stop" | "continue" | "change";
  readonly number?: number;
  readonly line?: boolean;
  readonly sign?: boolean;
}

export interface Direction {
  readonly id: string;
  readonly position: Fraction;
  readonly kind: "tempo" | "dynamic" | "text" | "rehearsal" | "hairpin" | "ottava" | "pedal";
  readonly value: string;
  readonly placement?: VerticalPlacement;
  readonly octaveShift?: OctaveShift;
  readonly pedal?: Pedal;
}

export interface ChordFrameNote {
  readonly string: number;
  /** `null` means the string is muted and must not be played. */
  readonly fret: number | null;
  readonly fingering?: string;
}

export type GuitarTechniqueKind =
  | "bend" | "hammer-on" | "pull-off" | "vibrato" | "slide"
  | "harmonic" | "palm-mute" | "let-ring"
  | "dead-note" | "ghost-note" | "tap" | "whammy-bar"
  | "pick-up" | "pick-down" | "rasgueado";

export interface GuitarTechnique {
  readonly kind: GuitarTechniqueKind;
  /** Semitone offset for a bend or whammy bar; quarter tones are allowed. */
  readonly alter?: number;
  /** A span has a start and a stop on two notes; a single mark has no type. */
  readonly type?: "start" | "stop" | "continue";
  /** Pairs a start with its stop when a note carries more than one span. */
  readonly number?: number;
  readonly direction?: "up" | "down";
  readonly hand?: "left" | "right";
  readonly placement?: VerticalPlacement;
  /** Text the file stated, such as "P.M." or "let ring". */
  readonly text?: string;
  /** How a bend is articulated; absent means a plain bend. */
  readonly bendType?: "bend" | "release" | "pre-bend" | "pre-bend-release";
}

export interface ChordFrame {
  readonly strings: number;
  readonly frets: number;
  readonly firstFret?: number;
  /** Absolute fret numbers of barres stated by the source. */
  readonly barres?: readonly number[];
  readonly notes: readonly ChordFrameNote[];
}

export interface ChordSymbol {
  readonly id: string;
  readonly position: Fraction;
  readonly value: string;
  readonly placement?: VerticalPlacement;
  readonly frame?: ChordFrame;
}

export interface FiguredBass {
  readonly id: string;
  readonly position: Fraction;
  readonly value: string;
  readonly placement?: VerticalPlacement;
}

export interface NavigationControl {
  readonly kind: "da-capo" | "dal-segno" | "to-coda" | "fine" | "segno" | "coda";
  readonly targetId?: string;
  readonly position?: Fraction;
}

export type LayoutBreak = "system" | "page";

export interface Measure {
  readonly id: string;
  readonly number: string;
  readonly implicit?: boolean;
  readonly length?: Fraction;
  readonly layoutBreak?: LayoutBreak;
  readonly multiMeasureRest?: number;
  readonly spacing?: LayoutSpacing;
  readonly attributes?: MeasureAttributes;
  readonly voices: readonly Voice[];
  readonly barlines?: readonly Barline[];
  readonly directions?: readonly Direction[];
  readonly chordSymbols?: readonly ChordSymbol[];
  readonly figuredBass?: readonly FiguredBass[];
  readonly navigation?: readonly NavigationControl[];
  readonly instrumentChanges?: readonly InstrumentChange[];
}

export const STAFF_DISPLAYS = ["standard", "tab", "both", "slash", "numbered"] as const;

export type StaffDisplay = typeof STAFF_DISPLAYS[number];

export function isStaffDisplay(value: unknown): value is StaffDisplay {
  return typeof value === "string" && (STAFF_DISPLAYS as readonly string[]).includes(value);
}

export interface Staff {
  readonly id: string;
  readonly number: number;
  readonly lines?: number;
  /** Presentation of a fretted staff: standard notation, TAB, both, rhythm slashes or numbered notation. */
  readonly display?: StaffDisplay;
  readonly measures: readonly Measure[];
}

export interface Part {
  readonly id: string;
  readonly name: string;
  readonly instrumentId?: string;
  readonly stringSetup?: StringSetup;
  readonly staves: readonly Staff[];
}

export interface PartGroup {
  readonly id: string;
  readonly symbol?: "bracket" | "brace" | "line";
  readonly barline?: boolean;
  readonly name?: string;
  readonly partIds: readonly string[];
}

export interface PerformanceEvent {
  readonly id: string;
  readonly partId: string;
  readonly tick: number;
  readonly kind: "pitch-bend" | "modulation";
  readonly value: number;
}

export interface ScoreDocument {
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly id: string;
  readonly title?: string;
  readonly subtitle?: string;
  readonly composer?: string;
  readonly lyricist?: string;
  readonly copyright?: string;
  readonly layout?: LayoutSpacing;
  readonly instruments: readonly Instrument[];
  readonly parts: readonly Part[];
  readonly partGroups?: readonly PartGroup[];
  readonly performance?: readonly PerformanceEvent[];
  readonly performanceTicksPerQuarter?: number;
}
