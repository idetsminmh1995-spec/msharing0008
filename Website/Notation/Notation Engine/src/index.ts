/**
 * Public boundary for the M Sharing Notation Engine.
 *
 * The core remains host-independent: consumers use document/model services
 * without depending on a DOM, video timeline, or writer application.
 */

export const NOTATION_ENGINE_VERSION = "0.1.0" as const;

export { diagnosticCategory, summarizeDiagnostics, type Diagnostic, type DiagnosticCategory, type DiagnosticSummary } from "./diagnostics.js";
export {
  createScore,
  parseScore,
  serializeScore,
  validateScore,
  type ChordEvent,
  type ChordSymbol,
  type ChordSymbolDegree,
  type ChordSymbolDegreeType,
  type BarlineMark,
  type CreateScoreOptions,
  type ArticulationPlacement,
  type StringTechnique,
  type DirectionMark,
  type DynamicHairpinSpan,
  type InstrumentFamily,
  type InstrumentConvention,
  type InstrumentMetadata,
  type TablaturePosition,
  type GraceNote,
  type LyricSyllable,
  type Measure,
  type NavigationControl,
  type NoteEvent,
  type Part,
  type RestEvent,
  type UnpitchedEvent,
  type ScoreDocument,
  type ScoreParseResult,
  type ScoreEvent,
  type Staff,
  type Voice,
} from "./document/model.js";
export {
  linkTablature,
  layoutTablature,
  renderTablatureSvg,
  type TablatureGeometryOptions,
  type TablatureGeometryResult,
  type TablatureLinkResult,
  type TablatureMeasureGeometry,
  type TablatureNoteGeometry,
  type TablatureStaffGeometry,
  type TablatureSvgResult,
} from "./music/tablature.js";
export {
  duration,
  durationValue,
  greatestCommonDivisor,
  type Clef,
  type ClefSign,
  type KeySignature,
  type Meter,
  type Pitch,
  type PitchStep,
  type Tempo,
  addTimingPositions,
  compareTimingPositions,
  type TupletRatio,
  effectiveTimingDuration,
  subtractTimingPositions,
  timingPosition,
  timingPositionValue,
  type TimingPosition,
  type WrittenDuration,
} from "./music/primitives.js";
export {
  transposeScore,
  transposeScoreByInstrumentInterval,
  transposeScoreByInstrumentMetadata,
  instrumentTranspositionPolicy,
  type InstrumentTranspositionDirection,
  type KeySignaturePolicy,
  type TranspositionInterval,
  type TranspositionOptions,
  type TranspositionResult,
} from "./music/transposition.js";
export {
  MUSICXML_CHORD_QUALITIES,
  chordSymbolLabel,
  resolveChordQuality,
  type ChordQualityResolution,
  type MusicXmlChordQuality,
} from "./music/chords.js";
export { parseMusicXml, parseSafeXml, type MusicXmlParseOptions, type MusicXmlParseResult, type SafeXmlParseResult, type XmlNode } from "./import/musicxml.js";
export { parseMei, type MeiParseResult } from "./import/mei.js";
export { parseAbc, type AbcParseResult } from "./import/abc.js";
export { parseMuseScore, type MuseScoreParseResult } from "./import/musescore.js";
export { exportMusicXml, type MusicXmlExportResult } from "./export/musicxml.js";
export { exportMidi, type MidiExportResult } from "./export/midi.js";
export {
  buildPlaybackPlan,
  traverseScore,
  type NavigationTarget,
  type NavigationTraversalOptions,
  type NavigationTraversalResult,
  type NavigationVisit,
  type PartPlaybackPlan,
  type PartNavigationTraversal,
  type PlaybackPlanResult,
  type PlaybackVisit,
  type StaffPlaybackPlan,
  type StaffNavigationTraversal,
} from "./music/navigation.js";
export {
  engraveMeasure,
  engraveScore,
  type GeometryOptions,
  type GeometryResult,
  type MeasureGeometry,
  type ScoreGeometry,
  type StaffLayoutGeometry,
  type VoiceGeometry,
} from "./geometry/engraver.js";
export {
  NOTEHEAD_HEIGHT,
  NOTEHEAD_WIDTH,
  STEM_WIDTH,
  accidentalGeometry,
  eventAnchor,
  eventX,
  notehead,
  pitchY,
  restGeometry,
  staffGeometry,
  staffLineY,
  staffPositionForPitch,
  stemForNotehead,
  type AccidentalGeometry,
  type EventAnchor,
  type GeometryMeasureContext,
  type GeometryBase,
  type NoteheadGeometry,
  type Point,
  type Rect,
  type RestGeometry,
  type StaffGeometry,
  type StemGeometry,
} from "./geometry/primitives.js";
export {
  beamForHeads,
  articulationMark,
  directionMark,
  dotForEvent,
  dotCount,
  dotsForBounds,
  dotsForEvent,
  flagForDuration,
  flagForStem,
  lyricMark,
  textMark,
  slurBetween,
  tieBetween,
  type BeamGeometry,
  type DotGeometry,
  type FlagGeometry,
  type MarkGeometry,
  type SlurGeometry,
  type TieGeometry,
} from "./geometry/marks.js";
export {
  applyCommand,
  type CommandResult,
  parseCommand,
  serializeCommand,
  type CommandParseResult,
  type SerializedCommandEnvelope,
  type DeleteEventCommand,
  type InsertEventCommand,
  type ReplaceEventCommand,
  type SetEventPitchCommand,
  type SetChordPitchCommand,
  type SetEventDurationCommand,
  type MoveEventCommand,
  type UpdateMeasureCommand,
  type RenameStaffCommand,
  type LabelVoiceCommand,
  type AddPartCommand,
  type RemovePartCommand,
  type AddStaffCommand,
  type RemoveStaffCommand,
  type AddMeasureCommand,
  type RemoveMeasureCommand,
  type AddVoiceCommand,
  type RemoveVoiceCommand,
  type AddDirectionCommand,
  type UpdateDirectionCommand,
  type RemoveDirectionCommand,
  type ScoreCommand,
} from "./commands/commands.js";
export { applyTransaction, type TransactionResult } from "./commands/transaction.js";
export {
  applyHistoryTransaction,
  applyHistoryCommand,
  createHistory,
  redo,
  undo,
  type CommandHistory,
  type HistoryResult,
} from "./commands/history.js";

export {
  BRAVURA_VERSION,
  SMUFL_ANCHORS,
  SMUFL_ENGRAVING_DEFAULTS,
  SMUFL_FONT_NAME,
  SMUFL_GLYPH_DATA,
  SMUFL_UNITS_PER_EM,
  SMUFL_UNITS_PER_STAFF_SPACE,
  accidentalGlyphName,
  articulationGlyphName,
  dynamicGlyphName,
  fermataGlyphName,
  clefGlyphName,
  flagGlyphName,
  metNoteGlyphName,
  ornamentGlyphName,
  ottavaGlyphName,
  pedalGlyphName,
  tremoloGlyphName,
  tupletDigitGlyphName,
  hasSmuflGlyph,
  noteheadGlyphName,
  placeSmuflGlyph,
  placeSmuflGlyphAtOrigin,
  restGlyphName,
  smuflAnchor,
  smuflAnchors,
  smuflGlyph,
  smuflGlyphMetrics,
  smuflGlyphNames,
  timeSignatureDigitGlyphName,
  type GlyphDirection,
  type NoteheadShapeName,
  type PlacedSmuflGlyph,
  type PlacedSmuflGlyphAtOrigin,
  type SmuflAnchor,
  type SmuflEngravingDefaults,
  type SmuflGlyphData,
  type SmuflGlyphMetrics,
} from "./glyphs/smufl.js";
export {
  renderScoreSvg,
  type SvgRenderOptions,
  type SvgRenderResult,
} from "./render/svg.js";
export {
  renderScoreLayoutSvg,
  type ScoreLayoutSvgPage,
  type ScoreLayoutSvgResult,
} from "./render/layout.js";
export {
  layoutScore,
  type LayoutMode,
  type LayoutOptions,
  type LayoutPage,
  type LayoutMeasure,
  type ScoreLayoutResult,
  type LayoutStaff,
  type LayoutSystem,
  type ScoreLayout,
} from "./layout/layout.js";

export interface ParseRequest {
  readonly source: string;
  readonly format: "musicxml";
}

export interface ParseResult<TScore = unknown> {
  readonly score: TScore | null;
  readonly diagnostics: readonly import("./diagnostics.js").Diagnostic[];
}

export interface LayoutResult<TLayout = unknown> {
  readonly layout: TLayout;
  readonly diagnostics: readonly import("./diagnostics.js").Diagnostic[];
}

export interface RenderResult {
  readonly svg: string;
  readonly diagnostics: readonly import("./diagnostics.js").Diagnostic[];
}

/**
 * The public orchestration boundary. Parser, layout, and renderer modules are
 * replaceable behind this interface and must not depend on a host application.
 */
export interface NotationEngine<TScore = unknown, TLayout = unknown> {
  parse(request: ParseRequest): ParseResult<TScore>;
  layout(score: TScore): LayoutResult<TLayout>;
  render(layout: TLayout): RenderResult;
}

export { detectMusicFormat, type DetectMusicFormatOptions } from "./formats/detect.js";
export { importMusic, exportMusic } from "./formats/api.js";
export { listFormatCapabilities, listSupportedFormats } from "./formats/registry.js";
export { inspectZipContainer, type ZipEntrySummary, type ZipInspectionResult } from "./formats/zip.js";
export {
  emptyLossReport,
  lossReport,
  type ContainerId,
  type DetectionEvidence,
  type ExportRequest,
  type FidelityClass,
  type FormatCapability,
  type FormatDetectionResult,
  type FormatId,
  type FormatLimits,
  type FormatStatus,
  type ImportRequest,
  type LossAction,
  type LossEntry,
  type LossReport,
  type MusicExportResult,
  type MusicImportResult,
  type MusicInput,
} from "./formats/contracts.js";
