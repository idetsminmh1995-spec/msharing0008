import type { AccidentalDisplay, ChordFrame, Diagnostic, GuitarTechniqueKind, StaffDisplay } from "../model.js";
import type { GlyphAnchors, GlyphBBox } from "../smufl/types.js";

export interface GlyphMetrics {
  readonly bBox: GlyphBBox;
  readonly advanceWidth: number;
  readonly anchors: GlyphAnchors;
}

export type GlyphMetricsSource = (name: string) => GlyphMetrics | undefined;

export interface LayoutOptions {
  /** Page mode wraps to the page width; continuous mode puts every measure on one scrolling line. */
  readonly layoutMode?: "page" | "continuous";
  readonly pageWidth?: number;
  readonly pageHeight?: number;
  readonly margin?: number;
  readonly staffHeight?: number;
  readonly staffGap?: number;
  readonly systemGap?: number;
  readonly minMeasureWidth?: number;
  /** Floor for the duration-based minimum gap between adjacent note onsets, in staff spaces. */
  readonly noteSpacing?: number;
  readonly maxMeasuresPerSystem?: number;
  readonly maxSystemsPerPage?: number;
  readonly includeHeader?: boolean;
  /** Override the display of every staff in this layout. */
  readonly staffDisplay?: StaffDisplay;
  readonly glyphs?: GlyphMetricsSource;
}

export interface PageLayout {
  readonly index: number;
  readonly width: number;
  readonly height: number;
  readonly systemIndexes: readonly number[];
}

export interface SystemLayout {
  readonly index: number;
  readonly pageIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly measureIndexes: readonly number[];
}

export interface StaffLayout {
  readonly partId: string;
  readonly staffId?: string;
  readonly staffNumber: number;
  readonly systemIndex: number;
  readonly pageIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly lineSpacing: number;
  readonly lines: number;
  readonly display?: StaffDisplay;
}

export interface MeasureLayout {
  readonly index: number;
  readonly number: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly measureId?: string;
  readonly staffId?: string;
  readonly systemIndex: number;
  readonly pageIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly barlines: readonly import("../model.js").Barline[];
  readonly multiMeasureRest?: number;
  readonly display?: StaffDisplay;
}

export interface NoteheadLayout {
  readonly sourceId: string;
  readonly pitch: string;
  readonly glyphName: string;
  readonly x: number;
  readonly y: number;
  readonly bBox: GlyphBBox;
  readonly scale?: number;
  readonly parentheses?: boolean;
  /** A scale degree drawn instead of a glyph in numbered notation. */
  readonly text?: string;
  /** Positive places octave dots above the number, negative below. */
  readonly octaveDots?: number;
}

export interface StemLayout {
  readonly direction: "up" | "down";
  readonly x: number;
  readonly y1: number;
  readonly y2: number;
  readonly thickness: number;
}

export interface FlagLayout {
  readonly glyphName: string;
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
}

export interface DotLayout {
  readonly glyphName: string;
  readonly x: number;
  readonly y: number;
}

export interface FretTextLayout {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly tied?: boolean;
}

export interface AccidentalLayout {
  readonly glyphName: string;
  readonly x: number;
  readonly y: number;
  readonly sourceId?: string;
  readonly display?: AccidentalDisplay;
}

export interface LedgerLineLayout {
  readonly x1: number;
  readonly x2: number;
  readonly y: number;
}

export interface EventLayout {
  readonly sourceId: string;
  readonly eventId: string;
  readonly kind: "note" | "chord" | "rest";
  readonly partId: string;
  readonly staffId?: string;
  readonly measureId?: string;
  readonly voiceId?: string;
  readonly staffNumber: number;
  readonly voiceNumber: number;
  readonly measureIndex: number;
  readonly systemIndex: number;
  readonly pageIndex: number;
  readonly x: number;
  readonly y: number;
  readonly noteheads: readonly NoteheadLayout[];
  readonly restGlyph?: string;
  readonly stem?: StemLayout;
  readonly flags: readonly FlagLayout[];
  readonly dots: readonly DotLayout[];
  readonly accidental?: AccidentalLayout;
  readonly accidentals?: readonly AccidentalLayout[];
  readonly ledgerLines: readonly LedgerLineLayout[];
  readonly articulations: readonly string[];
  readonly dynamics: readonly string[];
  readonly lyrics: readonly LyricLayout[];
  readonly tablature?: boolean;
  readonly percussion?: boolean;
  readonly display?: StaffDisplay;
  readonly fretTexts?: readonly FretTextLayout[];
  readonly graceSlash?: boolean;
  readonly arpeggio?: { readonly direction: "up" | "down"; readonly x: number; readonly y1: number; readonly y2: number };
  readonly nonArpeggiate?: { readonly direction: "up" | "down"; readonly x: number; readonly y1: number; readonly y2: number };
  readonly tremolo?: { readonly marks: number; readonly type: "single" | "start" | "stop"; readonly x: number; readonly y: number };
}

export interface ChordSymbolLayout {
  readonly sourceId: string;
  readonly value: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly measureIndex: number;
  readonly systemIndex: number;
  readonly pageIndex: number;
  readonly x: number;
  readonly y: number;
  /** Centre of the chord name; the name is centred over its diagram. */
  readonly nameX?: number;
  /** Baseline of the chord name, a fixed gap above the diagram. */
  readonly nameY?: number;
  /** Width reserved for the name and diagram so neither can overlap the next chord. */
  readonly slotWidth?: number;
  readonly placement?: "above" | "below";
  readonly frame?: ChordFrame;
  readonly frameX?: number;
}

export interface FiguredBassLayout {
  readonly sourceId: string;
  readonly value: string;
  readonly partId: string;
  readonly staffNumber: number;
  readonly measureIndex: number;
  readonly systemIndex: number;
  readonly pageIndex: number;
  readonly x: number;
  readonly y: number;
  readonly placement?: "above" | "below";
}

export interface NavigationLayout {
  readonly sourceId: string;
  readonly kind: "da-capo" | "dal-segno" | "to-coda" | "fine" | "segno" | "coda";
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly x: number;
  readonly y: number;
  readonly glyphName?: string;
  readonly text?: string;
}

export interface EndingLayout {
  readonly number: string;
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly x1: number;
  readonly x2: number;
  readonly y: number;
  readonly hookStart: boolean;
  readonly hookEnd: boolean;
}

export interface HairpinLayout {
  readonly sourceId: string;
  readonly kind: "crescendo" | "diminuendo";
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly x1: number;
  readonly x2: number;
  readonly y: number;
  readonly startSpread: number;
  readonly endSpread: number;
}

export interface SymbolLayout {
  readonly kind: "clef" | "key" | "time" | "tempo" | "text" | "dynamic" | "barline" | "brace" | "part" | "measureNumber" | "pageNumber" | "title" | "subtitle" | "composer" | "lyricist" | "copyright" | "chordMarker";
  readonly partId: string;
  readonly staffNumber: number;
  readonly measureIndex: number;
  readonly systemIndex: number;
  readonly pageIndex: number;
  readonly sourceId?: string;
  readonly x: number;
  readonly y: number;
  readonly glyphName?: string;
  readonly scale?: number;
  readonly text?: string;
  readonly textX?: number;
  readonly placement?: "above" | "below";
  readonly chordMarker?: "open" | "muted";
}

export interface BeamSegment {
  readonly level: number;
  readonly x1: number;
  readonly x2: number;
  readonly y1?: number;
  readonly y2?: number;
}

export interface BeamLayout {
  readonly eventIds: readonly string[];
  readonly pageIndex?: number;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly thickness: number;
  readonly beamCount?: number;
  readonly direction?: "up" | "down";
  readonly segments?: readonly BeamSegment[];
}

export interface TupletLayout {
  readonly eventIds: readonly string[];
  readonly pageIndex?: number;
  readonly x1: number;
  readonly x2: number;
  readonly y: number;
  readonly direction: "up" | "down";
  readonly actual: number;
  readonly normal: number;
  readonly bracket?: boolean;
  readonly glyphNames?: readonly string[];
}

export interface SpanLayout {
  readonly kind: "tie" | "slur" | "wavy" | "glissando" | "tremolo" | "ottava" | "pedal"
    | "slide" | "hammer-on" | "pull-off" | "tap" | "palm-mute" | "let-ring" | "vibrato";
  readonly lineType?: "solid" | "wavy";
  readonly text?: string;
  readonly marks?: number;
  readonly pageIndex?: number;
  readonly fromSourceId: string;
  readonly toSourceId: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly height: number;
  readonly placement?: "above" | "below";
  readonly fromSystemIndex?: number;
  readonly toSystemIndex?: number;
  readonly lane?: number;
  readonly labelX?: number;
  readonly labelY?: number;
}

export interface MarkLayout {
  readonly kind: "articulation" | "ornament" | "dynamic" | "fingering" | "technique";
  readonly pageIndex?: number;
  readonly sourceId?: string;
  readonly value: string;
  readonly x: number;
  readonly y: number;
  readonly x2?: number;
  readonly y2?: number;
  readonly shape?: "bend" | "whammy";
  readonly glyphName?: string;
  readonly glyphScale?: number;
  readonly placement?: "above" | "below";
  readonly lane?: number;
  readonly labelX?: number;
  readonly labelY?: number;
  readonly bendType?: "bend" | "release" | "pre-bend" | "pre-bend-release";
  /** A text mark's value alone does not name its source technique kind. */
  readonly technique?: GuitarTechniqueKind;
}

export interface LyricLayout {
  readonly pageIndex?: number;
  readonly text: string;
  readonly verse: string;
  readonly x: number;
  readonly y: number;
  readonly syllabic?: "single" | "begin" | "middle" | "end";
  readonly extend?: "start" | "continue" | "stop";
  readonly placement?: "above" | "below";
}

export interface PartGroupLayout {
  readonly id: string;
  readonly symbol: "bracket" | "brace" | "line";
  readonly pageIndex: number;
  readonly systemIndex: number;
  readonly x: number;
  readonly top: number;
  readonly bottom: number;
  readonly partIds?: readonly string[];
  readonly barline?: boolean;
  readonly name?: string;
}

export interface LayoutResult {
  readonly version: "0.1.0";
  readonly pages: readonly PageLayout[];
  readonly systems: readonly SystemLayout[];
  readonly staves: readonly StaffLayout[];
  readonly measures: readonly MeasureLayout[];
  readonly events: readonly EventLayout[];
  readonly symbols: readonly SymbolLayout[];
  readonly chordSymbols: readonly ChordSymbolLayout[];
  readonly figuredBass: readonly FiguredBassLayout[];
  readonly hairpins: readonly HairpinLayout[];
  readonly endings: readonly EndingLayout[];
  readonly navigations: readonly NavigationLayout[];
  readonly beams: readonly BeamLayout[];
  readonly spans: readonly SpanLayout[];
  readonly tuplets: readonly TupletLayout[];
  readonly partGroups: readonly PartGroupLayout[];
  readonly marks: readonly MarkLayout[];
  readonly lyrics: readonly LyricLayout[];
  readonly diagnostics: readonly Diagnostic[];
}
