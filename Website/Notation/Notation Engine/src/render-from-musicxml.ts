import type {
  Chord,
  FermataPlacement,
  Measure,
  MeasureEvent,
  Note,
  Rest,
  SlideKind,
} from './core/index.js';
import type { Duration, DurationType } from './core/duration.js';
import type { GlyphSource } from './config/config.js';
import {
  getEngravingDefault,
  getFontInfo,
  getGlyph,
  resetMusicFontMetrics,
  selectMusicFontMetrics,
} from './glyphs/index.js';
import { setMissingGlyphReporter } from './render/glyph.js';
import {
  ALTO_CLEF,
  BARITONE_C_CLEF,
  BASS_CLEF,
  MEZZO_SOPRANO_CLEF,
  PERCUSSION_CLEF,
  SOPRANO_CLEF,
  TAB_CLEF,
  TENOR_CLEF,
  TREBLE_CLEF,
  type ClefDefinition,
  type StemDirection,
  accidentalX,
  tryAccidentalGlyphName,
  assignAccidentalColumns,
  beamDirection,
  beamYAtX,
  computeBarlineGeometry,
  barlineEngravingMetrics,
  type BarlineEngravingMetrics,
  computeVoltaGeometry,
  voltaLabel,
  computeBeamShape,
  computeBeamSegments,
  graceNoteGlyphName,
  computeLedgerLines,
  computeStemLength,
  createAccidentalState,
  evaluateAccidental,
  articulationGlyphName,
  articulationPlacement,
  articulationSide,
  fermataGlyphName,
  beamedEventIndices,
  groupBeams,
  groupBeamsFromHints,
  hasExplicitBeams,
  ornamentGlyphName,
  ornamentXOffset,
  computeSlurShape,
  slurSide,
  computeTupletBracketShape,
  tupletBracketNeeded,
  tupletDigitGlyphName,
  tupletSide,
  computeHairpinShape,
  dynamicGlyphName,
  dynamicSide,
  cancellationNaturals,
  keySignatureAccidentals,
  type CancellationNatural,
  type KeySignatureAccidental,
  middleLineY,
  needsFlag,
  staffTopLineY,
  numBeamLines,
  resolveStemDirection,
  computeTieShape,
  tieSide,
  computeSlideShape,
  resolveNoteheadCollision,
  voiceForcedDirection,
  voiceRestOffset,
  restGlyphName,
  restY,
  shouldShowBarNumber,
  staffPositionForPitch,
  timeSignature,
  computeStaffGeometry,
  type AccidentalState,
  type BarlineType,
  type BeamStyle as BeamStyleOption,
  chordSymbolLayout,
  tremoloGlyphName,
  tremoloPlacement,
  computeArpeggioShape,
  computeNonArpeggioShape,
  arpeggioMaxHalfWidth,
  arpeggioShapeInkRange,
  NON_ARPEGGIO_HOOK_LENGTH,
  computeOctaveShiftGeometry,
  octaveShiftLabel,
  octaveShiftMetrics,
  octaveShiftOffsetFromStaff,
  type OctaveShiftSide,
  computePedalLineShape,
  pedalLineY,
  pedalMetrics,
  computeRehearsalMarkBox,
  layoutLyricRow,
  lyricRowBaselineY,
  lyricHyphenGlyphName,
  lyricElisionGlyphName,
  estimateTextWidth,
  TEXT_ASCENT_PER_EM,
  glyphInk,
  glyphInkWidth,
  type LyricSyllableBox,
} from './geometry/index.js';
import { renderSlide } from './render/slide.js';
import {
  expandClosedHiHatQuarterNotesToEighthPulse,
  mergeDrumMappingTable,
  type DrumMappingTable,
} from './drums/index.js';
import {
  MappingRegistry,
  DEFAULT_MAPPING_REGISTRY,
  drumLookupDiagnostics,
  type MappingContext,
} from './mapping/index.js';
import {
  computeSystemLayoutVariableGaps,
  computeScrollLayout,
  emptySkyline,
  addToSkyline,
  computeStaffDistance,
  computeSystemHeader,
  computeMidSystemChange,
  headerChangesBetween,
  headerLeadingPad,
  type MidSystemChangeLayout,
  type Skyline,
} from './layout/index.js';
import { fretDigitGlyphNames, stringNumberGlyphName, tabStringPosition } from './geometry/index.js';
import { metronomeNoteGlyphName, metronomeDotGlyphName } from './geometry/metronome.js';
import { dotPlacements, chordDotPlacements } from './geometry/augmentation-dot.js';
import { ENGRAVING_STYLE } from './notation-defaults/engraving-style.js';
import { STANDARD_STAFF_LINES, staffLinesFor } from './notation-defaults/staff-position.js';
import { renderAugmentationDots } from './render/augmentation-dot.js';
import { renderMetronomeMark, metronomeMarkWidth } from './render/metronome.js';
import { TICKS_PER_QUARTER } from './core/duration-math.js';
import {
  computePlaybackData,
  notationEventId,
  DEFAULT_REPEAT_TIMES,
  type PlaybackData,
  type RepeatMeasureSpec,
} from './playback/index.js';
import {
  renderBrace,
  renderSystemBracket,
  renderTabNumber,
  renderWavyLine,
  svgGlyphText,
  svgGroup,
  svgNumber,
  SMUFL_STAFF_SPACES_PER_EM,
} from './render/index.js';
import { renderBoundingBoxOverlay, renderSkylineOverlay } from './render/debug-overlay.js';
import {
  computeDebugSkylines,
  filterDiagnostics,
  measureSvgBoxes,
  verticalInkSpan,
} from './debug/index.js';
import {
  braceLeftBand,
  computeBraceShape,
  computeBracketShape,
  computeWavyLineShape,
  groupBarlineEnd,
  needsBrace,
  needsContinuousBarline,
} from './geometry/index.js';
import {
  drawSpanAcrossSystems,
  spanHasWidth,
  splitSpanAcrossSystems,
  type SystemEdges,
  type SystemSpanSegment,
} from './geometry/span.js';
import { requireGlyph } from './glyphs/glyph-table.js';
import type {
  Diagnostic,
  MeasureAttributes,
  PositionedAttributeChange,
  OctaveShiftEvent,
} from './parser/index.js';
import { parseMusicXml, type ParseMusicXmlOptions, type ParseResult } from './parser/index.js';
import { diagnostic } from './parser/musicxml/diagnostic.js';
import { errorMessage } from './errors.js';
import type { ScoreDefaults, ScoreLineWidths } from './parser/musicxml/defaults.js';
import {
  resolveConfigWithDiagnostics,
  styleValueAt,
  type EngineConfig,
  type FontSizeConfig,
  type NoteheadMappingConfig,
  type PartialEngineConfig,
  type ResolvedStyle,
  type SpacingConfig,
  type TextConfig,
} from './config/index.js';
import { STROKE_STYLE_PATHS } from './render/stroke.js';
import {
  computePageLayout,
  type PageMeasureInput,
  type PageVerticalSpacing,
} from './layout/index.js';
import { measure as makeMeasure } from './core/index.js';
import {
  computeReferenceDuration,
  computeProportionalPositions,
  computeAttackSpace,
  applyMinimumDistance,
  type SpacingEvent,
} from './layout/spacing.js';
import {
  createSvgDocument,
  hasBackground,
  renderAccidental,
  renderBarline,
  renderVolta,
  renderRepeatCount,
  renderBarNumber,
  renderBeam,
  renderClef,
  renderCancellationNaturals,
  renderFlag,
  renderKeySignature,
  renderLedgerLines,
  renderMark,
  renderNotehead,
  renderHairpin,
  renderRest,
  renderSlur,
  renderStaff,
  renderStem,
  renderTie,
  renderTupletBracket,
  renderTupletNumber,
  renderTimeSignature,
  noteheadWidth,
  renderChordSymbol,
  renderTremolo,
  renderArpeggio,
  renderNonArpeggio,
  stemAttachPoint,
  stemGeometry,
  renderLyricRow,
  renderOctaveShift,
  renderPedalLine,
  renderRehearsalMark,
  renderWords,
  renderText,
  svgRect,
} from './render/index.js';

/** How far down from the SVG's top the staff's BOTTOM line sits -- leaves room above for stems/ledger lines/accidentals in this deliberately naive layout. */
/** A staff space of air between the outermost ink and the edge of a fitted picture. */
const FIT_MARGIN = 1;
/**
 * How far past the staff's own lines a fitted box always reaches, top
 * and bottom, even on a score whose ink does not.
 *
 * §17.3 leaves drawing the playhead to the host, and a host draws it
 * around the staff rather than around the notes -- the piano page's
 * capsule overhangs by 1.1 staff spaces. A box trimmed to the ink of a
 * score that never leaves the staff would cut that marker in half, so
 * this is the floor the trim never goes under. A shade more than 1.1,
 * because the number belongs to the host and this is the engine
 * leaving room for it rather than knowing it.
 */
const PLAYHEAD_OVERHANG = 1.25;
const STAFF_BOTTOM_Y = 8;
const SYSTEM_HEIGHT = 16;
const MEASURE_WIDTH = 24;

/**
 * Phase 50/§8: every element category `config.colors.overrides` can be
 * keyed by.
 *
 * §8's ColorConfig deliberately types `overrides` as a plain
 * string-keyed map (the `config/` module may import from nothing else in
 * the codebase, §4.1), so this union is where the real key set is
 * *stated*. A caller writing `{ overrides: { notehead: '#c00' } }` is
 * writing one of these names; anything else silently matches nothing,
 * which is why the supported names are enumerated here rather than left
 * to be discovered from the renderer's call sites.
 */
export type ColorCategory =
  | 'staff'
  | 'ledger'
  | 'barline'
  | 'brace'
  | 'notehead'
  | 'stem'
  | 'flag'
  | 'beam'
  | 'rest'
  | 'accidental'
  | 'clef'
  | 'keySignature'
  | 'timeSignature'
  | 'tie'
  | 'slide'
  | 'slur'
  | 'tuplet'
  | 'mark'
  | 'dynamic'
  | 'hairpin'
  | 'tempo'
  | 'barNumber'
  | 'tabNumber'
  | 'volta'
  // Phase 55/§19.10: the text layer. Each is its own category because
  // they are drawn from two different fonts (a lyric's words and a
  // chord symbol's root are ordinary text; the punctuation between them
  // is SMuFL) and a host may well want them coloured differently.
  | 'lyric'
  | 'chordSymbol'
  | 'rehearsalMark'
  | 'text';

/**
 * Phase 50/§8: the drawing values the renderer reads, resolved ONCE from
 * an `EngineConfig` at the top of `renderFromMusicXml` and then carried
 * on `RenderCtx` to every function that draws anything.
 *
 * §8's own rule is "nothing user-facing may be hardcoded anywhere else
 * in the engine". Before this phase the renderer held `INK_COLOR`,
 * `FONT_FAMILY`, `BACKGROUND_COLOR`, `PX_PER_STAFF_SPACE` and
 * `DEFAULT_BEAM_STYLE` as module constants and read the default drum
 * table directly, so those options existed in the config object without
 * doing anything. This type is what replaced them: resolving in one
 * place (rather than each call site reaching into `config` itself) keeps
 * the ~30 drawing calls reading one short name each, and makes the merge
 * work -- the drum table, the notehead overrides -- happen once per
 * render instead of once per note.
 */
interface RenderTheme {
  readonly ink: string;
  readonly background: string;
  /** The SMuFL font every glyph is drawn in (`config.fonts.musicFont`). */
  readonly musicFont: string;
  /** Which artwork notation glyphs come from (`config.glyphs.source`, Part W). */
  readonly glyphSource: GlyphSource;
  /** The ordinary text font for non-glyph text -- bar numbers today. */
  readonly textFont: string;
  readonly sizes: FontSizeConfig;
  readonly beamStyle: BeamStyleOption;
  /** `DEFAULT_DRUM_MAPPING_TABLE` with `config.drums.mapping` merged on top (§13.3). */
  readonly drumMap: DrumMappingTable;
  readonly noteheadMapping: NoteheadMappingConfig;
  /** `config.colors.overrides[category]`, falling back to `config.colors.ink`. */
  readonly colorOf: (category: ColorCategory) => string;
  /**
   * Integration W: the FILE's own `<defaults><appearance><line-width>`,
   * in staff spaces. See `lineWidth` below for what it is for and where
   * it sits in the order of precedence.
   */
  readonly fileLineWidths: ScoreLineWidths;
  /** `config.layout.minStrokeWidth`: the thinnest any line may be drawn, in staff spaces. */
  readonly minStrokeWidth: number;
  /**
   * The resolved engraving-style table (`config.style`), and the dotted
   * paths the caller actually set (`config.styleOverrides`).
   *
   * Both are needed: a stroke's weight is the file's own `<line-width>`,
   * then a style OVERRIDE, then the font's `engravingDefaults`, then the
   * built-in number. Without the list of overrides the table's own
   * defaults would outrank the font the engine was handed.
   */
  readonly style: ResolvedStyle;
  readonly styleOverrides: readonly string[];
  /**
   * Part E: the instrument-neutral mapping registry every note's staff
   * position and notehead come from. Carried on the theme, which is
   * resolved once per render and read by every drawing call, so the
   * registry is reached without threading a second parameter through
   * `RenderCtx`'s every construction site.
   */
  readonly mappingRegistry: MappingRegistry;
}

/**
 * How thick to draw a line, resolved in the order that is actually
 * right:
 *
 *  1. the FILE's own `<defaults><appearance><line-width>`, because a
 *     file that states the engraving it was written with is the
 *     authority on it -- the same §10.8 rule the beam hints already
 *     follow;
 *  2. the music font's own SMuFL engraving default;
 *  3. a hardcoded fallback, for a font whose metadata omits the metric.
 *
 * `fileKey` is undefined for the handful of widths MusicXML has no
 * `<line-width>` type for at all (beam SPACING, a barline's separation,
 * a dashed barline's dashes), which then resolve from the font as
 * before.
 */
/**
 * The weight a caller asked for through the style table, or `undefined`
 * when they did not ask.
 *
 * Only an OVERRIDE counts. `stroke.staff` sits in the table with the
 * house number whether or not anyone set it, so reading the leaf
 * unconditionally would make the table's default outrank the font's own
 * `engravingDefaults` -- the engine would draw Bravura's staff lines at
 * the house 0.13 even when the font said something else. The override
 * list says whether the number came from the caller or from the table.
 */
function styleStroke(theme: RenderTheme, smuflKey: string): number | undefined {
  const path = (STROKE_STYLE_PATHS as Record<string, string>)[smuflKey];
  if (path === undefined || !theme.styleOverrides.includes(path)) return undefined;
  const value = styleValueAt(theme.style, path);
  return typeof value === 'number' ? value : undefined;
}

/**
 * How far a ledger line extends beyond the notehead, on each side.
 *
 * Same precedence rule as `lineWidth`, minus the file's `<line-width>`
 * step (MusicXML has no line-width type for a ledger extension): an
 * explicit `note.ledgerLineLength` override wins, then the font's own
 * SMuFL `legerLineExtension`, then the house number. Only an OVERRIDE
 * counts -- the table's default must not outrank the font the engine was
 * handed, or every Bravura score would be drawn at the house number.
 */
function ledgerExtension(theme: RenderTheme): number {
  const asked = theme.styleOverrides.includes('note.ledgerLineLength')
    ? theme.style.note.ledgerLineLength
    : undefined;
  return asked ?? getEngravingDefault('legerLineExtension') ?? LEDGER_EXTENSION_FALLBACK;
}

function lineWidth(
  theme: RenderTheme,
  fileKey: keyof ScoreLineWidths | undefined,
  smuflKey: string,
  fallback: number,
): number {
  const stated = fileKey === undefined ? undefined : theme.fileLineWidths[fileKey];
  const width = stated ?? styleStroke(theme, smuflKey) ?? getEngravingDefault(smuflKey) ?? fallback;
  // Every stroke in the engine comes through here, which is what makes
  // `minStrokeWidth` one line rather than thirty. See its own comment
  // in `config.ts` for why a floor and not a multiplier.
  return Math.max(width, theme.minStrokeWidth);
}

/**
 * The barline metrics for this render, resolved once.
 *
 * Both the header (which reserves room for a barline drawn at a measure's
 * left edge) and the drawing pass call this, so the room reserved and the
 * ink drawn in it are the same six numbers -- see
 * `barlineEngravingMetrics` for the drift that made that worth stating.
 */
function barlineMetricsFor(theme: RenderTheme): BarlineEngravingMetrics {
  return barlineEngravingMetrics({
    statedThin: theme.fileLineWidths.lightBarline,
    statedThick: theme.fileLineWidths.heavyBarline,
    fontDefault: getEngravingDefault,
    style: {
      thin: theme.style.barline.width,
      thick: theme.style.barline.endWidth,
      separation: theme.style.barline.doubleDistance,
      endSeparation: theme.style.barline.endDistance,
      dot: theme.style.stroke.repeatDot,
      dashLength: theme.style.stroke.dashLength,
      gapLength: theme.style.stroke.gapLength,
      tickLength: theme.style.barline.tickLength,
    },
    minStrokeWidth: theme.minStrokeWidth,
  });
}

function buildTheme(
  config: EngineConfig,
  fileDefaults: ScoreDefaults | undefined,
  mappingRegistry: MappingRegistry,
): RenderTheme {
  const overrides = config.colors.overrides;
  return {
    ink: config.colors.ink,
    background: config.colors.background,
    musicFont: config.fonts.musicFont,
    glyphSource: config.glyphs.source,
    textFont: config.fonts.textFont,
    sizes: config.fonts.sizes,
    beamStyle: config.beam.style,
    drumMap: mergeDrumMappingTable(config.drums.mapping),
    noteheadMapping: config.noteheadMapping,
    colorOf: (category) => overrides?.[category] ?? config.colors.ink,
    fileLineWidths: fileDefaults?.lineWidths ?? {},
    minStrokeWidth: Math.max(0, config.layout.minStrokeWidth ?? 0),
    style: config.style,
    styleOverrides: config.styleOverrides,
    mappingRegistry,
  };
}

/**
 * The WITHIN-measure spacing constants: the caller's own
 * `config.spacing`, with `justify` forced off.
 *
 * Taken from the resolved config rather than written out again here.
 * They WERE written out again here, and drifted: the copy still said
 * `minNoteDistance: 0.5` after the config had moved to the house 0.35,
 * so the measure the reader saw was spaced by a number nothing else in
 * the engine used.
 *
 * `justify: false` is not a drift but a decision -- see the note on
 * `pageSpacingConfig` in `renderFromMusicXml` for why a scroll system
 * is never justified while a page system is. Integration L's
 * `config.spacing` feeds the between-measure justification instead.
 */
function withinMeasureSpacing(spacing: SpacingConfig): SpacingConfig {
  return { ...spacing, justify: false };
}
/**
 * What one attack is WIDE, for §14.2's minimum-distance floor.
 *
 * This used to be an approximation, and said so: a flat 1.0 for the
 * notehead, plus a flat 1.0 whenever the note's own `alter` was
 * non-zero. Both halves were wrong, and the second one was wrong in a
 * way that showed.
 *
 * `alter !== 0` is not "an accidental is drawn". In five sharps every
 * F, C, G, D and A in the piece has `alter: 1` and NO accidental --
 * the key signature has already said so. The old estimate reserved a
 * full staff space for an accidental on nearly every note of such a
 * score, and since that allowance becomes the segment's own minimum
 * width, the floor then bound on nearly every segment and flattened
 * the spacing: on the owner's own file a sixteenth's segment came out
 * exactly as wide as an eighth's, where it should be half.
 *
 * So the measurement pass now runs the SAME accidental state machine
 * the renderer runs (`drawnAccidentalTicks`), and these are real glyph
 * widths rather than round numbers.
 */
const NOTEHEAD_WIDTH_FALLBACK = 1.18;

/** How far one attack's ink reaches RIGHT of its x: the notehead, and its augmentation dots. */
function attackWidth(dots: number, style: ResolvedStyle = ENGRAVING_STYLE): number {
  const notehead = glyphWidthOf('noteheadBlack') || NOTEHEAD_WIDTH_FALLBACK;
  if (dots <= 0) return notehead;
  return notehead + style.note.dotNoteDistance + dots * style.note.dotDotDistance;
}

/**
 * How far it reaches LEFT of its x: its accidental, and the gap between
 * that and the notehead.
 *
 * Its own number because an accidental is drawn BEFORE its notehead. It
 * widens the gap coming INTO this attack, not the one leaving it, and
 * folding it into the width put that room after the note that needed
 * it instead of before.
 */
interface AccidentalRunMetrics {
  readonly left: number;
  readonly right: number;
  readonly centerGlyphOffset: number;
  readonly rightGlyphOffset: number;
  readonly leftWrapper?: string;
  readonly rightWrapper?: string;
}

function glyphInkBoundsX(glyphName: string): { readonly left: number; readonly right: number } {
  const ink = glyphInk(glyphName);
  return { left: ink.left, right: ink.right };
}

/** A glyph's vertical ink, relative to its own origin -- negative is below. */
function glyphInkBoundsY(glyphName: string): { readonly top: number; readonly bottom: number } {
  const ink = glyphInk(glyphName);
  return { top: ink.top, bottom: ink.bottom };
}

/**
 * How far a fermata's ORIGIN sits from the origin of the glyph it marks, so
 * that the fermata's own ink clears that glyph's ink by `fermata.inkGap`.
 *
 * A fixed offset from the origin cannot do this: origin-to-ink distance is a
 * property of each glyph. A quarter rest reaches 1.5 staff spaces below its
 * origin while a whole rest reaches 0.54, so one offset measured from the
 * origin left the fermata's bow flush against a quarter rest (clearance
 * 0.000) and 0.96 clear of a whole one. The above side had the mirror
 * problem -- 2.49 over a notehead but flush against a quarter rest.
 */
function fermataOffsetFrom(
  markedGlyph: string,
  placement: FermataPlacement,
  style: ResolvedStyle,
): number {
  // `glyphInkBoundsY` is font space (positive is UP); the y this is added to
  // is screen space (positive is DOWN), so an ink edge at font-space `e`
  // sits at `origin - e` on screen.
  const marked = glyphInkBoundsY(markedGlyph);
  const fermata = glyphInkBoundsY(fermataGlyphName('normal', placement));
  // Above: the fermata's ink bottom lands one gap above the marked ink's
  // top. Below: its ink top lands one gap below the marked ink's bottom.
  const gap = style.fermata.inkGap;
  return placement === 'above'
    ? -marked.top - gap + fermata.bottom
    : -marked.bottom + gap + fermata.top;
}

/** Compose accidental and optional wrapper ink using each glyph's real x-bearing. */
function accidentalRunMetrics(
  glyphName: string,
  parentheses = false,
  bracket = false,
): AccidentalRunMetrics {
  const leftWrapper = parentheses
    ? 'accidentalParensLeft'
    : bracket
      ? 'accidentalBracketLeft'
      : undefined;
  if (leftWrapper === undefined) {
    const bounds = glyphInkBoundsX(glyphName);
    return { ...bounds, centerGlyphOffset: 0, rightGlyphOffset: 0 };
  }

  const rightWrapper = parentheses ? 'accidentalParensRight' : 'accidentalBracketRight';
  const gap = 0.06;
  const leftBounds = glyphInkBoundsX(leftWrapper);
  const accidentalBounds = glyphInkBoundsX(glyphName);
  const rightBounds = glyphInkBoundsX(rightWrapper);
  const centerGlyphOffset = leftBounds.right + gap - accidentalBounds.left;
  const rightGlyphOffset = centerGlyphOffset + accidentalBounds.right + gap - rightBounds.left;
  return {
    left: Math.min(
      leftBounds.left,
      centerGlyphOffset + accidentalBounds.left,
      rightGlyphOffset + rightBounds.left,
    ),
    right: Math.max(
      leftBounds.right,
      centerGlyphOffset + accidentalBounds.right,
      rightGlyphOffset + rightBounds.right,
    ),
    centerGlyphOffset,
    rightGlyphOffset,
    leftWrapper,
    rightWrapper,
  };
}

function accidentalDrawingWidth(glyphName: string, parentheses = false, bracket = false): number {
  const metrics = accidentalRunMetrics(glyphName, parentheses, bracket);
  return metrics.right - metrics.left;
}

function accidentalGroupOriginX(
  noteX: number,
  glyphName: string,
  column: number,
  parentheses = false,
  bracket = false,
  style: ResolvedStyle = ENGRAVING_STYLE,
): number {
  const metrics = accidentalRunMetrics(glyphName, parentheses, bracket);
  return accidentalX(noteX, metrics.right - metrics.left, column, style) - metrics.left;
}

function attackLeading(
  accidentalWidth: number | undefined,
  style: ResolvedStyle = ENGRAVING_STYLE,
): number {
  if (accidentalWidth === undefined) return 0;
  return accidentalWidth + style.note.accidentalNoteDistance;
}
/**
 * How far apart a tablature staff's lines sit, in staff spaces.
 *
 * The house TAB staff types -- every one of them, from four strings to
 * six -- space their lines 1.5 apart rather than 1, and the reason is
 * structural: a fret number is written ON a line, so the digits of two
 * adjacent strings would touch at the ordinary spacing. See
 * `notation-defaults/strings.ts`.
 */
const TAB_LINE_DISTANCE = 1.5;
/**
 * The small pad every measure leaves at its own left edge, before
 * anything is drawn -- so a clef, or the first notehead, is not flush
 * against the barline.
 *
 * This is ALL an ordinary measure reserves. The real header width is
 * computed per measure by `headerWidths` (clef + key signature + time
 * signature, only where the measure actually draws them), because a
 * header is not a constant: a four-sharp key signature needs 10.5, and
 * a measure that restates nothing needs just this.
 *
 * It used to be one constant, `MEASURE_HEADER_ALLOWANCE = 6.0`, applied
 * to every measure. That was two bugs at once -- too NARROW where a key
 * signature was restated (the tempo mark and the playback cursor landed
 * inside the header) and too WIDE everywhere else (five staff spaces of
 * empty air after every barline, which is what made this engine's drum
 * output look wrong).
 */
const MEASURE_LEADING_PAD = headerLeadingPad();

/**
 * The fallback header width for a measure with no layout entry of its
 * own -- `positionToX`'s last resort, and nothing else. Kept at the old
 * constant's value so a caller that somehow reaches it is no worse off
 * than before.
 */
const MEASURE_HEADER_ALLOWANCE = 6.0;

/**
 * Integration M: a tempo mark is drawn ABOVE the staff (§9.21), but "above
 * the staff" is not the same as "above the staff's top LINE" -- stems,
 * beams and flags get there first. Integration D placed the mark a fixed
 * 2.5sp above the top line, which on any chart whose notes sit high (a
 * drum chart's hi-hat line is the top line) put it straight through the
 * beams. These are the clearances measured from the real content instead.
 */
/**
 * The metNote* glyphs are tall -- the stem reaches well above the shared
 * baseline -- so the mark needs this much room above it. The tallest of
 * the family this engine can draw is `metNote8thUp`, whose bounding box
 * reaches 2.784sp; this is that, rounded up.
 */
/**
 * A volta bracket's end hooks drop this far toward the staff, and the
 * bracket itself is drawn this much clear of the bar-number band below
 * it.
 *
 * The bracket sits ABOVE the bar numbers rather than the other way
 * round, which is the reverse of the usual engraving order. Deliberate:
 * bar numbers are drawn at a measure's own left edge, which is exactly
 * where a volta starts, and the two would collide on precisely the
 * measures a volta cares about. Putting the bracket higher costs a
 * little air above the staff on a score that has voltas, and nothing at
 * all on a score that does not.
 */
/**
 * How far above the top staff line a volta bracket's horizontal line sits
 * -- clear of the bar-number band beneath it.
 *
 * The three numbers are the style table's own: the bracket clears the bar
 * number's gap and the digits' height, and then the clearance the bracket
 * keeps from the numbers, and its hooks drop by `voltaHookDepth`.
 */
function voltaGapAboveStaff(sizes: { readonly barNumber: number }, style: ResolvedStyle): number {
  return (
    style.marks.barNumberGap +
    sizes.barNumber +
    style.marks.voltaBarNumberClearance +
    style.marks.voltaHookDepth
  );
}

/** One volta bracket to draw: the measures it covers, its numbers, and whether it closes (a `discontinue` ending, and one running off the end of the score, do not). */
interface VoltaSpan {
  readonly measureNumbers: readonly number[];
  readonly numbers: readonly number[];
  readonly closed: boolean;
}

/**
 * The volta brackets a score's measures describe.
 *
 * A volta runs from the measure that OPENS it to whichever comes first:
 * the measure that closes it (`<ending type="stop">`), the measure
 * before the next volta opens, or the end of the score. MusicXML states
 * the open and the close independently and real files leave the close
 * off -- so the "next volta opens" and "score ends" cases are not error
 * recovery, they are the ordinary reading.
 */
function voltaSpans(specs: readonly RepeatMeasureSpec[]): readonly VoltaSpan[] {
  const spans: VoltaSpan[] = [];
  for (let i = 0; i < specs.length; i++) {
    const numbers = specs[i]?.endingStart;
    if (numbers === undefined) continue;
    const measureNumbers: number[] = [];
    let closed = false;
    for (let j = i; j < specs.length; j++) {
      const spec = specs[j];
      if (spec === undefined) break;
      if (j > i && spec.endingStart !== undefined) break;
      measureNumbers.push(spec.measureNumber);
      if (spec.endingStop) {
        closed = spec.endingDiscontinue !== true;
        break;
      }
    }
    if (measureNumbers.length > 0) spans.push({ measureNumbers, numbers, closed });
  }
  return spans;
}

/**
 * §9.19/§9.20 specify each mark's SIDE, not its distance -- no source
 * gives one universal number, exactly as Phase 24's beam-slope cap and
 * Phase 31's hairpin spread already found. These are chosen, consistent
 * values, and every one of them is an INK clearance: the gap between the
 * mark's own ink and the ink of whatever it sits beside -- the notehead,
 * or the mark already there -- never between two glyph ORIGINS.
 *
 * That distinction is the whole point. A notehead's origin sits in the
 * middle of its own ink, so an origin-based step drew a staccato 0.5
 * staff spaces from a black head but flush against a slash head, whose
 * ink reaches a full space either way. Measured from ink, one number
 * gives one visible gap on every head shape.
 *
 * ONE number for every articulation: a reader's eye does not distinguish
 * a staccato's clearance from a tenuto's, and giving each mark its own
 * value is how the same page ends up with two different gaps.
 */
/**
 * A fermata is read at a glance from across the page, so it takes the
 * widest gap of the three. The same number is used over a REST (see
 * `fermataOffsetFrom`), so a fermata sits the same distance from a
 * notehead as it does from a quarter rest.
 */

/**
 * Integration I: how far a slur's endpoints and a tuplet's bracket sit
 * from the noteheads they span. Chosen values for the same reason as the
 * two gaps above -- §9.16 and §9.17 specify the SIDE and the shape, not a
 * distance, and no source gives one universal number.
 */
/**
 * The extra clearance between a tuplet bracket line and the tuplet's own
 * digit on a bracketed group.
 *
 * §9.17 draws the number on the bracket, and the two are placed from the
 * SAME `y`, so the digit's ink and the bracket's line occupy the same
 * position -- on a quarter-note triplet the line ran straight through the
 * middle of the "3". The number is lifted by its own ink height plus this
 * gap so it sits clear of the bracket, which then runs BELOW (or above)
 * the digit as a reader expects.
 */

/**
 * Integration J: how far a dynamic or hairpin sits from the staff it
 * belongs to. §9.21 specifies the SIDE ("below the staff by default")
 * and the shapes, not a distance -- another chosen value, matching the
 * gaps above. Measured from the staff's own near line, so an "above"
 * mark clears the top line by the same amount a "below" one clears the
 * bottom.
 */
/**
 * §9.21: the clear space between a dynamic and the point of a hairpin that
 * starts or stops beside it. Both sit on the same baseline, so they collide
 * horizontally unless the wedge's narrow end is pushed past the dynamic's
 * ink -- `mf` reaches 3.27 staff spaces right of its origin.
 */

/**
 * Phase 55/§19.10: how far one above-staff TEXT item sits above whatever
 * is already stacked at that x. The same kind of chosen constant as
 * DYNAMIC_GAP above -- §9.21 specifies that these marks go above the
 * staff, not the distance between them.
 */

/**
 * Phase 55: clear space between a chord symbol's own ascenders and the
 * next thing stacked above it (a tempo mark or a `<words>` direction).
 * Without it the chord symbol's `maj7` and the tempo mark's note-value
 * glyph interleave.
 */

/**
 * Phase 56/§9.25: where an arpeggio mark sits relative to the chord it
 * belongs to -- just left of the chord's own leftmost ink, reaching a
 * little past its outer heads at each end so it reads as a mark BESIDE
 * the chord rather than as part of it.
 *
 * Both are INK clearances, and both are measured against the real glyphs:
 * a chord's heads are not all half a space tall (a slash head reaches a
 * full space, a diamond 0.564), so neither can be a fixed offset from a
 * notehead ORIGIN.
 */

/**
 * Phase 56/§9.25: the horizontal room an arpeggio mark needs to the LEFT
 * of the chord's ink -- the gap plus whichever of the two marks reaches
 * further left (a bracket's hook). Derived from the marks' own geometry
 * rather than written as a number, so it cannot drift from what is drawn.
 * Used by the spacing pass (`leadingByStaff`); a chord's accidental
 * leading is added separately, since it sits between the mark and the
 * heads.
 */
function arpeggioLeadingWidth(style: ResolvedStyle): number {
  return style.spans.arpeggioGap + Math.max(arpeggioMaxHalfWidth(style), NON_ARPEGGIO_HOOK_LENGTH);
}

/**
 * How far apart two grace notes on the same attack sit, and the room the
 * whole run reserves before the note it leans on.
 *
 * Grace notes share their principal note's tick (a `<grace>` has no
 * duration), and positions are keyed by tick -- so without a per-run
 * offset every grace in the run draws on the same x as the note it
 * leans on and as each other. Two grace notes on D5 and E5 both landed
 * on x = 9.5 and overlapped by 0.78 x 1.94 staff spaces.
 *
 * The step is the widest grace glyph's own ink reach plus the small gap
 * an accidental uses, so the run reads left to right and its rightmost
 * grace clears the principal notehead. Measured from the font rather
 * than written as a number: a down-stem grace reaches further left but
 * only 0.78 right, while an up-stem one reaches 1.43 right.
 */
const GRACE_NOTE_INK_WIDTH = Math.max(
  ...['graceNoteAcciaccaturaStemUp', 'graceNoteAppoggiaturaStemUp'].map(
    (name) => glyphInkBoundsX(name).right,
  ),
);

/**
 * How far apart two grace notes are set, at the size the style table
 * gives them: the widest grace glyph's ink reach shrunk by
 * `note.graceNoteMag`, plus the gap. A smaller grace genuinely needs less
 * room, so the layout reserves and spreads by THIS number rather than the
 * full-size `GRACE_NOTE_STEP`.
 */
function graceNoteStep(style: ResolvedStyle): number {
  return GRACE_NOTE_INK_WIDTH * style.note.graceNoteMag + style.spans.graceNoteGap;
}

/**
 * The scale a reduced-size note draws at: the file's own
 * `<note-size type="grace|cue">` first (MusicXML states it as a
 * percentage), then the style table's `note.graceNoteMag` /
 * `note.cueNoteMag`. Clamped at 0.1 so a nonsense `0` cannot erase the note.
 */
function reducedNoteScale(
  kind: 'grace' | 'cue',
  style: ResolvedStyle,
  fileDefaults: ScoreDefaults | undefined,
): number {
  const styleMag = kind === 'grace' ? style.note.graceNoteMag : style.note.cueNoteMag;
  return Math.max(0.1, fileDefaults?.noteSizes[kind] ?? styleMag);
}

/** Whether this event's chord carries an arpeggio or non-arpeggio mark, i.e. needs that leading room. */
/** MusicXML cue-note optical scale. File appearance note-size='cue' overrides this. */
function cueScaleForEvent(
  event: Note | Chord | Rest,
  style: ResolvedStyle,
  fileDefaults: ScoreDefaults | undefined,
): number {
  const cue =
    event.kind === 'note'
      ? event.isCue === true
      : event.kind === 'chord' && event.notes.some((n) => n.isCue === true);
  return cue ? reducedNoteScale('cue', style, fileDefaults) : 1;
}
function scaleCueSvg(
  svg: string,
  event: Note | Chord | Rest,
  x: number,
  baselineY: number,
  style: ResolvedStyle,
  fileDefaults: ScoreDefaults | undefined,
): string {
  const scale = cueScaleForEvent(event, style, fileDefaults);
  return scale === 1
    ? svg
    : svgGroup([svg], {
        transform: `translate(${x} ${baselineY}) scale(${scale}) translate(${-x} ${-baselineY})`,
      });
}
function carriesArpeggioMark(event: Note | Chord | Rest): boolean {
  if (event.kind === 'note') {
    return event.arpeggiate !== undefined || event.nonArpeggiate === true;
  }
  if (event.kind === 'chord') {
    // A one-note "chord" is not rolled; the drawing pass ignores it too.
    return (
      event.notes.length > 1 &&
      event.notes.some((note) => note.arpeggiate !== undefined || note.nonArpeggiate === true)
    );
  }
  return false;
}

/**
 * Phase 44 wiring: the single most extreme staff-position value any note
 * on `staffNumber` reaches, expressed as a non-negative extent AWAY from
 * that staff's own near edge -- exactly the shape `Skyline`'s segments
 * need. `side: 'south'` finds how far below the bottom line the lowest
 * note goes; `'north'` finds how far above the top line the highest note
 * goes. Scans every measure/voice/staff-matching note (including chord
 * members and unpitched display positions) across the whole part, resolving
 * the clef from that event's own positioned attribute state.
 */
function worstCaseStaffExtent(
  part: { readonly id: string; readonly measures: readonly Measure[]; readonly name?: string },
  staffNumber: number,
  allAttributes: readonly MeasureAttributes[],
  side: 'north' | 'south',
  theme: RenderTheme,
  midiInstrumentsByPart: ReadonlyMap<string, number> | undefined,
  attributeTimelines: ReadonlyMap<string, readonly PositionedAttributeChange[]>,
): number {
  const firstAttrs = allAttributes.find((a) => a.partId === part.id);
  if (firstAttrs === undefined) return 0;

  const staffLines = staffLinesFor(staffNumber, firstAttrs?.staffLinesByStaff);
  const topLineY = staffTopLineY(staffLines);

  let worst: number | undefined;
  const consider = (position: number) => {
    worst =
      worst === undefined
        ? position
        : side === 'south'
          ? Math.max(worst, position)
          : Math.min(worst, position);
  };

  for (const measure of part.measures) {
    const timeline = attributeTimelines.get(`${part.id}:${measure.number}`) ?? [];
    for (const voice of measure.voices) {
      const starts = eventStartTicks(voice.events);
      voice.events.forEach((event, index) => {
        if ((event.staff ?? 1) !== staffNumber) return;
        const state = attributeStateAt(timeline, starts[index] ?? 0);
        const clefSpec =
          state !== undefined
            ? clefSpecAt(state, staffNumber)
            : (firstAttrs.clefsByStaff[staffNumber] ?? firstAttrs.clefsByStaff[1]);
        const { clefDef } = mapClef(
          clefSpec?.sign ?? firstAttrs.clefSign,
          clefSpec?.line ?? firstAttrs.clefLine,
        );
        if (!clefDef.positionsByPitch) return;
        const ctx: RenderCtx = {
          clefDef,
          measureBottomY: 0,
          staffLines: state?.staffLinesByStaff[staffNumber] ?? staffLines,
          theme,
          midiInstrumentsByPart,
          ...(part.name !== undefined ? { instrumentName: part.name } : {}),
        };
        if (event.kind === 'note') {
          consider(resolveNoteRendering(event, ctx).position);
        } else if (event.kind === 'chord') {
          for (const n of event.notes) {
            consider(resolveNoteRendering(n, ctx).position);
          }
        }
      });
    }
  }

  if (worst === undefined) return 0;
  return side === 'south' ? Math.max(0, worst) : Math.max(0, topLineY - worst);
}

/**
 * Which attacks of a measure really have an accidental drawn, and which
 * one -- the measurement pass's answer to the question the RENDERER
 * answers a second time, with the same state machine, a few hundred
 * lines below.
 *
 * It has to be the state machine and not `note.pitch.alter`, because
 * those are different questions. `alter` says what the note sounds; an
 * accidental is drawn only when that disagrees with what the key
 * signature (or an earlier note at the same step and octave, in the
 * same measure) already said. In five sharps almost every note of a
 * piece has `alter: 1` and no accidental at all.
 *
 * Three details make this the same answer the renderer reaches:
 *
 *  - state is PER STAFF. A sharp on the treble staff does not carry
 *    down to the bass.
 *  - state resets at every barline from that measure's tick-zero key;
 *    a mid-bar key change must never become the next bar's baseline.
 *  - voices are walked in the order the renderer walks them, because
 *    the state threads through that order and a different order gives
 *    a different answer on the second note of a pair.
 *
 * A staff whose clef does not place notes by pitch (a tab staff) is
 * skipped: it draws fret numbers, which carry no accidentals.
 */
function drawnAccidentalTicks(
  parts: readonly {
    readonly measure: Measure;
    readonly fifths: number;
    readonly stateAtTick: (tick: number) => PositionedAttributeChange;
    readonly isPitched: (staffNumber: number, tick: number) => boolean;
  }[],
): ReadonlyMap<number, number> {
  const drawn = new Map<number, number>();
  for (const part of parts) {
    const staffNumbers = new Set<number>();
    for (const voice of part.measure.voices) {
      for (const event of voice.events) staffNumbers.add(event.staff ?? 1);
    }
    for (const staffNumber of staffNumbers) {
      let state = createAccidentalState(part.fifths);
      let activeFifths = part.fifths;
      for (const voice of part.measure.voices) {
        const starts = eventStartTicks(voice.events);
        voice.events.forEach((event, idx) => {
          if ((event.staff ?? 1) !== staffNumber) return;
          const notes = event.kind === 'chord' ? event.notes : event.kind === 'note' ? [event] : [];
          const tick = starts[idx] ?? 0;
          const attributes = part.stateAtTick(tick);
          if (attributes.fifths !== activeFifths) {
            activeFifths = attributes.fifths;
            state = createAccidentalState(activeFifths);
          }
          if (!part.isPitched(staffNumber, tick)) return;
          for (const note of notes) {
            if (note.pitch.kind !== 'pitched') continue;
            const decision = evaluateAccidental(
              state,
              note.pitch.step,
              note.pitch.octave,
              note.pitch.alter,
              note.hasExplicitAccidental ?? false,
            );
            state = decision.newState;
            const glyphName = tryAccidentalGlyphName(note.pitch.alter, note.accidentalGlyphName);
            if (!decision.shouldDraw || glyphName === undefined) continue;
            // A chord's widest accidental is the one the attack has to
            // make room for. Use the actual source-selected glyph width:
            // Turkish/Persian and microtonal signs are not interchangeable.
            const width = accidentalDrawingWidth(
              glyphName,
              note.accidentalParentheses === true,
              note.accidentalBracket === true,
            );
            const previous = drawn.get(tick);
            if (previous === undefined || width > previous) {
              drawn.set(tick, width);
            }
          }
        });
      }
    }
  }
  return drawn;
}

/**
 * Phase 43/44 wiring: a measure's REAL, content-driven width and the
 * real x-position of every distinct tick within it -- replacing
 * Phase 21's fixed MEASURE_WIDTH and the old tick-fraction interpolation
 * that used to serve every voice and every staff alike.
 *
 * Built from EVERY voice across EVERY staff of the measure combined
 * (not staff-by-staff): Sec14's spacing is one shared horizontal
 * timeline for the whole measure, and computing it once here is what
 * keeps a bass-staff note aligned under the treble-staff note it
 * sounds with, exactly as the old per-staff-but-tick-identical formula
 * already did.
 */
function computeMeasureLayout(
  measure: Measure,
  measureTicks: number,
  measureTempoMarks: readonly {
    readonly beatUnit: string;
    readonly beatUnitDots: number;
    readonly perMinute: number;
  }[],
  /** This measure's OWN header width (see `headerWidths`), not a score-wide constant. */
  headerWidth: number,
  /** The caller's resolved `config.spacing` -- the law, its numbers, and the floors. */
  spacingConfig: SpacingConfig,
  /** `config.fonts.sizes.tempo`: how wide a tempo mark's "= 120" will be depends on the size it is set at, so the measure cannot be made wide enough for it without knowing that. */
  tempoFontSize: number,
  /**
   * Which attacks really have an accidental drawn, and which one --
   * from `drawnAccidentalTicks`, which runs the renderer's own
   * accidental state machine rather than reading each note's `alter`.
   */
  accidentals: ReadonlyMap<number, number>,
  /** Mid-measure clef/key/time glyphs that must be reserved on this shared timeline. */
  attributeTransitions: readonly PositionedAttributeTransition[],
  style: ResolvedStyle,
  fileDefaults?: ScoreDefaults,
): {
  readonly width: number;
  readonly positionsByTick: ReadonlyMap<number, number>;
  /**
   * How far §14's spacing wants it to be from the first attack to the
   * BARLINE -- the last attack's position plus the space that attack's
   * own duration earns after it.
   *
   * It is not the measure's width, and the difference is the point: the
   * measure is widened to `minMeasureWidth`'s floor here and again by
   * `justifySystem` in page mode, and the positions have to be stretched
   * by the same ratio or the notes stay packed at the bar's left end.
   * Including the last attack's own trailing space is what makes the
   * stretch even: a half note and a half rest then divide the bar in
   * half, instead of the rest being flung towards the barline.
   */
  readonly idealSpan: number;
} {
  /**
   * Every attack in the measure, whether or not anything is drawn at
   * it. A `Map` only to keep the old insertion-ordered key set; the
   * value is unused and the accidentals now come from `accidentals`.
   */
  const attacks = new Set<number>();
  /**
   * The widest thing drawn at each attack, PER STAFF.
   *
   * Per staff and not per attack, because a wide thing in one staff
   * cannot collide with anything in another -- see
   * `SpacingEvent.widthsByStaff`, which is what reads this.
   */
  const widthByTickAndStaff = new Map<number, Map<string, number>>();
  /** §9.25: one event per tick, so the FIRST attack's own arpeggio mark can be found after the loop. */
  const eventByTick = new Map<number, Note | Chord | Rest>();
  /** The same, for what reaches LEFT of each attack -- its accidental. */
  const leadingByTickAndStaff = new Map<number, Map<string, number>>();
  /** The shortest thing starting at each attack -- see where it is filled. */
  const shortestStartingByTick = new Map<number, number>();
  /**
   * How many grace notes each grace RUN holds, keyed by the attack it
   * leans on. A run shares its principal's tick, so the run's width has
   * to be reserved there as leading space -- see `applyGraceRunOffsets`.
   */
  const graceRunCountByTickAndStaff = new Map<number, Map<string, number>>();
  for (const voice of measure.voices) {
    const starts = eventStartTicks(voice.events);
    voice.events.forEach((event, idx) => {
      // Phase 43/44 wiring: a chord needs a spacing entry exactly like a
      // single note does -- it occupies its own attack point on the
      // shared timeline, and its own accidental allowance is whichever
      // of its member notes needs one. A rest also occupies its own
      // attack point (it still needs to be DRAWN somewhere consistent
      // with the rest of the measure's real spacing), just with no
      // accidental to account for. Missing the chord case was a real bug
      // caught by testing: a chord's own tick simply never entered the
      // position map, leaving it (and the note colliding with it) both
      // falling back to the old formula.
      if (event.kind !== 'note' && event.kind !== 'chord' && event.kind !== 'rest') return;
      const tick = starts[idx] ?? 0;
      attacks.add(tick);
      const staff = String(event.staff ?? 1);
      if (!eventByTick.has(tick)) eventByTick.set(tick, event);
      const put = (into: Map<number, Map<string, number>>, value: number): void => {
        let perStaff = into.get(tick);
        if (perStaff === undefined) {
          perStaff = new Map();
          into.set(tick, perStaff);
        }
        perStaff.set(staff, Math.max(perStaff.get(staff) ?? 0, value));
      };
      put(
        widthByTickAndStaff,
        attackWidth(event.duration.dots, style) * cueScaleForEvent(event, style, fileDefaults),
      );
      // §9.25: an arpeggio mark is drawn to the LEFT of its chord, so the
      // spacing pass must reserve that room before the attack -- without
      // it the mark lands on the barline, or on the previous measure's
      // last notehead. Added to (not maxed with) the accidental's own
      // leading, since a chord can need both.
      put(
        leadingByTickAndStaff,
        attackLeading(accidentals.get(tick), style) +
          (carriesArpeggioMark(event) ? arpeggioLeadingWidth(style) : 0),
      );
      // The shortest thing that BEGINS at this attack, across every
      // voice. Not the gap to
      // the next attack -- the two are equal only while nothing longer
      // is being held through it, and the spacing law reads both.
      const own = event.duration.ticks;
      const shortest = shortestStartingByTick.get(tick);
      if (own > 0 && (shortest === undefined || own < shortest)) {
        shortestStartingByTick.set(tick, own);
      }
      if (event.kind === 'note' && event.isGrace === true) {
        let perStaff = graceRunCountByTickAndStaff.get(tick);
        if (perStaff === undefined) {
          perStaff = new Map();
          graceRunCountByTickAndStaff.set(tick, perStaff);
        }
        perStaff.set(staff, (perStaff.get(staff) ?? 0) + 1);
      }
    });
  }

  // A grace run draws to the LEFT of the attack it leans on, so its whole
  // width is room the attack ahead needs -- `applyGraceRunOffsets` then
  // lays the run out across exactly that space.
  for (const [tick, counts] of graceRunCountByTickAndStaff) {
    let leading = leadingByTickAndStaff.get(tick);
    if (leading === undefined) {
      leading = new Map();
      leadingByTickAndStaff.set(tick, leading);
    }
    for (const [staff, count] of counts) {
      leading.set(staff, (leading.get(staff) ?? 0) + count * graceNoteStep(style));
    }
  }

  const transitionLeadingByTickAndStaff = new Map<number, Map<string, number>>();
  for (const transition of attributeTransitions) {
    if (transition.tick <= 0) continue;
    const width = attributeTransitionWidth(transition);
    if (width <= 0) continue;
    attacks.add(transition.tick);
    const staff = String(transition.staffNumber);
    let transitionWidths = transitionLeadingByTickAndStaff.get(transition.tick);
    if (transitionWidths === undefined) {
      transitionWidths = new Map();
      transitionLeadingByTickAndStaff.set(transition.tick, transitionWidths);
    }
    transitionWidths.set(staff, Math.max(transitionWidths.get(staff) ?? 0, width + 0.5));
    let widths = widthByTickAndStaff.get(transition.tick);
    if (widths === undefined) {
      widths = new Map();
      widthByTickAndStaff.set(transition.tick, widths);
    }
    // Register the staff even when a change falls in a gap; its symbol
    // occupies the reserved space immediately before this synthetic tick.
    widths.set(staff, Math.max(widths.get(staff) ?? 0, 0.01));
  }
  for (const [tick, transitionWidths] of transitionLeadingByTickAndStaff) {
    let leading = leadingByTickAndStaff.get(tick);
    if (leading === undefined) {
      leading = new Map();
      leadingByTickAndStaff.set(tick, leading);
    }
    for (const [staff, width] of transitionWidths) {
      leading.set(staff, (leading.get(staff) ?? 0) + width);
    }
  }

  const ticks = [...attacks].sort((a, b) => a - b);

  // Phase 43/44 wiring: a measure holding a tempo mark must be wide
  // enough for it -- the notes' own widths alone don't guarantee this
  // (a narrow pickup measure with only a rest is not wide enough to
  // hold "quarter = 120" without the mark visually overrunning the
  // barline that follows it).
  const tempoMarkMinWidth = measureTempoMarks.reduce((max, tm) => {
    const dotGlyph = tm.beatUnitDots > 0 ? metronomeDotGlyphName() : undefined;
    const markWidth = metronomeMarkWidth(
      metronomeNoteGlyphName(tm.beatUnit as DurationType),
      dotGlyph,
      tm.perMinute,
      tempoFontSize,
      style.marks.tempoNoteToEqualsGap,
      style,
    );
    return Math.max(max, headerWidth + markWidth + style.measure.trailingMargin);
  }, 0);

  /**
   * `config.spacing.minMeasureWidth`, scaled by this measure's own
   * notated length -- a 2/4 bar should not be as wide as a 4/4 one, and
   * a 12/8 bar should not be as narrow.
   *
   * Clamped at both ends. The lower clamp keeps a one-beat pickup from
   * collapsing to a quarter of a bar (a pickup still needs room for its
   * own notes plus its header); the upper one keeps a pathological
   * "measure" of twenty beats -- which real files do write, for a
   * cadenza or an unmetered passage -- from reserving a screenful of
   * blank staff.
   */
  const durationScale = Math.min(2, Math.max(0.35, measureTicks / (TICKS_PER_QUARTER * 4)));
  const minWidth = headerWidth + spacingConfig.minMeasureWidth * durationScale;

  if (ticks.length === 0) {
    // A measure with no events at all gets exactly the same standard
    // width as a measure whose events happen to be sparse -- the reader
    // should not be able to tell "nothing written here" from "one whole
    // rest written here" by the bar's width.
    return {
      width: Math.max(minWidth, tempoMarkMinWidth),
      positionsByTick: new Map(),
      idealSpan: 0,
    };
  }

  // Sec14's "duration" for spacing purposes, generalized to multiple
  // voices sharing one axis: the gap to the NEXT distinct attack point
  // (or to the measure's own end, for the last one) -- not each note's
  // own written duration, which can differ across simultaneous voices.
  const spacingEvents: SpacingEvent[] = ticks.map((tick, i) => {
    const nextTick = i + 1 < ticks.length ? (ticks[i + 1] ?? measureTicks) : measureTicks;
    const gapTicks = Math.max(1, nextTick - tick);
    const widthsByStaff = widthByTickAndStaff.get(tick) ?? new Map<string, number>();
    const leadingByStaff = leadingByTickAndStaff.get(tick) ?? new Map<string, number>();
    return {
      ticks: gapTicks,
      widthsByStaff,
      leadingByStaff,
      renderedWidth: Math.max(0, ...widthsByStaff.values()),
      leadingWidth: Math.max(0, ...leadingByStaff.values()),
      shortestSounding: shortestStartingByTick.get(tick) ?? gapTicks,
    };
  });

  const spacing = withinMeasureSpacing(spacingConfig);
  const clock = {
    referenceTicks: computeReferenceDuration(spacingEvents, TICKS_PER_QUARTER),
    ticksPerQuarter: TICKS_PER_QUARTER,
  };
  const proportional = computeProportionalPositions(spacingEvents, clock, spacing);
  const enforced = applyMinimumDistance(proportional, spacingEvents, spacing);

  /**
   * §9.25: `applyMinimumDistance` only reserves LEADING space for attacks
   * after the first -- the first one sits at the measure's own note-area
   * origin, where the space to its left belongs to the header (clef, key,
   * time signature). A rolled chord as the first thing in a bar therefore
   * put its mark on top of the time signature. Shifting the whole measure's
   * positions right by the mark's own width gives the header the room
   * instead, and the measure's width grows by the same amount below, so
   * nothing is taken from the notes.
   */
  const firstTick = ticks[0];
  const firstEvent = firstTick === undefined ? undefined : eventByTick.get(firstTick);
  // A grace run opens onto the header the same way: the run itself is
  // drawn to the LEFT of its principal's x, so its reserved leading has
  // to push the first attack right too, or the run starts inside the
  // clef/key/time signature.
  const firstGraceLeading =
    firstTick === undefined
      ? 0
      : [...(graceRunCountByTickAndStaff.get(firstTick)?.values() ?? [])].reduce(
          (max, count) => Math.max(max, count * graceNoteStep(style)),
          0,
        );
  const firstAttackLeading =
    (firstEvent !== undefined && carriesArpeggioMark(firstEvent)
      ? arpeggioLeadingWidth(style)
      : 0) + firstGraceLeading;
  const shifted = firstAttackLeading > 0 ? enforced.map((x) => x + firstAttackLeading) : enforced;

  const positionsByTick = new Map<number, number>();
  ticks.forEach((tick, i) => {
    positionsByTick.set(tick, shifted[i] ?? 0);
  });

  const lastX = shifted[shifted.length - 1] ?? 0;
  const lastEvent = spacingEvents[spacingEvents.length - 1];
  const lastWidth = lastEvent?.renderedWidth ?? 0;

  // The space the last attack earns before the barline: the same
  // duration-proportional space every other attack gets, floored (as
  // the minimum-distance pass floors every other gap) at that attack's
  // rendered width plus the minimum distance, so the last notehead can
  // never end up touching the barline however short its duration is.
  const finalSpace =
    lastEvent === undefined
      ? 0
      : Math.max(
          computeAttackSpace(lastEvent, spacingEvents[spacingEvents.length - 2], clock, spacing),
          lastWidth + spacing.minNoteDistance,
        );
  const idealSpan = lastX + finalSpace;

  // The bar is at least as wide as its own spacing asked for.
  //
  // `headerWidth + idealSpan` was NOT in this list, and under a law
  // where the last note's space can exceed the trailing margin that
  // left the bar narrower than the spacing wanted: the stretch below
  // then had nothing to stretch into, and the last note sat closer to
  // the barline than the one before it. The other three terms are
  // floors on top of it -- the measure's own minimum, the room a
  // notehead needs before the barline whatever its duration, and the
  // room a tempo mark needs.
  const width = Math.max(
    minWidth,
    headerWidth + idealSpan,
    headerWidth + lastX + lastWidth + style.measure.trailingMargin,
    tempoMarkMinWidth,
  );

  return { width, positionsByTick, idealSpan };
}
const LEDGER_EXTENSION_FALLBACK = ENGRAVING_STYLE.note.ledgerLineLength;
const LEDGER_THICKNESS_FALLBACK = ENGRAVING_STYLE.note.ledgerLineWidth;
/** The natural (unbeamed) stem length a beam group's shape starts from. */
const DEFAULT_UNBEAMED_STEM_LENGTH = ENGRAVING_STYLE.stem.length;
/** What `renderParsedMusicXml` takes: everything `renderFromMusicXml` does, minus the parser's own options (parsing already happened). */
export interface RenderParsedMusicXmlOptions {
  /**
   * Integration L/§16.2 + Phase 50/§8: the engine config. Every section
   * the renderer can act on is live -- see `buildTheme`.
   */
  readonly config?: PartialEngineConfig;
  /**
   * Part E: the instrument-neutral mapping registry. Left out, the engine
   * uses `DEFAULT_MAPPING_REGISTRY` (the percussion profile and the
   * generic pitched fallback). A host that has custom `MappingProfile`s
   * builds one with `new MappingRegistry([mappingProfileToInstrumentProfile(p), ...])`
   * and passes it here; the caller's profiles are tried before the
   * built-ins.
   */
  readonly mappingRegistry?: MappingRegistry;
}

export interface RenderFromMusicXmlOptions
  extends ParseMusicXmlOptions, RenderParsedMusicXmlOptions {}

export interface RenderFromMusicXmlResult {
  readonly svg: string;
  readonly diagnostics: readonly Diagnostic[];
  /** Phase 48/PLAN.md §17.1: the position API and event stream for this exact render -- pass this into `positionToX`/`xToPosition`/`resolvePosition`/`getEventStream` (all pure functions of it). */
  readonly playback: PlaybackData;
}

interface ClefMapping {
  readonly clefDef: ClefDefinition;
  readonly keySigClefName: string;
}

/**
 * Map a MusicXML `<clef>` to the geometry definition and the key-signature
 * family that positions its accidentals.
 *
 * `<line>` decides which clef a sign names: a C clef on line 3 is alto and on
 * line 4 is tenor, and the same sign on lines 1, 2 and 5 is soprano,
 * mezzo-soprano and baritone. Mapping every C clef that is not 3 or 4 to
 * soprano drew mezzo-soprano and baritone scores a clef a third to a fifth
 * away from the right one, with no diagnostic -- the notes landed on the
 * wrong lines and nothing said so.
 *
 * An omitted `<line>` takes MusicXML's own default per sign (G 2, F 4, C 3),
 * matching `clefForMusicXml` in `notation-defaults/clefs.ts`.
 */
function mapClef(sign: string, line: number | undefined): ClefMapping {
  if (sign === 'G') return { clefDef: TREBLE_CLEF, keySigClefName: 'treble' };
  if (sign === 'F') return { clefDef: BASS_CLEF, keySigClefName: 'bass' };
  if (sign === 'C') {
    if (line === 1) return { clefDef: SOPRANO_CLEF, keySigClefName: 'soprano' };
    if (line === 2) return { clefDef: MEZZO_SOPRANO_CLEF, keySigClefName: 'mezzo-soprano' };
    if (line === 4) return { clefDef: TENOR_CLEF, keySigClefName: 'tenor' };
    if (line === 5) return { clefDef: BARITONE_C_CLEF, keySigClefName: 'baritone-c' };
    // Line 3, and the omitted-line default the spec names for C.
    return { clefDef: ALTO_CLEF, keySigClefName: 'alto' };
  }
  if (sign === 'percussion') return { clefDef: PERCUSSION_CLEF, keySigClefName: 'treble' };
  if (sign === 'TAB') return { clefDef: TAB_CLEF, keySigClefName: 'treble' };
  return { clefDef: TREBLE_CLEF, keySigClefName: 'treble' };
}

interface PositionedAttributeTransition {
  readonly partId: string;
  readonly measureNumber: number;
  readonly tick: number;
  readonly staffNumber: number;
  readonly previous: PositionedAttributeChange;
  readonly current: PositionedAttributeChange;
  readonly clefChanged: boolean;
  readonly keyChanged: boolean;
  readonly timeChanged: boolean;
}

function clefSpecAt(state: PositionedAttributeChange, staffNumber: number) {
  return (
    state.clefsByStaff[staffNumber] ??
    state.clefsByStaff[1] ?? {
      sign: state.clefSign,
      ...(state.clefLine !== undefined ? { line: state.clefLine } : {}),
    }
  );
}

function positionedAttributeTransitions(
  changes: readonly PositionedAttributeChange[],
): readonly PositionedAttributeTransition[] {
  const transitions: PositionedAttributeTransition[] = [];
  for (let index = 1; index < changes.length; index++) {
    const previous = changes[index - 1];
    const current = changes[index];
    if (previous === undefined || current === undefined || current.tick <= 0) continue;
    const staffNumbers = new Set<number>([
      ...Object.keys(previous.clefsByStaff).map(Number),
      ...Object.keys(current.clefsByStaff).map(Number),
      ...Array.from({ length: Math.max(previous.staves, current.staves) }, (_, i) => i + 1),
    ]);
    for (const staffNumber of staffNumbers) {
      const oldClef = clefSpecAt(previous, staffNumber);
      const newClef = clefSpecAt(current, staffNumber);
      const { clefChanged, keyChanged, timeChanged } = headerChangesBetween(
        { ...previous, clefSign: oldClef.sign, clefLine: oldClef.line },
        { ...current, clefSign: newClef.sign, clefLine: newClef.line },
      );
      if (clefChanged || keyChanged || timeChanged) {
        transitions.push({
          partId: current.partId,
          measureNumber: current.measureNumber,
          tick: current.tick,
          staffNumber,
          previous,
          current,
          clefChanged,
          keyChanged,
          timeChanged,
        });
      }
    }
  }
  return transitions;
}

function attributeStateAt(
  changes: readonly PositionedAttributeChange[],
  tick: number,
): PositionedAttributeChange | undefined {
  let active: PositionedAttributeChange | undefined;
  for (const change of changes) {
    if (change.tick > tick) break;
    active = change;
  }
  return active ?? changes[0];
}

function attributesAtMeasureStart(
  summary: MeasureAttributes,
  state: PositionedAttributeChange,
): MeasureAttributes {
  return {
    partId: summary.partId,
    measureNumber: summary.measureNumber,
    divisions: state.divisions,
    fifths: state.fifths,
    ...(state.mode !== undefined ? { mode: state.mode } : {}),
    timeNumerator: state.timeNumerator,
    timeDenominator: state.timeDenominator,
    ...(state.timeNumeratorDisplay !== undefined
      ? { timeNumeratorDisplay: state.timeNumeratorDisplay }
      : {}),
    ...(state.timeSymbol !== undefined ? { timeSymbol: state.timeSymbol } : {}),
    clefSign: state.clefSign,
    ...(state.clefLine !== undefined ? { clefLine: state.clefLine } : {}),
    staves: state.staves,
    clefsByStaff: state.clefsByStaff,
    staffLinesByStaff: state.staffLinesByStaff,
    transpose: state.transpose,
    ...(summary.barlineStyle !== undefined ? { barlineStyle: summary.barlineStyle } : {}),
    ...(summary.repeatDirection !== undefined ? { repeatDirection: summary.repeatDirection } : {}),
    ...(summary.repeatTimes !== undefined ? { repeatTimes: summary.repeatTimes } : {}),
    ...(summary.endingNumbers !== undefined ? { endingNumbers: summary.endingNumbers } : {}),
    ...(summary.endingType !== undefined ? { endingType: summary.endingType } : {}),
    ...(summary.leftBarlineStyle !== undefined
      ? { leftBarlineStyle: summary.leftBarlineStyle }
      : {}),
    ...(summary.leftRepeatDirection !== undefined
      ? { leftRepeatDirection: summary.leftRepeatDirection }
      : {}),
    ...(summary.leftRepeatTimes !== undefined ? { leftRepeatTimes: summary.leftRepeatTimes } : {}),
    ...(summary.leftEndingNumbers !== undefined
      ? { leftEndingNumbers: summary.leftEndingNumbers }
      : {}),
    ...(summary.leftEndingType !== undefined ? { leftEndingType: summary.leftEndingType } : {}),
  };
}

/**
 * What a mid-measure clef/key/time change actually draws, resolved once
 * so the reserving pass and the drawing pass cannot disagree.
 *
 * An unsupported key-signature clef is reported at the draw site, so its
 * cancellation and key accidentals are simply absent here -- reserving
 * room for a glyph that will not be drawn is how the following note ends
 * up floating away from the barline.
 */
function midSystemChangeOf(transition: PositionedAttributeTransition): {
  readonly layout: MidSystemChangeLayout;
  readonly naturals: readonly CancellationNatural[];
  readonly accidentals: readonly KeySignatureAccidental[];
  readonly newClef: ReturnType<typeof mapClef>;
  /** Set when the file's key change cannot be engraved; the draw site reports it. */
  readonly keyError: string | undefined;
} {
  const clefSpec = clefSpecAt(transition.current, transition.staffNumber);
  const newClef = mapClef(clefSpec.sign, clefSpec.line);
  let naturals: readonly CancellationNatural[] = [];
  let accidentals: readonly KeySignatureAccidental[] = [];
  let keyError: string | undefined;
  if (transition.keyChanged) {
    if (!newClef.clefDef.takesKeySignature) {
      keyError = `A key change cannot be drawn on a clef that carries no key signature.`;
    } else {
      try {
        naturals = cancellationNaturals(
          transition.previous.fifths,
          transition.current.fifths,
          newClef.keySigClefName,
        );
        accidentals = keySignatureAccidentals(transition.current.fifths, newClef.keySigClefName);
      } catch (err) {
        keyError = errorMessage(err);
      }
    }
  }
  const layout = computeMidSystemChange({
    clefChanged: transition.clefChanged,
    naturalCount: naturals.length,
    accidentalCount: accidentals.length,
    timeChanged: transition.timeChanged,
  });
  return { layout, naturals, accidentals, newClef, keyError };
}

/** The room a mid-measure change needs before the attack it precedes. */
function attributeTransitionWidth(transition: PositionedAttributeTransition): number {
  const { width, pad } = midSystemChangeOf(transition).layout;
  return width > 0 ? width + pad : 0;
}

function groupBeamsWithAttributeChanges(
  events: readonly Parameters<typeof groupBeamsFromHints>[0][number][],
  startTicks: readonly number[],
  transitions: readonly PositionedAttributeTransition[],
  stateAtTick: (tick: number) => PositionedAttributeChange,
): readonly { readonly eventIndices: readonly number[] }[] {
  const explicit = hasExplicitBeams(events);
  const boundaryAtIndex = new Map<number, number>();
  for (const transition of transitions) {
    if (!transition.clefChanged && !(transition.timeChanged && !explicit)) continue;
    const index = startTicks.findIndex((tick) => tick >= transition.tick);
    if (index <= 0) continue;
    boundaryAtIndex.set(index, Math.max(boundaryAtIndex.get(index) ?? 0, transition.tick));
  }
  const boundaries = [...boundaryAtIndex].sort((a, b) => a[0] - b[0]);

  if (explicit) {
    const split: { eventIndices: number[] }[] = [];
    for (const group of groupBeamsFromHints(events)) {
      let members: number[] = [];
      let previousIndex: number | undefined;
      const flush = (): void => {
        if (members.length >= 2) split.push({ eventIndices: members });
        members = [];
      };
      for (const index of group.eventIndices) {
        const priorIndex = previousIndex;
        if (
          priorIndex !== undefined &&
          boundaries.some(([boundaryIndex]) => priorIndex < boundaryIndex && boundaryIndex <= index)
        ) {
          flush();
        }
        members.push(index);
        previousIndex = index;
      }
      flush();
    }
    return split;
  }

  const groups: { eventIndices: number[] }[] = [];
  let segmentStart = 0;
  let segmentOriginTick = 0;
  const flushSegment = (segmentEnd: number): void => {
    if (segmentEnd <= segmentStart) return;
    const state = stateAtTick(segmentOriginTick);
    const localEvents = events.slice(segmentStart, segmentEnd);
    const localTicks = startTicks
      .slice(segmentStart, segmentEnd)
      .map((tick) => tick - segmentOriginTick);
    for (const group of groupBeams(
      localEvents,
      localTicks,
      state.timeNumerator,
      state.timeDenominator,
    )) {
      groups.push({
        eventIndices: group.eventIndices.map((index) => index + segmentStart),
      });
    }
  };
  for (const [boundaryIndex, boundaryTick] of boundaries) {
    flushSegment(boundaryIndex);
    segmentStart = boundaryIndex;
    segmentOriginTick = boundaryTick;
  }
  flushSegment(events.length);
  return groups;
}

function mapBarline(
  style: string | undefined,
  repeatDirection: 'forward' | 'backward' | undefined,
): BarlineType {
  if (repeatDirection === 'forward') return 'repeatBegin';
  if (repeatDirection === 'backward') return 'repeatEnd';
  // Every `<bar-style>` MusicXML names, not only the four this used to
  // know: a style the table has a geometry for and the mapper forgot was
  // silently drawn as a plain line -- a `heavy` barline came out thin, a
  // `tick` ran the full staff height and a `none` drew ink at all.
  switch (style) {
    case 'heavy':
      return 'heavy';
    case 'heavy-heavy':
      return 'heavyHeavy';
    case 'heavy-light':
      return 'heavyLight';
    case 'light-heavy':
      return 'final';
    case 'light-light':
    case 'double':
      return 'double';
    case 'dashed':
      return 'dashed';
    case 'dotted':
      return 'dotted';
    case 'tick':
      return 'tick';
    case 'short':
      return 'short';
    case 'none':
      return 'none';
    default:
      return 'single';
  }
}

/** Cumulative start-tick of each event within a voice, recomputed from each event's own Duration.ticks -- Phase 3's Voice doesn't store per-event tick positions itself, so this reconstructs them from durations in order. */
/**
 * Each event's start tick within its measure.
 *
 * Prefers the event's OWN `startTick` (§10.1's parser cursor, which
 * honours `<backup>`/`<forward>`) and falls back to the running sum only
 * for an event that has none -- a hand-built `Score`, where a voice has
 * no gaps by construction. Summing alone is wrong the moment a voice
 * skips time without writing a rest, which is how a drum kick that plays
 * on beats 1 and 3 is normally written.
 */
function eventStartTicks(events: readonly MeasureEvent[]): readonly number[] {
  const starts: number[] = [];
  let tick = 0;
  for (const ev of events) {
    const start = ev.startTick ?? tick;
    starts.push(start);
    tick = start + ev.duration.ticks;
  }
  return starts;
}

/**
 * Spreads a run of grace notes that share one attack across the space
 * reserved for it (`GRACE_NOTE_STEP` per grace in `computeMeasureLayout`).
 *
 * A `<grace>` carries no duration, so every grace in the run starts at
 * the principal note's own tick and `positionsByTick` gives them all one
 * x -- the principal's. `baseX` is that x, already pushed right by the
 * run's reserved leading, so the run is laid out leftwards from it and
 * its last member ends one gap short of the principal notehead.
 */
function applyGraceRunOffsets(
  events: readonly MeasureEvent[],
  starts: readonly number[],
  xs: number[],
  step: number,
): void {
  let index = 0;
  while (index < events.length) {
    const first = events[index];
    if (first === undefined || first.kind !== 'note' || first.isGrace !== true) {
      index += 1;
      continue;
    }
    const tick = starts[index] ?? 0;
    const staff = first.staff ?? 1;
    let end = index;
    while (end < events.length) {
      const member = events[end];
      if (member === undefined || member.kind !== 'note' || member.isGrace !== true) break;
      if ((starts[end] ?? 0) !== tick || (member.staff ?? 1) !== staff) break;
      end += 1;
    }
    const count = end - index;
    const baseX = xs[index] ?? 0;
    for (let i = 0; i < count; i++) {
      xs[index + i] = baseX - (count - i) * step;
    }
    index = end;
  }
}

interface DrumAttackEvent {
  readonly tick: number;
  readonly event: Chord;
  readonly members: readonly { readonly voiceId: number; readonly index: number }[];
}

/**
 * Collect all unpitched attacks on a staff into one time-ordered stream.
 * Notes at the same tick share one engraved attack and stem, regardless of
 * which MusicXML voice supplied them; `members` lets the voice pass avoid
 * drawing those source events a second time.
 */
function collectDrumAttackEvents(
  measure: Measure,
  staffNumber: number,
): readonly DrumAttackEvent[] {
  const byTick = new Map<number, { voiceId: number; index: number; event: Note | Chord }[]>();
  for (const voice of measure.voices) {
    const starts = eventStartTicks(voice.events);
    voice.events.forEach((event, index) => {
      if ((event.staff ?? 1) !== staffNumber || (event.kind !== 'note' && event.kind !== 'chord'))
        return;
      const notes = event.kind === 'chord' ? event.notes : [event];
      if (notes.length === 0 || !notes.every((note) => note.pitch.kind === 'unpitched')) return;
      const tick = starts[index] ?? 0;
      const bucket = byTick.get(tick) ?? [];
      bucket.push({ voiceId: voice.id, index, event });
      byTick.set(tick, bucket);
    });
  }
  const attacks: DrumAttackEvent[] = [];
  for (const [tick, bucket] of byTick) {
    const durationTicks = bucket[0]?.event.duration.ticks;
    if (
      durationTicks === undefined ||
      !bucket.every((member) => member.event.duration.ticks === durationTicks)
    )
      continue;
    const notes = bucket.flatMap((member) =>
      member.event.kind === 'chord' ? [...member.event.notes] : [member.event],
    );
    const first = bucket[0]?.event;
    if (first === undefined || notes.length === 0) continue;
    attacks.push({
      tick,
      event: {
        kind: 'chord',
        notes,
        duration: first.duration,
        voice: bucket[0]?.voiceId ?? 1,
        ...(first.staff !== undefined ? { staff: first.staff } : {}),
        startTick: tick,
      },
      members: bucket.map(({ voiceId, index }) => ({ voiceId, index })),
    });
  }
  return attacks.sort((a, b) => a.tick - b.tick);
}

/**
 * A continuous all-quarter drum groove may use one house-style beam run for
 * the whole staff, not separate runs that fracture wherever two voices hit
 * together. A rest in one voice is harmless only when another voice has a
 * drum attack at the same tick; uncovered rests/gaps, grace notes, spans,
 * lyrics, down-stems on local-only attacks, other durations, or file-stated
 * primary beams retain the ordinary voice path. Shared attacks already use
 * the consolidated pass's up-stem rule, so their explicit down-stems do not
 * change that existing behavior.
 */
function shouldUnifyQuarterDrumBeams(
  measure: Measure,
  staffNumber: number,
  attacks: readonly DrumAttackEvent[],
): boolean {
  if (attacks.length === 0) return false;
  const sharedAttackTicks = new Set(
    attacks
      .filter((attack) => new Set(attack.members.map((member) => member.voiceId)).size > 1)
      .map((attack) => attack.tick),
  );
  if (sharedAttackTicks.size === 0) return false;
  const drumAttackTicks = new Set(attacks.map((attack) => attack.tick));

  const staffEvents = measure.voices.flatMap((voice) => {
    const starts = eventStartTicks(voice.events);
    return voice.events.flatMap((event, index) =>
      (event.staff ?? 1) === staffNumber ? [{ event, tick: starts[index] ?? 0 }] : [],
    );
  });
  if (
    staffEvents.length === 0 ||
    !staffEvents.every(({ event, tick }) => {
      if (event.duration.type !== 'quarter') return false;
      if (event.kind === 'rest') return drumAttackTicks.has(tick);
      const notes = event.kind === 'note' ? [event] : event.kind === 'chord' ? event.notes : [];
      return (
        notes.length > 0 &&
        notes.every(
          (note) =>
            note.pitch.kind === 'unpitched' &&
            note.isGrace !== true &&
            (note.explicitStemDirection !== 'down' || sharedAttackTicks.has(tick)) &&
            !note.tieStart &&
            !note.tieStop &&
            !note.slurStarts?.length &&
            !note.slurStops?.length &&
            !note.tupletStart &&
            !note.tupletStop &&
            !note.lyrics?.length &&
            !(note.beams ?? []).some((beam) => beam.number === 1),
        )
      );
    })
  )
    return false;

  return attacks.every((attack, index) => {
    if (index === 0) return true;
    const previous = attacks[index - 1];
    return previous !== undefined && attack.tick === previous.tick + previous.event.duration.ticks;
  });
}

/** How far into the measure this voice's last event ENDS -- not the sum of its durations, which ignores any gap between them. */
function totalTicks(events: readonly MeasureEvent[]): number {
  const starts = eventStartTicks(events);
  return events.reduce((end, ev, i) => Math.max(end, (starts[i] ?? 0) + ev.duration.ticks), 0);
}

function glyphWidthOf(glyphName: string): number {
  return glyphInkWidth(glyphName);
}

/** Draw a notehead together with the SMuFL left/right notehead-parenthesis glyph pair. */
function renderNoteheadWithParentheses(
  glyphName: string,
  x: number,
  y: number,
  options: {
    readonly color: string;
    readonly fontFamily: string;
    readonly parentheses: boolean;
    readonly glyphSource?: GlyphSource | undefined;
  },
): string {
  if (!options.parentheses) {
    return renderNotehead(glyphName, {
      x,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    });
  }
  const headBox = getGlyph(glyphName)?.bBox;
  const leftBox = getGlyph('noteheadParenthesisLeft')?.bBox;
  const rightBox = getGlyph('noteheadParenthesisRight')?.bBox;
  const gap = 0.04;
  const headLeft = x + (headBox?.bBoxSW[0] ?? 0);
  const headRight = x + (headBox?.bBoxNE[0] ?? glyphWidthOf(glyphName));
  const leftX = headLeft - (leftBox?.bBoxNE[0] ?? glyphWidthOf('noteheadParenthesisLeft')) - gap;
  const rightX = headRight + gap - (rightBox?.bBoxSW[0] ?? 0);
  return [
    renderNotehead('noteheadParenthesisLeft', {
      x: leftX,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    }),
    renderNotehead('noteheadParenthesisRight', {
      x: rightX,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    }),
    renderNotehead(glyphName, {
      x,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    }),
  ].join('\n');
}

/** Draw an accidental, with optional SMuFL parentheses or square-bracket glyphs. */
function renderAccidentalWithWrapper(
  glyphName: string,
  x: number,
  y: number,
  options: {
    readonly color: string;
    readonly fontFamily: string;
    readonly parentheses: boolean;
    readonly bracket: boolean;
    readonly glyphSource?: GlyphSource | undefined;
  },
): string {
  const metrics = accidentalRunMetrics(glyphName, options.parentheses, options.bracket);
  if (metrics.leftWrapper === undefined || metrics.rightWrapper === undefined) {
    return renderAccidental(glyphName, {
      x,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    });
  }
  return [
    renderAccidental(metrics.leftWrapper, {
      x,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    }),
    renderAccidental(glyphName, {
      x: x + metrics.centerGlyphOffset,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    }),
    renderAccidental(metrics.rightWrapper, {
      x: x + metrics.rightGlyphOffset,
      y,
      color: options.color,
      fontFamily: options.fontFamily,
      glyphSource: options.glyphSource,
    }),
  ].join('\n');
}

/**
 * Integration H: draws a note's articulations, ornaments and fermata.
 *
 * Placement follows each section's own rule exactly, and they are
 * genuinely different rules -- which is why this cannot be one shared
 * loop over "marks near a note":
 *
 * - An articulation goes on the NOTEHEAD side (opposite the stem), next
 *   to the notehead itself. `articulationSide` decides which side.
 * - Marcato is §9.19's one named exception: "always placed above the
 *   staff", so it uses the above-the-staff cursor rather than the
 *   notehead one, regardless of stem direction.
 * - An ornament is ALWAYS above, unconditionally (§9.20 is explicit that
 *   this is not the articulation rule reused), and sits above the staff.
 *
 * Marcato and ornaments share one above-the-staff cursor so a note
 * carrying both does not draw them on top of each other.
 *
 * `topPosition`/`bottomPosition` are the highest and lowest noteheads of
 * the event -- identical for a single note, the chord's outer notes for a
 * chord, so a chord's marks clear every member rather than just the first.
 *
 * Known limitation (§9.19's own): the multi-voice exception, where marks
 * move to the STEM side to keep each voice's marks unambiguous, is not
 * implemented -- this is the single-voice default only.
 */
function renderNoteMarks(
  source: Note,
  x: number,
  topPosition: number,
  bottomPosition: number,
  direction: StemDirection,
  ctx: RenderCtx,
  abovePosition?: number,
  /**
   * X the marks' own INK should be centred on. Defaults to `x`, which is
   * the notehead's glyph ORIGIN -- and since a Bravura mark's ink starts
   * at its origin while nearly every notehead's ink does too, centring
   * both on the same origin left every articulation visibly left of the
   * note (staccato by 0.68sp, marcato by 0.38sp). Callers pass the
   * notehead's ink centre so the two inks line up.
   */
  centreX: number = x,
  /**
   * The notehead glyphs this mark belongs to, so a below-side mark can be
   * placed from their real INK rather than from their origins. A notehead's
   * ink reaches half a staff space either side of its origin, so measuring a
   * fermata from the origin left 1.0 sp of visible clearance where 1.5 was
   * intended. Defaults to a single black notehead, the commonest case.
   */
  headGlyphs: readonly string[] = ['noteheadBlack'],
): string {
  const articulations = source.articulations ?? [];
  const ornaments = source.ornaments ?? [];
  const extensionMarks = source.extensionMarks ?? [];
  const hasFermata = source.hasFermata === true;
  const isDrum = source.pitch.kind === 'unpitched';
  /**
   * `<notations><technical><string>` on a STANDARD staff.
   *
   * A tab staff is handled by its own branch, where the line already IS
   * the string, so the numeral is not repeated there. On a pitched staff
   * the circled numeral is the only thing that says which string to use,
   * and MusicXML 4.0 gives the element that exact double duty ("tablature
   * notation, regular notation").
   */
  const stringNumber = ctx.clefDef.name === 'tab' ? undefined : source.stringNumber;
  if (
    articulations.length === 0 &&
    ornaments.length === 0 &&
    extensionMarks.length === 0 &&
    !hasFermata &&
    stringNumber === undefined
  ) {
    return '';
  }

  const parts: string[] = [];
  const markGap = ctx.theme.style.articulation.distanceFromHead;
  /**
   * Two marks on the same cursor never come closer than
   * `articulation.minDistance`, however tight `distanceFromHead` is -- the
   * floor that keeps a staccato and a tenuto from merging into one blob.
   */
  const stackGap = Math.max(markGap, ctx.theme.style.articulation.minDistance);
  const markMag = ctx.theme.style.articulation.mag;
  let marksOnNote = 0;
  const topLine = staffTopLineY(ctx.staffLines);
  /**
   * Ink cursors, not origin cursors (staff-position units: more negative
   * is higher up the page).
   *
   * Every mark is placed from the ink edge of whatever is already there
   * and then records its own far ink edge, so the gap a reader sees is
   * the gap `articulation.distanceFromHead` names -- a staccato on a black head, a tenuto
   * under a slash head, and a second articulation above the first alike.
   * A notehead origin sits in the middle of its ink, so measuring from
   * origins is what made those three gaps differ.
   */
  const noteInkTop = Math.min(...headGlyphs.map((name) => topPosition - glyphInkBoundsY(name).top));
  const noteInkBottom = Math.max(
    ...headGlyphs.map((name) => bottomPosition - glyphInkBoundsY(name).bottom),
  );
  /** Above the STAFF (ornaments, marcato, fermata), also honouring a beam's own reach. */
  let aboveStaffInk = Math.min(topLine, noteInkTop, abovePosition ?? Number.POSITIVE_INFINITY);
  /** Beside the notehead's own top ink (an ordinary articulation). */
  let aboveNoteInk = noteInkTop;
  /** The deepest ink already drawn on the notehead side. */
  let belowInk = noteInkBottom;

  if (isDrum && articulations.length > 0) {
    // In a drum chart, an accent belongs to the shared hand-pattern lane.
    // Reserve the same stem+beam reach used by the skyline/tempo clearance
    // code before placing the mark, otherwise an up-stem beam can cover it.
    aboveStaffInk -= ctx.theme.style.stem.length + ctx.theme.style.beam.width;
  }

  const place = (glyphName: string, position: number, scale = 1, xOffset = 0): void => {
    // The mark's ink is centred on `centreX`, not started there: a mark
    // glyph's own `bBoxSW[0]`/`bBoxNE[0]` give its ink offsets from the
    // glyph origin, so shifting the origin by half their difference less
    // the ink's own left bearing puts the INK's centre on `centreX`.
    const bounds = glyphInkBoundsX(glyphName);
    const inkCentreOffset = (bounds.left + bounds.right) / 2;
    const markX = centreX + xOffset - inkCentreOffset;
    const markY = ctx.measureBottomY + position;
    const mark = renderMark(glyphName, {
      x: markX,
      y: markY,
      color: ctx.theme.colorOf('mark'),
      fontFamily: ctx.theme.musicFont,
      glyphSource: ctx.theme.glyphSource,
    });
    if (scale === 1) {
      parts.push(mark);
      return;
    }
    // `articulation.mag` shrinks the mark about its own INK CENTRE, so a
    // smaller articulation stays on the note it belongs to instead of
    // sliding toward its glyph origin.
    const inkY = glyphInkBoundsY(glyphName);
    const cx = markX + inkCentreOffset;
    const cy = markY - (inkY.top + inkY.bottom) / 2;
    parts.push(
      svgGroup([mark], {
        transform: `translate(${svgNumber(cx)} ${svgNumber(cy)}) scale(${svgNumber(scale)}) translate(${svgNumber(-cx)} ${svgNumber(-cy)})`,
      }),
    );
  };

  /**
   * Place a mark ABOVE, its ink bottom `gap` clear of the cursor, then
   * move that cursor to the mark's own ink top so a second mark stacks
   * from measured ink rather than from a second fixed step.
   */
  const placeAbove = (
    glyphName: string,
    cursor: 'staff' | 'note',
    gap: number,
    scale = 1,
    xOffset = 0,
  ): void => {
    const bounds = glyphInkBoundsY(glyphName);
    const origin = (cursor === 'staff' ? aboveStaffInk : aboveNoteInk) - gap + bounds.bottom;
    place(glyphName, origin, scale, xOffset);
    if (cursor === 'staff') aboveStaffInk = origin - bounds.top;
    else aboveNoteInk = origin - bounds.top;
  };

  /** Place a mark BELOW, its ink top `gap` clear of the deepest ink so far. */
  const placeBelow = (glyphName: string, gap: number, scale = 1): void => {
    const bounds = glyphInkBoundsY(glyphName);
    const origin = belowInk + gap + bounds.top;
    place(glyphName, origin, scale);
    belowInk = origin - bounds.bottom;
  };

  const headHalfWidth = Math.max(
    ...headGlyphs.map((name) => {
      const ink = glyphInkBoundsX(name);
      return (ink.right - ink.left) / 2;
    }),
  );
  /** The notehead's own vertical centre -- where a beside-the-head mark sits. */
  const headCentrePosition = (noteInkTop + noteInkBottom) / 2;

  for (const type of articulations) {
    const placement = articulationPlacement(type);
    const side = articulationSide(type, direction);
    // The first mark sits at `distanceFromHead`; every further mark on the
    // same note at least `minDistance` from the one before it.
    const gap = marksOnNote === 0 ? markGap : stackGap;
    marksOnNote += 1;
    if (placement.kind === 'besideHead') {
      // "The pitch arrives this way" is horizontal, so the mark's own ink
      // edge sits one `distanceFromHead` clear of the head's ink, on the
      // stated side.
      const glyphName = articulationGlyphName(type, 'above');
      const ink = glyphInkBoundsX(glyphName);
      const halfMark = (ink.right - ink.left) / 2;
      const offset = headHalfWidth + gap + halfMark;
      place(glyphName, headCentrePosition, markMag, placement.side === 'left' ? -offset : offset);
      continue;
    }
    if (isDrum) {
      // Drum accents belong to the shared upper clearance area. Keeping
      // them above the stem/beam reach avoids a kick's lower voice placing
      // a `>` or `^` inside the note/beam pattern.
      placeAbove(articulationGlyphName(type, 'above'), 'staff', gap, markMag);
    } else if (placement.kind === 'aboveStaff') {
      placeAbove(articulationGlyphName(type, side), 'staff', gap, markMag);
    } else if (side === 'above') {
      placeAbove(articulationGlyphName(type, side), 'note', gap, markMag);
    } else {
      placeBelow(articulationGlyphName(type, side), gap, markMag);
    }
  }

  /**
   * The ink of the highest ornament drawn, in SCREEN y, so its accidental
   * can be set beside it: an ornament's ink reaches `top` above its own
   * origin and `bottom` below it (font space, positive up).
   */
  let ornamentInk:
    { readonly top: number; readonly bottom: number; readonly right: number } | undefined;
  for (const type of ornaments) {
    const glyphName = ornamentGlyphName(type);
    const bounds = glyphInkBoundsY(glyphName);
    // `placeAbove` puts the ink's BOTTOM at the cursor less the gap; the
    // same arithmetic here records where that ink lands on the page.
    const ornamentGap = ctx.theme.style.ornament.inkGap;
    const screenOrigin = ctx.measureBottomY + (aboveStaffInk - ornamentGap + bounds.bottom);
    const inkX = glyphInkBoundsX(glyphName);
    placeAbove(glyphName, 'staff', ornamentGap, 1, ornamentXOffset(type));
    ornamentInk = {
      top: screenOrigin - bounds.top,
      bottom: screenOrigin - bounds.bottom,
      right: centreX + (inkX.right - inkX.left) / 2,
    };
  }

  // §9.20 `<accidental-mark>`: the accidental the ornament is played with
  // ("a trill with a sharp above"). Set to the RIGHT of the ornament at
  // `ornament.accidentalScale`, its ink clear of the ornament's by
  // `ornament.accidentalGap`, and stacked outward when a note carries two.
  const ornamentAccidentals = source.ornamentAccidentals ?? [];
  if (ornamentAccidentals.length > 0 && ornamentInk !== undefined) {
    const scale = ctx.theme.style.ornament.accidentalScale;
    const gap = ctx.theme.style.ornament.accidentalGap;
    let aboveCursor = ornamentInk.top;
    let belowCursor = ornamentInk.bottom;
    for (const mark of ornamentAccidentals) {
      const bounds = glyphInkBoundsY(mark.glyphName);
      const inkX = glyphInkBoundsX(mark.glyphName);
      const above = mark.placement === 'above';
      // Screen y of the accidental's own origin: its ink bottom lands one
      // gap above the ink so far (or its ink top one gap below it).
      const origin = above
        ? aboveCursor - gap + bounds.bottom * scale
        : belowCursor + gap + bounds.top * scale;
      if (above) aboveCursor = origin - bounds.top * scale;
      else belowCursor = origin - bounds.bottom * scale;
      parts.push(
        svgGlyphText(
          ornamentInk.right + gap + inkX.left * scale,
          origin,
          requireGlyph(mark.glyphName, 'ornament accidental').char,
          ctx.theme.musicFont,
          {
            fill: ctx.theme.colorOf('accidental'),
            'font-size': SMUFL_STAFF_SPACES_PER_EM * scale,
          },
        ),
      );
    }
  }

  // §9.19/§9.20's `<other-articulation>`/`<other-ornament>`: a mark the file
  // named by SMuFL glyph rather than by MusicXML's enumeration. Its side is
  // the file's own `placement`, not the stem's, so it never flips; a mark
  // above shares the ornaments' staff cursor so the two stack instead of
  // colliding, and a mark below stacks outward from the deepest ink.
  for (const mark of extensionMarks) {
    if (mark.placement === 'below') {
      placeBelow(mark.glyphName, ctx.theme.style.ornament.inkGap);
    } else {
      placeAbove(mark.glyphName, 'staff', ctx.theme.style.ornament.inkGap);
    }
  }

  if (hasFermata) {
    if ((source.fermataPlacement ?? 'above') === 'above') {
      placeAbove(
        fermataGlyphName(source.fermataShape, 'above'),
        'staff',
        ctx.theme.style.fermata.inkGap,
      );
    } else {
      placeBelow(fermataGlyphName(source.fermataShape, 'below'), ctx.theme.style.fermata.inkGap);
    }
  }

  // The circled string number sits BESIDE the notehead, on the reading side,
  // at the note's own vertical centre -- it names this note's string, so it
  // must stay with the note rather than join the above-staff stack where it
  // would read as a mark on the note instead of a property of it. The
  // arithmetic is the one a `besideHead` articulation already uses: the
  // numeral's own ink edge clears the head's ink by `distanceFromHead`.
  if (stringNumber !== undefined) {
    const glyphName = stringNumberGlyphName(stringNumber);
    // `place` draws through `requireGlyph`, which THROWS for a name the font
    // does not have -- so a string past `guitarString13` is checked here and
    // simply not drawn. Labelling the note with a neighbouring string's
    // numeral would be a wrong answer, which is worse than a missing mark.
    if (glyphName !== undefined && getGlyph(glyphName) !== undefined) {
      const ink = glyphInkBoundsX(glyphName);
      const halfMark = (ink.right - ink.left) / 2;
      const offset = headHalfWidth + markGap + halfMark;
      place(glyphName, headCentrePosition, 1, -offset);
    }
  }

  return parts.join('\n');
}

/**
 * Integration I: everything a SPAN (a slur, §9.16; a tuplet, §9.17) needs
 * to know about one already-drawn event, captured as that event renders
 * so the span pass never re-derives geometry a second, possibly
 * disagreeing way. `topPosition`/`bottomPosition` differ only for a
 * chord; for a single note they are the same value.
 */
interface SlideEndpoint {
  readonly x: number;
  readonly y: number;
  readonly kind: SlideKind;
  readonly pitch: Note['pitch'];
  readonly stringNumber?: number;
  readonly measureNumber: number;
  readonly systemIndex: number;
}

/**
 * A pedal mark this part has seen, still waiting for its partner.
 *
 * `<pedal>` comes in four types; only `start` and `change` open a span,
 * and a `change` closes the previous one while opening the next, so what
 * is held here is always a span's near end. Keyed by staff and by the
 * mark's own `number` attribute, because a score can hold two pedals at
 * once.
 */
interface OpenPedal {
  readonly measureNumber: number;
  readonly staff: number;
  readonly x: number;
  readonly type: 'start' | 'change';
}

/** One resolved pedal line: where it starts and ends, and on which systems. */
interface PedalSpan {
  readonly staff: number;
  readonly startX: number;
  readonly endX: number;
  readonly startSystem: number;
  readonly endSystem: number;
  /** Whether the ink at the left end is the `Ped.` start or the shorter `change` mark. */
  readonly startType: 'start' | 'change';
}
function slideEndpointsMatch(a: SlideEndpoint, note: Note, kind: SlideKind): boolean {
  if (a.kind !== kind) return false;
  // Tablature slides are string-bound; pitched glissandi intentionally change pitch.
  if (a.stringNumber !== undefined || note.stringNumber !== undefined)
    return a.stringNumber === note.stringNumber;
  return true;
}

interface EventAnchor {
  readonly x: number;
  readonly topPosition: number;
  readonly bottomPosition: number;
  readonly direction: StemDirection;
  readonly noteheadGlyph: string;
  /**
   * Staff position of this event's beam, when it is one member of a beamed
   * group. A tuplet's number must clear the BEAM, not just the noteheads:
   * an up-stem beam sits several spaces above the highest notehead, so a
   * number placed 1.8sp over the notehead lands in the middle of the beam.
   * Absent for an unbeamed note, where the notehead's own extent is the
   * whole obstacle.
   */
  readonly beamPosition?: number;
}

interface RenderCtx {
  readonly clefDef: ClefDefinition;
  readonly measureBottomY: number;
  /**
   * This staff's own line count, from its `<staff-details><staff-lines>`.
   * Everything that positions something against the staff -- ledger lines,
   * stem length and direction, rest defaults, the top line an articulation
   * clears -- reads it here instead of assuming 5, so a 1-, 3-, 4- or
   * 6-line staff places its notes against its OWN lines.
   */
  readonly staffLines: number;
  /** Phase 50/§8: the resolved config values every drawing call below reads. */
  readonly theme: RenderTheme;
  /** Phase 41: this part's own <instrument id="..."> -> GM note number map (from Phase 35's parsed <midi-instrument> data), if any. Lets an unpitched note with a known GM number use the real drum mapping table instead of only its file-supplied display-step/octave. */
  readonly midiInstrumentsByPart: ReadonlyMap<string, number> | undefined;
  /** Part E: this part's `<part-name>`, threaded so a `MappingProfile` can match on instrument name. */
  readonly instrumentName?: string;
  /**
   * The score's own `<defaults>`, so a note that draws smaller than full
   * size can read the file's `<note-size>` where it draws rather than
   * relying on a constant captured at module load.
   */
  readonly fileDefaults?: ScoreDefaults;
}

/**
 * Where a note's notehead goes and which glyph draws it -- the two facts
 * that must be identical everywhere they are needed.
 *
 * Extracted so §9.14's collision pass (Integration K) computes them with
 * the EXACT code that draws them, rather than a second implementation
 * that could disagree. A drum note's GM-mapped staff position is the
 * case that makes this matter: re-deriving it from display-step/octave
 * would place the collision check on a different line than the notehead
 * actually lands on.
 *
 * Part E: the decision itself now lives in `mapping/` -- this function's
 * job is to assemble a `MappingContext` from the note and its staff and
 * hand it to the registry. The behavior is unchanged; the rule is simply
 * stated once, in a layer that can be tested and extended without the
 * renderer, which is what "instrument-neutral" means here.
 */
function resolveNoteRendering(
  note: Note,
  ctx: RenderCtx,
): { position: number; noteheadGlyph: string; drumStemDirection?: StemDirection } {
  const isUnpitched = note.pitch.kind === 'unpitched';

  // Phase 41/§13.3: an unpitched note whose <instrument id> resolves to a
  // known GM percussion note (via Phase 35's parsed <midi-instrument> map)
  // can be positioned from the drum mapping table.
  const gmNote =
    isUnpitched && note.instrumentId !== undefined
      ? ctx.midiInstrumentsByPart?.get(note.instrumentId)
      : undefined;

  const mappingContext: MappingContext = {
    pitch: note.pitch,
    durationType: note.duration.type,
    staffLines: ctx.staffLines,
    clef: ctx.clefDef,
    drumMap: ctx.theme.drumMap,
    ...(note.noteheadFilled !== undefined ? { filled: note.noteheadFilled } : {}),
    ...(ctx.instrumentName !== undefined ? { instrumentName: ctx.instrumentName } : {}),
    ...(note.instrumentId !== undefined ? { instrumentId: note.instrumentId } : {}),
    ...(gmNote !== undefined ? { gmNote } : {}),
    ...(note.hasExplicitDisplayPosition !== undefined
      ? { hasExplicitDisplayPosition: note.hasExplicitDisplayPosition }
      : {}),
    ...(note.explicitNotehead !== undefined ? { explicitNotehead: note.explicitNotehead } : {}),
    ...(note.explicitNoteheadSmufl !== undefined
      ? { explicitNoteheadSmufl: note.explicitNoteheadSmufl }
      : {}),
    ...(note.explicitStemDirection !== undefined
      ? { explicitStemDirection: note.explicitStemDirection }
      : {}),
    ...(note.isHarmonic !== undefined ? { isHarmonic: note.isHarmonic } : {}),
    defaultShape: ctx.theme.noteheadMapping.defaultShape,
    ...(ctx.theme.noteheadMapping.overridesByKey !== undefined
      ? { overridesByKey: ctx.theme.noteheadMapping.overridesByKey }
      : {}),
  };

  const resolution = ctx.theme.mappingRegistry.resolve(mappingContext);
  const mapped = resolution.note;
  return {
    position: mapped.staffPosition,
    noteheadGlyph: mapped.noteheadGlyph,
    ...(mapped.stemDirection !== undefined ? { drumStemDirection: mapped.stemDirection } : {}),
  };
}

/**
 * Integration M: how far above `staffNumber`'s own top line this measure's
 * content reaches, in staff spaces (never negative).
 *
 * A deliberate over-estimate: every note is treated as though it carried
 * an up stem and a beam, because the cheap alternative -- working out each
 * note's real stem direction here -- would duplicate resolveStemDirection's
 * whole priority chain in a second place. Over-clearing a tempo mark by a
 * staff space is invisible; colliding with a beam is not.
 */
function measureNorthExtent(
  measure: Measure,
  staffNumber: number,
  ctxAtTick: (tick: number) => RenderCtx,
): number {
  // The staff's top line, taken from the tallest staff this measure uses
  // (a mid-measure <staff-lines> change is rare, but the extent must clear
  // the topmost staff line of whichever one is taller).
  let topLineY = staffTopLineY(STANDARD_STAFF_LINES);
  let highest: number | undefined;
  const consider = (position: number, style: ResolvedStyle): void => {
    const reach = position - (style.stem.length + style.beam.width);
    highest = highest === undefined ? reach : Math.min(highest, reach);
  };
  for (const voice of measure.voices) {
    const starts = eventStartTicks(voice.events);
    voice.events.forEach((event, index) => {
      if ((event.staff ?? 1) !== staffNumber) return;
      const ctx = ctxAtTick(starts[index] ?? 0);
      topLineY = Math.min(topLineY, staffTopLineY(ctx.staffLines));
      // A tab clef's events are fret numbers confined to its staff lines;
      // do not ask the pitch-positioning path to interpret them.
      if (!ctx.clefDef.positionsByPitch) return;
      if (event.kind === 'note')
        consider(resolveNoteRendering(event, ctx).position, ctx.theme.style);
      else if (event.kind === 'chord') {
        for (const n of event.notes) {
          consider(resolveNoteRendering(n, ctx).position, ctx.theme.style);
        }
      }
    });
  }
  if (highest === undefined) return 0;
  return Math.max(0, topLineY - highest);
}

/**
 * A drum's stem direction: the file's own `<stem>` first, then the drum
 * table's own opinion, and only then the drum convention of "up".
 *
 * Drums are written with every stem up regardless of where the note sits
 * on the staff, which is why an unpitched note does not go through the
 * position-based rule a pitched one does. That convention is the DEFAULT,
 * not a law: §10.8 puts the file's own statement above any profile, so a
 * chart that states `<stem>down</stem>` gets a down stem -- and the kit's
 * table can pin a direction per drum (a hi-hat pedal is often written
 * down) without the renderer overriding it.
 */
function drumStemDirection(
  stated: StemDirection | undefined,
  fromTable: StemDirection | undefined,
): StemDirection {
  return stated ?? fromTable ?? 'up';
}

/** Draws a note's accidental (if needed)/notehead/ledger-lines only -- no stem, no flag. Shared by both the plain (unbeamed) path and the beam-group path, which differ only in how the stem/flag (or beam) gets drawn afterward. */
function renderNoteheadPart(
  note: Note,
  x: number,
  ctx: RenderCtx,
  accidentalState: AccidentalState,
): {
  svg: string;
  position: number;
  noteheadGlyph: string;
  newAccidentalState: AccidentalState;
  drumStemDirection?: StemDirection;
} {
  const parts: string[] = [];

  // Percussion: <unpitched>'s display-step/display-octave ARE a staff
  // position -- but an unpitched note can never carry an accidental
  // (there's no pitch to alter), so the whole accidental branch below is
  // skipped rather than special-cased inside it. The position and glyph
  // themselves come from resolveNoteRendering, shared with §9.14's
  // collision pass so the two can never disagree.
  const { position, noteheadGlyph, drumStemDirection } = resolveNoteRendering(note, ctx);
  const y = ctx.measureBottomY + position;

  let state = accidentalState;
  if (note.pitch.kind === 'pitched') {
    const decision = evaluateAccidental(
      accidentalState,
      note.pitch.step,
      note.pitch.octave,
      note.pitch.alter,
      note.hasExplicitAccidental ?? false,
    );
    state = decision.newState;
    const glyphName = tryAccidentalGlyphName(note.pitch.alter, note.accidentalGlyphName);
    if (decision.shouldDraw && glyphName !== undefined) {
      parts.push(
        renderAccidentalWithWrapper(
          glyphName,
          accidentalGroupOriginX(
            x,
            glyphName,
            0,
            note.accidentalParentheses === true,
            note.accidentalBracket === true,
            ctx.theme.style,
          ),
          y,
          {
            color: ctx.theme.colorOf('accidental'),
            fontFamily: ctx.theme.musicFont,
            glyphSource: ctx.theme.glyphSource,
            parentheses: note.accidentalParentheses === true,
            bracket: note.accidentalBracket === true,
          },
        ),
      );
    }
  }

  parts.push(
    renderNoteheadWithParentheses(noteheadGlyph, x, y, {
      color: ctx.theme.colorOf('notehead'),
      fontFamily: ctx.theme.musicFont,
      glyphSource: ctx.theme.glyphSource,
      parentheses: note.noteheadParentheses === true,
    }),
  );

  const ledgerLines = computeLedgerLines(position, ctx.staffLines);
  if (ledgerLines.length > 0) {
    parts.push(
      renderLedgerLines(ledgerLines, {
        x,
        inkLeft: glyphInkBoundsX(noteheadGlyph).left,
        inkRight: glyphInkBoundsX(noteheadGlyph).right,
        staffBottomY: ctx.measureBottomY,
        extension: ledgerExtension(ctx.theme),
        thickness: lineWidth(ctx.theme, 'leger', 'legerLineThickness', LEDGER_THICKNESS_FALLBACK),
        color: ctx.theme.colorOf('ledger'),
      }),
    );
  }

  // Integration W: the dots of a dotted note. `duration.dots` reached
  // the tick maths, the beaming and the playback timeline and was then
  // dropped on the floor here, so a dotted quarter drew as a quarter.
  parts.push(
    renderAugmentationDots(
      dotPlacements(
        note.duration.dots,
        x + noteheadWidth(noteheadGlyph),
        position,
        'note',
        ctx.theme.style,
      ),
      {
        staffBottomY: ctx.measureBottomY,
        color: ctx.theme.colorOf('notehead'),
        size: ctx.theme.style.note.dotMag,
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
      },
    ),
  );

  return {
    svg: parts.filter((p) => p !== '').join('\n'),
    position,
    noteheadGlyph,
    newAccidentalState: state,
    ...(drumStemDirection !== undefined ? { drumStemDirection } : {}),
  };
}

function renderNoteOrRest(
  ev: Note | Rest,
  x: number,
  ctx: RenderCtx,
  accidentalState: AccidentalState,
  forcedDirection: StemDirection | undefined,
  restOffset: number,
): {
  svg: string;
  newAccidentalState: AccidentalState;
  /** The resolved direction and notehead width -- undefined for a rest, since a rest has neither. Exposed so a caller can anchor a tie to/from this note without recomputing this note's own geometry. */
  tieAnchor?: { direction: StemDirection; position: number; noteheadGlyph: string };
  /**
   * Where a span can attach to this event. A note's is its own `tieAnchor`;
   * a rest has no stem, so its anchor is the rest glyph's own position with
   * the direction a tuplet bracket takes over silence -- above the staff,
   * the side a tuplet number sits on when nothing is beamed.
   */
  spanAnchor?: EventAnchor;
} {
  if (ev.kind === 'rest') {
    const restPosition =
      ev.displayStep !== undefined && ev.displayOctave !== undefined && ctx.clefDef.positionsByPitch
        ? staffPositionForPitch(ctx.clefDef, ev.displayStep, ev.displayOctave) + restOffset
        : restY(ev.duration.type, ctx.staffLines, restOffset);
    const y = ctx.measureBottomY + restPosition;
    const restGlyph = restGlyphName(ev.duration.type);
    const svg = [
      renderRest(restGlyph, {
        x,
        y,
        color: ctx.theme.colorOf('rest'),
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
      }),
      // A dotted rest is as real as a dotted note, and gets its dots the
      // same way -- closer in, since there is no notehead to clear.
      renderAugmentationDots(
        dotPlacements(
          ev.duration.dots,
          x + glyphWidthOf(restGlyph),
          restPosition,
          'rest',
          ctx.theme.style,
        ),
        {
          staffBottomY: ctx.measureBottomY,
          color: ctx.theme.colorOf('rest'),
          size: ctx.theme.style.note.dotMag,
          fontFamily: ctx.theme.musicFont,
          glyphSource: ctx.theme.glyphSource,
        },
      ),
      ev.hasFermata === true
        ? renderMark(fermataGlyphName(ev.fermataShape, ev.fermataPlacement), {
            x,
            y: y + fermataOffsetFrom(restGlyph, ev.fermataPlacement ?? 'above', ctx.theme.style),
            color: ctx.theme.colorOf('mark'),
            fontFamily: ctx.theme.musicFont,
            glyphSource: ctx.theme.glyphSource,
          })
        : '',
    ]
      .filter((part) => part !== '')
      .join('\n');
    return {
      svg,
      newAccidentalState: accidentalState,
      spanAnchor: {
        x,
        topPosition: restPosition,
        bottomPosition: restPosition,
        direction: 'up',
        noteheadGlyph: restGlyph,
      },
    };
  }

  if (ev.isGrace) {
    // A grace note draws as ONE precomposed glyph (Phase 34) -- notehead,
    // stem, and flag are baked into the font's own design, not assembled
    // from this engine's separate notehead/stem/flag pieces the way an
    // ordinary note is. Its accidental (if any) still goes through the
    // normal state machine, since a grace note's own pitch can still need
    // one drawn.
    const isUnpitchedGrace = ev.pitch.kind === 'unpitched';
    // Percussion grace notes share the same display-position precedence as
    // ordinary notes: a complete MusicXML position wins, otherwise the GM
    // drum map supplies the staff position when this note has an instrument.
    const gracePosition = isUnpitchedGrace
      ? resolveNoteRendering(ev, ctx).position
      : staffPositionForPitch(ctx.clefDef, ev.pitch.step, ev.pitch.octave);
    const graceY = ctx.measureBottomY + gracePosition;
    const parts: string[] = [];
    let state = accidentalState;
    if (ev.pitch.kind === 'pitched') {
      const decision = evaluateAccidental(
        accidentalState,
        ev.pitch.step,
        ev.pitch.octave,
        ev.pitch.alter,
        ev.hasExplicitAccidental ?? false,
      );
      state = decision.newState;
      const glyphName = tryAccidentalGlyphName(ev.pitch.alter, ev.accidentalGlyphName);
      if (decision.shouldDraw && glyphName !== undefined) {
        const parentheses = ev.accidentalParentheses === true;
        const bracket = ev.accidentalBracket === true;
        parts.push(
          renderAccidentalWithWrapper(
            glyphName,
            accidentalGroupOriginX(x, glyphName, 0, parentheses, bracket, ctx.theme.style),
            graceY,
            {
              color: ctx.theme.colorOf('accidental'),
              fontFamily: ctx.theme.musicFont,
              glyphSource: ctx.theme.glyphSource,
              parentheses,
              bracket,
            },
          ),
        );
      }
    }
    const graceDirection = resolveStemDirection({
      positions: [gracePosition],
      numLines: ctx.staffLines,
      ...(isUnpitchedGrace
        ? { forcedDirection: 'up' as const }
        : forcedDirection !== undefined
          ? { forcedDirection }
          : {}),
      ...(!isUnpitchedGrace && ev.explicitStemDirection !== undefined
        ? { explicitDirection: ev.explicitStemDirection }
        : {}),
    });
    const kind = ev.graceSlash ? 'acciaccatura' : 'appoggiatura';
    parts.push(
      renderMark(graceNoteGlyphName(kind, graceDirection), {
        x,
        y: graceY,
        color: ctx.theme.colorOf('notehead'),
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
      }),
    );
    // `note.graceNoteMag`: a grace note is set smaller than the music it
    // leans on, and the WHOLE grace shrinks -- head, stem, flag and its
    // accidental together -- about the head's own attachment point, so it
    // stays where the layout put it.
    const graceMag: number = reducedNoteScale('grace', ctx.theme.style, ctx.fileDefaults);
    if (graceMag === 1) return { svg: parts.join('\n'), newAccidentalState: state };
    return {
      svg: svgGroup(parts, {
        transform: `translate(${svgNumber(x)} ${svgNumber(graceY)}) scale(${svgNumber(graceMag)}) translate(${svgNumber(-x)} ${svgNumber(-graceY)})`,
      }),
      newAccidentalState: state,
    };
  }

  const parts: string[] = [];
  const head = renderNoteheadPart(ev, x, ctx, accidentalState);
  parts.push(head.svg);
  const y = ctx.measureBottomY + head.position;

  // §9.14: voice-forced direction (when multiple voices share the staff)
  // wins over automatic placement -- "upper up, lower down, always" --
  // reusing Phase 16's own priority chain rather than hand-rolling it.
  // Computed unconditionally (even for a whole note, which draws no real
  // stem) because §9.15's tie side needs SOME resolved direction even
  // then -- "imagine where the stem would go if there was one."
  // Drum notation is the exception to the general voice rule: when kick,
  // hi-hat and other percussion notes share a beat, every unpitched drum
  // stem points up, so the kit reads as one shape rather than a zigzag.
  // That is the fallback, not a lock -- a stated `<stem>` or the drum
  // table's own direction still wins (see `drumStemDirection`).
  const isDrum = ev.pitch.kind === 'unpitched';
  // Always defined for a drum, so it outranks the per-voice forced
  // direction above -- the kit keeps one visual direction even in two
  // voices, which is what the drum convention is for.
  const explicitDirection = isDrum
    ? drumStemDirection(ev.explicitStemDirection, head.drumStemDirection)
    : (ev.explicitStemDirection ?? head.drumStemDirection);

  const direction = resolveStemDirection({
    positions: [head.position],
    numLines: ctx.staffLines,
    ...(isDrum ? {} : forcedDirection !== undefined ? { forcedDirection } : {}),
    ...(explicitDirection !== undefined ? { explicitDirection } : {}),
  });

  if (ev.duration.type !== 'whole') {
    const length = computeStemLength(
      head.position,
      middleLineY(ctx.staffLines),
      direction,
      ctx.theme.style,
    );
    const stemOptions = {
      noteheadGlyphName: head.noteheadGlyph,
      noteX: x,
      noteY: y,
      direction,
      length,
      glyphSource: ctx.theme.glyphSource,
      ...stemInk(ctx),
    };
    parts.push(renderStemWithTremolo(stemOptions, ev.tremoloStrokes, ctx));
    if (needsFlag(ev.duration.type, false)) {
      const stem = stemGeometry(stemOptions);
      parts.push(
        renderFlag(ev.duration.type, {
          x: stem.x,
          y: stem.endY,
          direction,
          color: ctx.theme.colorOf('flag'),
          fontFamily: ctx.theme.musicFont,
          glyphSource: ctx.theme.glyphSource,
        }),
      );
    }
  }

  // Integration H: §9.19/§9.20 marks. Pushed only when there ARE marks --
  // an unconditional push of an empty string would add a stray blank line
  // to every note's output and invalidate every existing snapshot.
  const headInk = glyphInkBoundsX(head.noteheadGlyph);
  const marks = renderNoteMarks(
    ev,
    x,
    head.position,
    head.position,
    direction,
    ctx,
    undefined,
    x + (headInk.left + headInk.right) / 2,
    [head.noteheadGlyph],
  );
  if (marks !== '') parts.push(marks);

  return {
    svg: parts.join('\n'),
    newAccidentalState: head.newAccidentalState,
    tieAnchor: { direction, position: head.position, noteheadGlyph: head.noteheadGlyph },
    spanAnchor: {
      x,
      topPosition: head.position,
      bottomPosition: head.position,
      direction,
      noteheadGlyph: head.noteheadGlyph,
    },
  };
}

/** Return the first explicit MusicXML stem direction stated on an event. */
function explicitStemDirectionOf(event: Note | Chord): StemDirection | undefined {
  if (event.kind !== 'chord') return event.explicitStemDirection;
  return event.notes.find((note) => note.explicitStemDirection !== undefined)
    ?.explicitStemDirection;
}

/**
 * Which staff a beam group's beam belongs on (§N.2).
 *
 * A group that stays on one staff answers itself. A group that crosses
 * staves -- MusicXML's cross-staff notation, where `<staff>` moves a
 * notehead onto the other staff of a grand staff -- takes the staff MOST of
 * its members are drawn on, so the beam stays with the bulk of the ink and
 * one borrowed note reaches back to it. A tie goes to the voice's own staff
 * (`crossStaffFrom`), then to the first member's: a group split evenly
 * between the two staves belongs where its voice is written.
 */
function beamHomeStaff(members: readonly (Note | Chord)[]): number {
  const counts = new Map<number, number>();
  for (const member of members) {
    const staff = member.staff ?? 1;
    counts.set(staff, (counts.get(staff) ?? 0) + 1);
  }
  let best = 1;
  let bestCount = 0;
  let tied = false;
  for (const [staff, count] of counts) {
    if (count > bestCount) {
      best = staff;
      bestCount = count;
      tied = false;
    } else if (count === bestCount) {
      tied = true;
    }
  }
  if (!tied) return best;
  const first = members[0];
  return first?.crossStaffFrom ?? first?.staff ?? 1;
}

/**
 * Draws a full beam group (Phase 23's grouping + Phase 24's shape):
 * every member note's accidental/notehead/ledger-lines (via
 * `renderNoteheadPart`, no individual stem/flag), then one shared beam
 * whose slope/style comes from `computeBeamShape`, with each note's own
 * stem individually adjusted to reach that beam at its own X
 * (`beamYAtX`) rather than using its natural unbeamed length.
 */
function renderBeamGroup(
  events: readonly (Note | Chord)[],
  xs: readonly number[],
  ctx: RenderCtx,
  accidentalState: AccidentalState,
  initialFifths: number,
  memberFifths: readonly number[],
  beamStyle: BeamStyleOption,
  forcedDirection: StemDirection | undefined,
  /**
   * Per-member drawing context, for a group that crosses staves: `ctx` is
   * the HOME staff's (the one the beam belongs to), and `memberCtxs[i]` is
   * the staff member `i` is actually drawn on. Omitted for the ordinary
   * group, whose every member shares `ctx`.
   */
  memberCtxs?: readonly RenderCtx[],
): {
  /**
   * Phase 51/§18.3: each member's OWN drawn content (its noteheads,
   * accidentals, ledger lines, stem and marks), in the same order as
   * `events`, so the caller can stamp each one with its own `data-id`.
   * The beam itself is shared by the whole group and is returned
   * separately -- it belongs to no single event.
   */
  memberSvgs: readonly string[];
  beamSvg: string;
  newAccidentalState: AccidentalState;
  /** Integration I: one anchor per member event, in the same order as `events`. */
  anchors: readonly EventAnchor[];
} {
  /** One bucket per member, filled in three passes (heads, stems, marks) below. */
  const memberParts: string[][] = [];
  let state = accidentalState;
  let activeFifths = initialFifths;

  /**
   * One member of the beam group. A plain note has a single notehead, so
   * all three positions coincide; a CHORD has several, and the stem and
   * the beam attach to different ones -- which is the whole reason this
   * intermediate shape exists.
   */
  interface BeamMember {
    readonly x: number;
    /** Positions on the staff this member's noteheads are DRAWN on -- what its own marks are placed against. */
    readonly positions: readonly number[];
    /**
     * The same positions measured on the HOME staff, which is the only frame
     * the beam itself can live in: a cross-staff member sits some whole
     * number of spaces away, and the beam has to know where that is.
     */
    readonly homePositions: readonly number[];
    /** This member's staff origin relative to the home staff's, in staff spaces -- 0 for a member on the home staff. */
    readonly staffOffset: number;
    /** The staff this member is drawn on -- the frame its own y values are absolute in. */
    readonly ctx: RenderCtx;
    /** Every chord member's glyph, so the stem can use the actual outermost head. */
    readonly glyphs: readonly string[];
    /** The widest notehead, used for the shared dot column. */
    readonly widestGlyph: string;
    /** The drum table's own direction for each head, when a drum pins one. */
    readonly drumStemDirections?: readonly (StemDirection | undefined)[];
    readonly source: Note | Chord;
  }

  const members: BeamMember[] = [];
  events.forEach((event, i) => {
    const x = xs[i];
    if (x === undefined) return;
    // §N.2: the member's own staff, not the group's. A cross-staff member's
    // notehead belongs to the staff `<staff>` names -- its clef, its line
    // count, its y -- and only the beam reaches back to the home staff.
    const memberCtx = memberCtxs?.[i] ?? ctx;
    const staffOffset = memberCtx.measureBottomY - ctx.measureBottomY;
    const memberFifthsAtIndex = memberFifths[i] ?? activeFifths;
    if (memberFifthsAtIndex !== activeFifths) {
      activeFifths = memberFifthsAtIndex;
      state = createAccidentalState(activeFifths);
    }
    if (event.kind === 'chord') {
      // Integration M: a chord in a beam group. Drum charts are built
      // from these (hi-hat + snare struck together), so excluding them
      // left a stray flag on every beamed chord -- 62 of them on this
      // project's own drum fixture, one for every chord the file beams.
      const heads = renderChordHeadsPart(event, x, memberCtx, state);
      memberParts.push([heads.svg]);
      state = heads.newAccidentalState;
      members.push({
        x,
        positions: heads.positions,
        homePositions: heads.positions.map((position) => position + staffOffset),
        staffOffset,
        ctx: memberCtx,
        glyphs: heads.glyphs,
        widestGlyph: heads.widestGlyph,
        drumStemDirections: heads.drumStemDirections,
        source: event,
      });
    } else {
      const head = renderNoteheadPart(event, x, memberCtx, state);
      memberParts.push([head.svg]);
      state = head.newAccidentalState;
      members.push({
        x,
        positions: [head.position],
        homePositions: [head.position + staffOffset],
        staffOffset,
        ctx: memberCtx,
        glyphs: [head.noteheadGlyph],
        widestGlyph: head.noteheadGlyph,
        drumStemDirections: [head.drumStemDirection],
        source: event,
      });
    }
  });

  const middle = middleLineY(ctx.staffLines);
  // Every notehead in the group votes on the shared direction (§9.13),
  // not just one per event -- a chord's own spread is exactly the kind of
  // thing that decides which way a beam should go.
  const allPositions = members.flatMap((m) => [...m.homePositions]);
  // §10.8 again: if the FILE states a `<stem>` on any group member and
  // all stated directions agree, that is the group's direction. Omitted
  // stems on neighboring events do not veto an explicit choice. A group
  // with conflicting stated directions falls back to §9.13's own rule.
  const statedDirections = new Set(
    events
      .map(explicitStemDirectionOf)
      .filter((value): value is StemDirection => value !== undefined),
  );
  const stated = statedDirections.size === 1 ? [...statedDirections][0] : undefined;
  const isDrumBeam = events.some((event) =>
    event.kind === 'chord'
      ? event.notes.some((note) => note.pitch.kind === 'unpitched')
      : event.pitch.kind === 'unpitched',
  );
  // A beamed drum group is one shape: the drum convention keeps every stem
  // up unless the file or the drum table states a direction, in which case
  // that direction carries the whole group -- a beam cannot mix the two.
  const tableDirection = members
    .flatMap((member) => member.drumStemDirections ?? [])
    .find((direction): direction is StemDirection => direction !== undefined);
  const direction = isDrumBeam
    ? drumStemDirection(stated, tableDirection)
    : (forcedDirection ?? stated ?? beamDirection(allPositions, middle));

  /** The notehead nearest the beam: the beam must clear it. */
  const beamPositionOf = (m: BeamMember): number =>
    direction === 'up' ? Math.min(...m.homePositions) : Math.max(...m.homePositions);
  /** The notehead the stem attaches to: the far end of the chord from the beam. */
  const attachPositionOf = (m: BeamMember): number =>
    direction === 'up' ? Math.max(...m.homePositions) : Math.min(...m.homePositions);
  /** The member's own index of the head its stem attaches to, so its y can be read in ITS staff's frame. */
  const attachIndexOf = (m: BeamMember): number =>
    m.homePositions.findIndex((position) => position === attachPositionOf(m));
  const attachGlyphOf = (m: BeamMember): string => {
    const attachIndex = attachIndexOf(m);
    return m.glyphs[attachIndex] ?? m.widestGlyph;
  };

  const beamPositions = members.map(beamPositionOf);
  // §N.2: the natural length comes from the members that sit ON the home
  // staff. A cross-staff member's own distance from its staff says nothing
  // about where this beam belongs -- it is the beam's job to stay on the
  // staff the group is written on, and the borrowed note's stem to reach it.
  const naturalLength = Math.max(
    DEFAULT_UNBEAMED_STEM_LENGTH,
    ...members
      .filter((m) => m.staffOffset === 0)
      .map((m) => computeStemLength(beamPositionOf(m), middle, direction, ctx.theme.style)),
  );
  // Integration P: the beam's own endpoints must land where the stems
  // actually attach (the notehead's own stem-side corner -- e.g. an X
  // notehead's stemUpSE anchor sits 1.16sp to the right of its origin),
  // not at each notehead's raw, unadjusted x. Using the raw x here made
  // the beam fall short of (or overshoot) the actual stem by that same
  // anchor offset -- harmless as overshoot at the group's first note, but
  // at the last note it left the beam ending before the stem it was
  // supposed to meet, so the group's final stem appeared to float,
  // disconnected from the beam, with no flag either (a genuinely
  // different defect from Integration O's stem-length fix, and the one
  // the user's own reference-image comparison was actually showing).
  const stemXs = members.map((m) => {
    const attach = stemAttachPoint(attachGlyphOf(m), direction, m.x, 0, ctx.theme.glyphSource);
    return attach?.x ?? m.x;
  });
  const shape = computeBeamShape(beamPositions, stemXs, direction, beamStyle, naturalLength);

  members.forEach((m, i) => {
    const attachLocal = m.positions[attachIndexOf(m)] ?? attachPositionOf(m) - m.staffOffset;
    const y = m.ctx.measureBottomY + attachLocal;
    const stemX = stemXs[i] ?? m.x;
    // The beam lives on the home staff; the stem's other end is the
    // notehead's own y on its own staff. Their difference IS the length a
    // cross-staff stem has to cover, which is why both are absolute here.
    const beamY = ctx.measureBottomY + beamYAtX(shape, stemX);
    const stemGlyph = attachGlyphOf(m);
    const attach = stemAttachPoint(stemGlyph, direction, m.x, y, ctx.theme.glyphSource);
    if (attach === undefined) return;
    memberParts[i]?.push(
      renderStem({
        noteheadGlyphName: stemGlyph,
        noteX: m.x,
        noteY: y,
        direction,
        // renderStem draws from the notehead anchor a fixed `length` in
        // `direction` -- passing the exact distance to the beam's own Y
        // makes the stem tip land precisely on the (possibly sloped)
        // beam. Measured from the ATTACH notehead, so a chord's stem
        // spans the whole chord and still ends exactly on the beam.
        length: Math.abs(beamY - attach.y),
        ...stemInk(ctx),
      }),
    );
  });

  // Integration H: a beamed event carries its own §9.19/§9.20 marks, using
  // the beam's own shared stem direction (§9.13) rather than re-deriving
  // a per-note one, so every mark in the group sits on the same side. A
  // chord's marks live on its FIRST note, as MusicXML writes them.
  members.forEach((m, i) => {
    const markSource = m.source.kind === 'chord' ? m.source.notes[0] : m.source;
    if (markSource === undefined) return;
    const stemX = stemXs[i] ?? m.x;
    // The member's own head ink, so a drum accent or a staccato lands on
    // the notes rather than left of them.
    const attachInk = glyphInkBoundsX(attachGlyphOf(m));
    const marks = renderNoteMarks(
      markSource,
      m.x,
      Math.min(...m.positions),
      Math.max(...m.positions),
      direction,
      m.ctx,
      isDrumBeam ? beamYAtX(shape, stemX) - m.staffOffset : undefined,
      m.x + (attachInk.left + attachInk.right) / 2,
      [attachGlyphOf(m)],
    );
    if (marks !== '') memberParts[i]?.push(marks);
  });

  const anchors: EventAnchor[] = members.map((m, i) => {
    const stemX = stemXs[i] ?? m.x;
    /** The beam's own outermost ink edge on the side the tuplet number uses. */
    const beamPosition = beamYAtX(shape, stemX);
    return {
      x: m.x,
      topPosition: Math.min(...m.homePositions),
      bottomPosition: Math.max(...m.homePositions),
      direction,
      noteheadGlyph: attachGlyphOf(m),
      beamPosition,
    };
  });

  // Every member's own beam count, which is what decides where the
  // SECONDARY lines run. This used to be one number for the whole group
  // -- the max across its members -- and that is exactly the bug a
  // dotted eighth followed by a sixteenth shows: it gave the dotted
  // eighth a sixteenth beam it does not have. `computeBeamSegments`
  // turns these per-note counts into the lines actually engraved: the
  // primary across the group, then a line per run of consecutive notes
  // that need each further level, and a hook where such a run is one
  // note long.
  const beamLevels = events.map((e) => {
    const isUnpitchedDrumQuarter =
      e.duration.type === 'quarter' &&
      (e.kind === 'note'
        ? e.pitch.kind === 'unpitched'
        : e.notes.length > 0 && e.notes.every((note) => note.pitch.kind === 'unpitched'));
    return isUnpitchedDrumQuarter ? 1 : Math.max(1, numBeamLines(e.duration.type));
  });
  // §10.8: the file's own <beam number="N">, which states outright which
  // way a hook points. A chord's hints live on its first note, where
  // MusicXML puts them.
  const beamHints = events.map((e) => (e.kind === 'chord' ? e.notes[0]?.beams : e.beams));
  const segments = computeBeamSegments(beamLevels, beamHints);
  // `shape`'s Y values are in staff-position-RELATIVE units (matching
  // `positions`, which came straight from staffPositionForPitch with no
  // offset) -- renderBeam draws in absolute SVG space, so the beam's own
  // line(s) need measureBottomY added too, the same way each note's stem
  // endpoint already does a few lines above.
  const offsetShape = {
    ...shape,
    startY: shape.startY + ctx.measureBottomY,
    endY: shape.endY + ctx.measureBottomY,
  };
  const beamThickness = lineWidth(ctx.theme, 'beam', 'beamThickness', ctx.theme.style.beam.width);
  // `beam.useWideBeams` asks for the WIDE beam distance -- a roomier stack
  // for a publisher who sets thick beams apart -- and `beam.wideDistance`
  // is that distance centre to centre, so the GAP this renderer takes is
  // the difference. Off, the font's own `beamSpacing` is the gap.
  const beamSpacing = ctx.theme.style.beam.useWideBeams
    ? Math.max(0, ctx.theme.style.beam.wideDistance - beamThickness)
    : (getEngravingDefault('beamSpacing') ?? ctx.theme.style.beam.spacingGap);
  const beamSvg = renderBeam(offsetShape, {
    segments,
    stemXs,
    thickness: beamThickness,
    spacing: beamSpacing,
    wideBeams: ctx.theme.style.beam.useWideBeams,
    wideDistance: ctx.theme.style.beam.wideDistance,
    hookLength: ctx.theme.style.beam.minLength,
    style: ctx.theme.style,
    color: ctx.theme.colorOf('beam'),
  });

  return {
    memberSvgs: memberParts.map((p) => p.join('\n')),
    beamSvg,
    newAccidentalState: state,
    anchors,
  };
}

/**
 * Draws a chord's accidentals, noteheads and ledger lines -- everything
 * except the stem. The chord-shaped counterpart of `renderNoteheadPart`,
 * and extracted for exactly the same reason: both `renderChord` (which
 * adds its own stem) and `renderBeamGroup` (whose stems reach a shared
 * beam) need these heads drawn identically.
 */
function renderChordHeadsPart(
  chord: Chord,
  x: number,
  ctx: RenderCtx,
  accidentalState: AccidentalState,
): {
  svg: string;
  positions: readonly number[];
  glyphs: readonly string[];
  widestGlyph: string;
  newAccidentalState: AccidentalState;
  drumStemDirections: readonly (StemDirection | undefined)[];
  /**
   * The leftmost ink this chord draws, accidentals included.
   *
   * §9.25's arpeggio sits to the LEFT of the chord, so what its gap must
   * be measured from is this -- not a notehead's advance width, and not
   * the notehead alone: an `<arpeggiate>` chord carrying a sharp would
   * otherwise land its squiggle on the accidental.
   */
  inkLeft: number;
} {
  const parts: string[] = [];
  // Chord members may be pitched OR unpitched (a drum chart legitimately
  // writes e.g. kick+hi-hat as a simultaneous group). Both go through the
  // same resolveNoteRendering -- an unpitched note's display-step/octave
  // IS its staff position. Only pitched members can carry an accidental.
  const resolved = chord.notes.map((n) => resolveNoteRendering(n, ctx));
  const positions = resolved.map((r) => r.position);

  let state = accidentalState;
  const drawFlags: boolean[] = [];
  const accidentalGlyphs: Array<string | undefined> = [];
  for (const n of chord.notes) {
    if (n.pitch.kind === 'pitched') {
      // Integration W: `hasExplicitAccidental` was passed on the single-
      // note path and forgotten here, so a courtesy accidental written
      // on a CHORD member was silently dropped -- which is where real
      // files put most of them, and exactly what the owner's own file
      // does with its cautionary natural.
      const decision = evaluateAccidental(
        state,
        n.pitch.step,
        n.pitch.octave,
        n.pitch.alter,
        n.hasExplicitAccidental ?? false,
      );
      state = decision.newState;
      const glyphName = tryAccidentalGlyphName(n.pitch.alter, n.accidentalGlyphName);
      drawFlags.push(decision.shouldDraw && glyphName !== undefined);
      accidentalGlyphs.push(glyphName);
    } else {
      drawFlags.push(false);
      accidentalGlyphs.push(undefined);
    }
  }

  const positionsNeedingAccidentals = positions.filter((_, i) => drawFlags[i] === true);
  const placements = assignAccidentalColumns(
    positionsNeedingAccidentals,
    ctx.theme.style.note.accidentalColumnClearance,
  );
  let placementIndex = 0;
  let accidentalInkLeft = Number.POSITIVE_INFINITY;
  drawFlags.forEach((shouldDraw, i) => {
    if (!shouldDraw) return;
    const placement = placements[placementIndex];
    placementIndex += 1;
    if (placement === undefined) return;
    const glyphName = accidentalGlyphs[i];
    if (glyphName === undefined) return;
    const member = chord.notes[i];
    if (member === undefined) return;
    const parentheses = member.accidentalParentheses === true;
    const bracket = member.accidentalBracket === true;
    const originX = accidentalGroupOriginX(
      x,
      glyphName,
      placement.column,
      parentheses,
      bracket,
      ctx.theme.style,
    );
    accidentalInkLeft = Math.min(
      accidentalInkLeft,
      originX + accidentalRunMetrics(glyphName, parentheses, bracket).left,
    );
    parts.push(
      renderAccidentalWithWrapper(glyphName, originX, ctx.measureBottomY + placement.y, {
        color: ctx.theme.colorOf('accidental'),
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
        parentheses,
        bracket,
      }),
    );
  });

  let widestGlyph: string | undefined;
  const glyphs: string[] = [];
  resolved.forEach((r, i) => {
    const glyphName = r.noteheadGlyph;
    glyphs.push(glyphName);
    if (widestGlyph === undefined || glyphWidthOf(glyphName) > glyphWidthOf(widestGlyph)) {
      widestGlyph = glyphName;
    }
    const position = positions[i] ?? 0;
    const y = ctx.measureBottomY + position;
    const note = chord.notes[i];
    parts.push(
      renderNoteheadWithParentheses(glyphName, x, y, {
        color: ctx.theme.colorOf('notehead'),
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
        parentheses: note?.noteheadParentheses === true,
      }),
    );
  });

  // A chord sits in one column, so its ledger lines belong to the CHORD,
  // not to each member: a line two members both need is drawn once. Drawn
  // per member, crash+splash above the staff (both needing the -5 line)
  // stacked two identical <line> elements on the same y, and A5+C6 stacked
  // three lines where the chord needs two. The run spans the chord's
  // widest notehead, so it reaches past every head it serves.
  //
  // Order is computeLedgerLines' own -- nearest to the staff first, per
  // side -- kept by de-duplicating in place rather than sorting, so a chord
  // draws its lines in the same order a single note at either end would.
  const ledgerYs = [
    ...new Set(
      positions.flatMap((position) =>
        computeLedgerLines(position, ctx.staffLines).map((line) => line.y),
      ),
    ),
  ];
  // Same for x: the run must clear the ink of EVERY head it serves, so the
  // union of the members' ink boxes is what it spans. Members share one
  // column and, in practice, one notehead glyph, so this usually equals
  // `widestGlyph`'s box -- the union is what makes it right when a chord
  // mixes head shapes (a slash head beside a black one).
  const chordLedgerInk = glyphs.reduce(
    (acc, name) => {
      const bounds = glyphInkBoundsX(name);
      return { left: Math.min(acc.left, bounds.left), right: Math.max(acc.right, bounds.right) };
    },
    { left: Number.POSITIVE_INFINITY, right: Number.NEGATIVE_INFINITY },
  );
  if (ledgerYs.length > 0) {
    parts.push(
      renderLedgerLines(
        ledgerYs.map((y) => ({ y })),
        {
          x,
          inkLeft: chordLedgerInk.left,
          inkRight: chordLedgerInk.right,
          staffBottomY: ctx.measureBottomY,
          extension: ledgerExtension(ctx.theme),
          thickness: lineWidth(ctx.theme, 'leger', 'legerLineThickness', LEDGER_THICKNESS_FALLBACK),
          color: ctx.theme.colorOf('ledger'),
        },
      ),
    );
  }

  // Integration W: every member's dots, in one shared column measured
  // from the chord's widest notehead -- a chord's dots line up, and two
  // members a second apart have theirs separated rather than printed on
  // top of each other.
  parts.push(
    renderAugmentationDots(
      chordDotPlacements(
        chord.duration.dots,
        x + noteheadWidth(widestGlyph ?? 'noteheadBlack'),
        positions,
      ),
      {
        staffBottomY: ctx.measureBottomY,
        color: ctx.theme.colorOf('notehead'),
        size: ctx.theme.style.note.dotMag,
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
      },
    ),
  );

  return {
    svg: parts.filter((part) => part !== '').join('\n'),
    positions,
    glyphs,
    widestGlyph: widestGlyph ?? 'noteheadBlack',
    newAccidentalState: state,
    drumStemDirections: resolved.map((r) => r.drumStemDirection),
    inkLeft: Math.min(accidentalInkLeft, x + Math.min(...glyphs.map(inkLeftOf))),
  };
}

/**
 * A stem's ink: how thick the line is and what colour it is.
 *
 * Four places draw a stem -- a note, a chord, and a beamed member in each
 * of the two beam passes -- and all four asked the theme the same two
 * questions. Asking them in one function is what keeps a file's
 * `<line-width>` and its stem colour reaching every stem it should.
 */
function stemInk(ctx: RenderCtx): { thickness: number; color: string } {
  return {
    thickness: lineWidth(ctx.theme, 'stem', 'stemThickness', ctx.theme.style.note.stemWidth),
    color: ctx.theme.colorOf('stem'),
  };
}

/**
 * A stem and its tremolo, drawn together.
 *
 * §9.24's tremolo strokes sit ON the stem and are centred on it, so they
 * are placed from the stem's own geometry rather than recomputed -- which
 * is why the two always agree. A note and a chord both draw this, and
 * both used to spell out the same eight lines: build the stem options,
 * render the stem, ask the stem where it is, render the tremolo there.
 * The only difference was where the tremolo's stroke count came from (a
 * note's own field, or a chord's first member, because MusicXML attaches
 * a chord's notations to its first note).
 *
 * `strokes` is undefined for an untremoloed stem, which then draws the
 * stem alone.
 */
function renderStemWithTremolo(
  stemOptions: Parameters<typeof renderStem>[0],
  strokes: number | undefined,
  ctx: RenderCtx,
): string {
  const parts = [renderStem(stemOptions)];
  const glyph = strokes === undefined ? undefined : tremoloGlyphName(strokes);
  if (glyph !== undefined) {
    const stem = stemGeometry(stemOptions);
    parts.push(
      renderTremolo(glyph, tremoloPlacement(stem.x, stem.attachY, stem.endY), {
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
        color: ctx.theme.colorOf('mark'),
      }),
    );
  }
  return parts.join('\n');
}

/** How far left of its own origin a glyph's ink starts (negative = leftward). */
function inkLeftOf(glyphName: string): number {
  return glyphInkBoundsX(glyphName).left;
}

function renderChord(
  chord: Chord,
  x: number,
  ctx: RenderCtx,
  accidentalState: AccidentalState,
  forcedDirection: StemDirection | undefined,
): { svg: string; newAccidentalState: AccidentalState; anchor?: EventAnchor } {
  const heads = renderChordHeadsPart(chord, x, ctx, accidentalState);
  const parts: string[] = [heads.svg];
  const positions = heads.positions;

  if (positions.length > 0) {
    // Use the same §9.8 priority chain as a single note: a per-voice forced
    // direction wins, then the file's own <stem>, then automatic direction.
    // MusicXML attaches <stem> to chord members; use the first member that
    // states one, consistently with the shared beam-group direction rule.
    // A drum chord follows the drum convention instead -- one direction for
    // the whole chord -- unless the file or the drum table states one.
    const isDrumChord = chord.notes.some((note) => note.pitch.kind === 'unpitched');
    const tableDirection = heads.drumStemDirections.find(
      (direction): direction is StemDirection => direction !== undefined,
    );
    const explicitDirection = isDrumChord
      ? drumStemDirection(explicitStemDirectionOf(chord), tableDirection)
      : explicitStemDirectionOf(chord);
    const direction = resolveStemDirection({
      positions,
      numLines: ctx.staffLines,
      ...(isDrumChord ? {} : forcedDirection !== undefined ? { forcedDirection } : {}),
      ...(explicitDirection !== undefined ? { explicitDirection } : {}),
    });
    if (chord.duration.type !== 'whole') {
      const outermost = direction === 'up' ? Math.max(...positions) : Math.min(...positions);
      const outermostIndex = positions.findIndex((position) => position === outermost);
      const stemGlyph = heads.glyphs[outermostIndex] ?? heads.widestGlyph;
      const length = computeStemLength(
        outermost,
        middleLineY(ctx.staffLines),
        direction,
        ctx.theme.style,
      );
      const stemOptions = {
        noteheadGlyphName: stemGlyph,
        noteX: x,
        noteY: ctx.measureBottomY + outermost,
        direction,
        length,
        ...stemInk(ctx),
      };
      // §9.24: MusicXML attaches a chord's notations to its FIRST note, so
      // that is where a chord's tremolo is read from.
      const chordTremolo = chord.notes.find((note) => note.tremoloStrokes !== undefined);
      parts.push(renderStemWithTremolo(stemOptions, chordTremolo?.tremoloStrokes, ctx));
    }

    // §9.25: one arpeggio mark for the WHOLE chord, not one per member --
    // a rolled chord is rolled once. Its height comes from the chord's own
    // outer noteheads, so it cannot disagree with what it is marking.
    const arpeggioDirection = chord.notes.find((note) => note.arpeggiate !== undefined)?.arpeggiate;
    const explicitlyNotRolled = chord.notes.some((note) => note.nonArpeggiate === true);
    if (positions.length > 1 && (arpeggioDirection !== undefined || explicitlyNotRolled)) {
      // Both ends reach past the chord's OUTER INK, not past its notehead
      // origins plus a fixed half space: a slash head reaches a full space
      // either way, so a fixed 0.5 left the squiggle ending INSIDE it.
      const outermostInk = (top: boolean): number => {
        const edges = positions.map((position, i) => {
          const bounds = glyphInkBoundsY(heads.glyphs[i] ?? heads.widestGlyph);
          return position - (top ? bounds.top : bounds.bottom);
        });
        return (top ? Math.min : Math.max)(...edges);
      };
      const arpeggioMargin = ctx.theme.style.spans.arpeggioMargin;
      const topY = ctx.measureBottomY + outermostInk(true) - arpeggioMargin;
      const bottomY = ctx.measureBottomY + outermostInk(false) + arpeggioMargin;
      const markOptions = {
        color: ctx.theme.colorOf('mark'),
        thickness: lineWidth(ctx.theme, 'stem', 'stemThickness', ctx.theme.style.note.stemWidth),
      };
      if (explicitlyNotRolled) {
        // A bracket's hooks are HORIZONTAL, so a hook that lands exactly on
        // a staff line is invisible -- it merges with the line it sits on.
        // The first render of this fixture had both hooks on lines and the
        // bracket read as a bare vertical stroke. Nudged into the space.
        const offStaffLine = (y: number, direction: -1 | 1): number =>
          Math.abs(y - Math.round(y)) < 0.15 ? y + direction * 0.3 : y;
        // The SPINE is the bracket's rightmost ink, so the spine sits
        // exactly one gap from the chord; the hooks reach further left and
        // are what `arpeggioLeadingWidth` reserves room for.
        parts.push(
          renderNonArpeggio(
            computeNonArpeggioShape(
              heads.inkLeft - ctx.theme.style.spans.arpeggioGap,
              offStaffLine(topY, -1),
              offStaffLine(bottomY, 1),
            ),
            markOptions,
          ),
        );
      } else if (arpeggioDirection !== undefined) {
        // Placed from its OWN measured points: the wave count follows the
        // chord's height, so how far the ink reaches right of the centre
        // line is a property of THIS chord, not a constant.
        const probe = computeArpeggioShape(0, topY, bottomY, arpeggioDirection, ctx.theme.style);
        const { right } = arpeggioShapeInkRange(probe);
        parts.push(
          renderArpeggio(
            computeArpeggioShape(
              heads.inkLeft - ctx.theme.style.spans.arpeggioGap - right,
              topY,
              bottomY,
              arpeggioDirection,
              ctx.theme.style,
            ),
            markOptions,
          ),
        );
      }
    }
    // Integration H: MusicXML attaches a chord's <notations> to its FIRST
    // <note> (the others carry only <chord/>), so that note's marks are
    // the chord's marks. They clear the chord's OUTER noteheads, not just
    // the first one's own position.
    const firstNote = chord.notes[0];
    if (firstNote !== undefined) {
      const chordInk = heads.glyphs.reduce(
        (acc: { left: number; right: number }, name: string) => {
          const bounds = glyphInkBoundsX(name);
          return {
            left: Math.min(acc.left, bounds.left),
            right: Math.max(acc.right, bounds.right),
          };
        },
        { left: Number.POSITIVE_INFINITY, right: Number.NEGATIVE_INFINITY },
      );
      const marks = renderNoteMarks(
        firstNote,
        x,
        Math.min(...positions),
        Math.max(...positions),
        direction,
        ctx,
        undefined,
        x + (chordInk.left + chordInk.right) / 2,
        heads.glyphs,
      );
      if (marks !== '') parts.push(marks);
    }
    return {
      svg: parts.join('\n'),
      newAccidentalState: heads.newAccidentalState,
      anchor: {
        x,
        topPosition: Math.min(...positions),
        bottomPosition: Math.max(...positions),
        direction,
        noteheadGlyph: heads.widestGlyph,
      },
    };
  }

  return { svg: parts.join('\n'), newAccidentalState: heads.newAccidentalState };
}

/**
 * Integration K/§9.14: how far each voice's noteheads must shift right at
 * each tick so two voices sharing a staff never render as an ambiguous
 * smear. The key is `voiceId:tick`; an absent key means no shift.
 *
 * §9.14 owns the rule itself (`resolveNoteheadCollision`); this only
 * feeds it real note positions and collects the answers. Positions come
 * from `resolveNoteRendering`, the same function that draws them, so a
 * drum note's GM-mapped line is the line actually tested.
 *
 * Known limitation, exactly as §9.14 states it: only PAIRWISE comparison
 * is specified, so a genuine 3-or-4-voice pile-up where a middle voice is
 * squeezed from both sides is not solved -- each pair is resolved
 * independently and the largest resulting shift wins for that voice.
 */
/**
 * Integration U: how far each voice's rests move further out of the
 * other voice's way, in whole staff spaces.
 *
 * §9.14 already pushes the upper voice's rests up a space and the
 * lower voice's down one, which is where the house style starts too. What it
 * does next, and this did not, is CHECK: a rest that still runs into
 * the other voice's notes -- or into the other voice's rest -- is moved
 * further, a whole space at a time, until it clears.
 *
 * The house clearances: 0.55sp between a rest
 * and another rest, 0.55sp between a whole or half rest and a chord,
 * 0.35sp for any other rest against a chord. Where two RESTS collide
 * the move is split between them -- the upper takes `floor(steps / 2)`
 * and the lower `ceil(steps / 2)` -- and where a rest collides with a
 * chord the rest moves the whole way, because the notes are where the
 * music is and the rest is what has to get out of the way.
 *
 * One number per voice per measure, not per rest. That part is read off
 * a real export's output rather than derived: on such a file, a bar
 * whose quarter rest had to move put that bar's half rest at the same
 * new height, and rests of one voice wandering up and down within a bar
 * would look like a mistake anyway. Said plainly here because it is the
 * one rule in this function that was inferred rather than read.
 */
function computeRestClearanceOffsets(
  measure: Measure,
  staffNumber: number,
  ctxAtTick: (tick: number) => RenderCtx,
  style: ResolvedStyle,
): ReadonlyMap<number, number> {
  const pushes = new Map<number, number>();
  if (measure.voices.length < 2) return pushes;

  /** A drawn thing's vertical extent, in this engine's own y (down is more). */
  interface Extent {
    readonly voiceId: number;
    readonly tick: number;
    readonly top: number;
    readonly bottom: number;
    readonly isRest: boolean;
    readonly restIsWholeOrHalf: boolean;
  }

  const glyphExtent = (glyph: string, y: number): { top: number; bottom: number } => {
    const box = getGlyph(glyph)?.bBox;
    // SMuFL measures its boxes with y UP from the glyph's own origin;
    // this engine's y goes down, so the box's north edge is the smaller
    // number here and its south edge the larger.
    const north = box?.bBoxNE?.[1] ?? 0.5;
    const south = box?.bBoxSW?.[1] ?? -0.5;
    return { top: y - north, bottom: y - south };
  };

  const extents: Extent[] = [];
  for (const voice of measure.voices) {
    const base = voiceRestOffset(voice.id, style);
    const starts = eventStartTicks(voice.events);
    voice.events.forEach((event, idx) => {
      if ((event.staff ?? 1) !== staffNumber) return;
      const tick = starts[idx] ?? 0;
      const ctx = ctxAtTick(tick);
      if (event.kind === 'rest') {
        const y =
          event.displayStep !== undefined &&
          event.displayOctave !== undefined &&
          ctx.clefDef.positionsByPitch
            ? staffPositionForPitch(ctx.clefDef, event.displayStep, event.displayOctave) + base
            : restY(event.duration.type, ctx.staffLines, base);
        const { top, bottom } = glyphExtent(restGlyphName(event.duration.type), y);
        extents.push({
          voiceId: voice.id,
          tick,
          top,
          bottom,
          isRest: true,
          restIsWholeOrHalf: event.duration.type === 'whole' || event.duration.type === 'half',
        });
        return;
      }
      const notes = event.kind === 'note' ? [event] : event.kind === 'chord' ? event.notes : [];
      for (const note of notes) {
        if (note.isGrace === true) continue;
        const { position, noteheadGlyph } = resolveNoteRendering(note, ctx);
        const { top, bottom } = glyphExtent(noteheadGlyph, position);
        extents.push({
          voiceId: voice.id,
          tick,
          top,
          bottom,
          isRest: false,
          restIsWholeOrHalf: false,
        });
      }
    });
  }

  const record = (voiceId: number, steps: number, up: boolean): void => {
    if (steps <= 0) return;
    const signed = up ? -steps : steps;
    const current = pushes.get(voiceId) ?? 0;
    pushes.set(voiceId, Math.abs(signed) > Math.abs(current) ? signed : current);
  };

  for (const rest of extents) {
    if (!rest.isRest) continue;
    for (const other of extents) {
      if (other.voiceId === rest.voiceId || other.tick !== rest.tick) continue;
      // The lower-numbered voice is the one that sits above.
      const restAbove = rest.voiceId < other.voiceId;
      const clearance = restAbove ? other.top - rest.bottom : rest.top - other.bottom;
      // A whole or half rest keeps the rest-to-rest floor even against a
      // chord: those two rest shapes hang from the staff, not from a line
      // a chord's heads would share.
      const restToRest = style.rest.toRestClearance;
      const minimum = other.isRest
        ? restToRest
        : rest.restIsWholeOrHalf
          ? restToRest
          : style.rest.toChordClearance;
      const margin = clearance - minimum;
      if (margin >= 0) continue;
      const steps = Math.ceil(Math.abs(margin));
      if (other.isRest) {
        // Two rests share the move, the upper one taking the smaller
        // half -- and each side of the pair is reached on its own turn
        // through this loop, so only this rest's share is recorded here.
        record(rest.voiceId, restAbove ? Math.floor(steps / 2) : Math.ceil(steps / 2), restAbove);
      } else {
        record(rest.voiceId, steps, restAbove);
      }
    }
  }

  return pushes;
}

function computeVoiceCollisionOffsets(
  measure: Measure,
  staffNumber: number,
  ctxAtTick: (tick: number) => RenderCtx,
  style: ResolvedStyle,
): ReadonlyMap<string, number> {
  const offsets = new Map<string, number>();

  /** One notehead's staff position, with the voice and tick it belongs to. */
  const entries: { voiceId: number; tick: number; position: number; width: number }[] = [];
  for (const voice of measure.voices) {
    const starts = eventStartTicks(voice.events);
    voice.events.forEach((event, idx) => {
      if ((event.staff ?? 1) !== staffNumber) return;
      const tick = starts[idx] ?? 0;
      const ctx = ctxAtTick(tick);
      const notes = event.kind === 'note' ? [event] : event.kind === 'chord' ? event.notes : [];
      for (const note of notes) {
        if (note.isGrace === true) continue; // a grace note is a precomposed glyph, not a notehead to offset
        const { position, noteheadGlyph } = resolveNoteRendering(note, ctx);
        entries.push({
          voiceId: voice.id,
          tick,
          position,
          width: noteheadWidth(noteheadGlyph),
        });
      }
    });
  }

  const distinctVoices = new Set(entries.map((e) => e.voiceId));
  if (distinctVoices.size < 2) return offsets;

  const record = (voiceId: number, tick: number, offset: number): void => {
    if (offset === 0) return;
    const key = `${voiceId}:${tick}`;
    offsets.set(key, Math.max(offsets.get(key) ?? 0, offset));
  };

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      if (a === undefined || b === undefined) continue;
      if (a.tick !== b.tick || a.voiceId === b.voiceId) continue;
      // §9.14 moves the HIGHER-numbered voice, so that note's own width
      // is the shift distance.
      const movingWidth = a.voiceId > b.voiceId ? a.width : b.width;
      const { offsetA, offsetB } = resolveNoteheadCollision(
        a.position,
        a.voiceId,
        b.position,
        b.voiceId,
        movingWidth,
        style,
      );
      record(a.voiceId, a.tick, offsetA);
      record(b.voiceId, b.tick, offsetB);
    }
  }

  return offsets;
}

/**
 * The `<notations>`-carrying note of an event: a plain Note is itself;
 * a Chord's notations live on its FIRST note, which is where MusicXML
 * puts them (the rest carry only `<chord/>`). A Rest carries none of the
 * span notations this function's callers care about.
 */
function spanSourceNote(event: MeasureEvent): Note | undefined {
  if (event.kind === 'note') return event;
  if (event.kind === 'chord') return event.notes[0];
  return undefined;
}

/**
 * The tuplet endpoint marks on an event, whichever kind it is.
 *
 * `spanSourceNote` answers "where does a pitch-based span attach", which is
 * why it skips rests. A tuplet is not pitch-based: its group is a run of
 * beats and either end may be silent, so this reads the mark and the ratio
 * from a rest as well.
 */
function tupletMarksOf(
  event: MeasureEvent,
): { tupletStart?: boolean; tupletStop?: boolean; duration: Duration } | undefined {
  if (event.kind === 'note') return event;
  if (event.kind === 'rest') return event;
  const first = event.notes[0];
  if (first === undefined) return undefined;
  return { ...first, duration: event.duration };
}

/**
 * A slur whose start note was seen but whose stop note lies in a LATER
 * measure. Both endpoints are drawn together, in the measure that holds
 * the stop, because only then is the whole span's geometry known.
 */
interface SlurStart {
  readonly systemIndex: number;
  readonly measureNumber: number;
  /** The start notehead's own anchor, from which the curve's near end is derived. */
  readonly anchor: EventAnchor;
  /** Where the curve begins: just past the start notehead. */
  readonly x: number;
}

/** One slur curve between two x positions at one absolute y, its side and the notes it covers taken from `anchors`. */
function renderSlurCurve(
  anchors: readonly EventAnchor[],
  startX: number,
  endX: number,
  y: number,
  theme: RenderTheme,
): string {
  if (anchors.length < 2) return '';
  const side = slurSide(anchors.map((a) => a.direction));
  return renderSlur(computeSlurShape(startX, endX, y, side, theme.style), {
    color: theme.colorOf('slur'),
    midpointThickness: lineWidth(
      theme,
      'slurMiddle',
      'slurMidpointThickness',
      theme.style.slur.midWidth,
    ),
    endThickness: theme.style.slur.endWidth,
  });
}

/** What a slur needs from the measure being rendered that `RenderCtx` does not carry. */
interface SlurSpanContext {
  readonly measureNumber: number;
  readonly systemIndex: number;
  /** A system's own origin y; a fixed offset on another system is adjusted by the difference. */
  readonly systemYFor: (systemIndex: number) => number;
  /** Splits a span at every system break between two systems, drawing each piece. */
  readonly splitAcrossSystems: (
    startSystem: number,
    stopSystem: number,
    startX: number,
    endX: number,
    yFor: (systemIndex: number) => number,
    draw: (fromX: number, toX: number, y: number) => string,
  ) => string;
}

/**
 * Integration I: draws one voice's SPANS -- §9.16 slurs and §9.17 tuplets
 * -- after every event in that voice has been drawn and has contributed
 * its `EventAnchor`.
 *
 * A span is deliberately a second pass rather than something the
 * event-drawing loop does inline: both endpoints must already be placed
 * before either can be drawn, and a slur legitimately spans beamed notes,
 * chords and plain notes alike, which are three different drawing paths.
 * Collecting anchors once and resolving spans here is what lets all three
 * participate without each path knowing about spans at all.
 *
 * Scope, stated rather than implied: a TUPLET is still resolved only WITHIN
 * one voice of one measure -- one that crosses a barline is left undrawn
 * with a diagnostic. A SLUR, by contrast, may cross barlines: `pendingSlurs`
 * holds a start whose stop lies in a later measure, and this pass adds to it
 * as it sees starts and removes from it as it sees stops. A span that stays
 * within one system is drawn whole; one that also crosses a system break is
 * split at the break the way a tie is.
 */
function renderSpans(
  events: readonly MeasureEvent[],
  anchorByIndex: ReadonlyMap<number, EventAnchor>,
  beamedIndices: ReadonlySet<number>,
  pendingSlurs: Map<number, SlurStart>,
  /**
   * §9.20's `<wavy-line>` starts awaiting their stop, the same way
   * `pendingSlurs` carries a slur across barlines. A trill extension is a
   * span by nature -- it says "keep trilling" for as long as it is drawn --
   * so it is resolved by this pass rather than by the event loop.
   */
  pendingWavyLines: Map<number, SlurStart>,
  ctx: RenderCtx,
  slurCtx: SlurSpanContext,
  onDiagnostic: (code: string, message: string) => void,
): string {
  const parts: string[] = [];

  const spanAnchors = (startIdx: number, endIdx: number): EventAnchor[] => {
    const out: EventAnchor[] = [];
    for (let i = startIdx; i <= endIdx; i++) {
      const anchor = anchorByIndex.get(i);
      if (anchor !== undefined) out.push(anchor);
    }
    return out;
  };

  // ---- §9.16 slurs ----------------------------------------------------
  // Starts seen in THIS measure, awaiting their stop, with the event index
  // that began each so a within-measure span can collect the anchors
  // BETWEEN its two endpoints. A start whose stop never comes here is
  // carried into `pendingSlurs` for a later measure.
  const openSlurs = new Map<number, { readonly idx: number; readonly start: SlurStart }>();
  events.forEach((event, idx) => {
    const note = spanSourceNote(event);
    if (note === undefined) return;

    for (const number of note.slurStops ?? []) {
      const endAnchor = anchorByIndex.get(idx);
      // The stop note is not drawn on THIS staff (a multi-staff part's
      // voices carry events for every staff; the other staff's own pass
      // handles its own). Nothing to diagnose here.
      if (endAnchor === undefined) continue;
      const local = openSlurs.get(number);
      // A stop with no start in THIS measure may close a slur opened in an
      // earlier measure.
      const carried = local === undefined ? pendingSlurs.get(number) : undefined;
      if (local === undefined && carried === undefined) {
        onDiagnostic(
          'UNMATCHED_SLUR',
          `A <slur type="stop" number="${number}"> has no matching start in this measure and voice; the slur was not drawn.`,
        );
        continue;
      }
      const start = local !== undefined ? local.start : (carried as SlurStart);
      if (local !== undefined) openSlurs.delete(number);
      else pendingSlurs.delete(number);
      // §9.16: "a single-note span is nonsensical for a slur (2+ notes
      // required) and should be rejected rather than silently drawing
      // something." A within-measure span needs two notes; a carried span
      // already has its start note, so its stop is the second.
      const anchors = local !== undefined ? spanAnchors(local.idx, idx) : [start.anchor, endAnchor];
      if (anchors.length < 2) continue;
      const side = slurSide(anchors.map((a) => a.direction));
      const y =
        side === 'above'
          ? Math.min(...anchors.map((a) => a.topPosition)) - ctx.theme.style.spans.slurGap
          : Math.max(...anchors.map((a) => a.bottomPosition)) + ctx.theme.style.spans.slurGap;
      if (start.systemIndex === slurCtx.systemIndex) {
        parts.push(
          renderSlurCurve(anchors, start.x, endAnchor.x, ctx.measureBottomY + y, ctx.theme),
        );
      } else {
        // The slur runs off one system and back in on the next: draw the
        // outgoing piece to the start system's right edge, a whole-system
        // piece on every system between, and the incoming piece from the
        // stop system's left edge -- the same split a tie gets.
        const split = slurCtx.splitAcrossSystems(
          start.systemIndex,
          slurCtx.systemIndex,
          start.x,
          endAnchor.x,
          (s) =>
            ctx.measureBottomY +
            y +
            (slurCtx.systemYFor(s) - slurCtx.systemYFor(slurCtx.systemIndex)),
          (fromX, toX, segY) => renderSlurCurve(anchors, fromX, toX, segY, ctx.theme),
        );
        if (split !== '') parts.push(split);
      }
    }

    for (const number of note.slurStarts ?? []) {
      const startAnchor = anchorByIndex.get(idx);
      if (startAnchor === undefined) continue;
      openSlurs.set(number, {
        idx,
        start: {
          systemIndex: slurCtx.systemIndex,
          measureNumber: slurCtx.measureNumber,
          anchor: startAnchor,
          x: startAnchor.x + noteheadWidth(startAnchor.noteheadGlyph),
        },
      });
    }
  });
  // A start that never stopped in this measure continues in a later one.
  for (const [number, open] of openSlurs) pendingSlurs.set(number, open.start);

  // ---- §9.20 trill extensions (<wavy-line>) ---------------------------
  // Drawn at the trill mark's own height so the wave reads as the mark
  // continuing to the right, and as ONE zigzag for the whole span however
  // many measures it covers -- the same cross-barline carry a slur gets.
  const trillInk = glyphInkBoundsY(ornamentGlyphName('trill'));
  const wavyPosition =
    staffTopLineY(ctx.staffLines) -
    ctx.theme.style.ornament.inkGap -
    (trillInk.top + trillInk.bottom) / 2;
  const openWavy = new Map<number, { readonly idx: number; readonly start: SlurStart }>();
  const drawWavyPiece = (fromX: number, toX: number, y: number): string => {
    const shape = computeWavyLineShape(fromX, toX, y, ctx.theme.style);
    if (shape === undefined) return '';
    return renderWavyLine(shape, {
      color: ctx.theme.colorOf('mark'),
      thickness: ctx.theme.style.ornament.wavyLineWidth,
    });
  };
  events.forEach((event, idx) => {
    const note = spanSourceNote(event);
    if (note === undefined) return;

    for (const number of note.wavyLineStops ?? []) {
      const endAnchor = anchorByIndex.get(idx);
      // The stop note is drawn on another staff; that staff's own pass
      // resolves this span.
      if (endAnchor === undefined) continue;
      const local = openWavy.get(number);
      const carried = local === undefined ? pendingWavyLines.get(number) : undefined;
      if (local === undefined && carried === undefined) {
        onDiagnostic(
          'UNMATCHED_WAVY_LINE',
          `A <wavy-line type="stop" number="${number}"> has no matching start in this measure and voice; the trill extension was not drawn.`,
        );
        continue;
      }
      const start = local !== undefined ? local.start : (carried as SlurStart);
      if (local !== undefined) openWavy.delete(number);
      else pendingWavyLines.delete(number);
      if (start.systemIndex === slurCtx.systemIndex) {
        parts.push(drawWavyPiece(start.x, endAnchor.x, ctx.measureBottomY + wavyPosition));
      } else {
        parts.push(
          slurCtx.splitAcrossSystems(
            start.systemIndex,
            slurCtx.systemIndex,
            start.x,
            endAnchor.x,
            (s) =>
              ctx.measureBottomY +
              wavyPosition +
              (slurCtx.systemYFor(s) - slurCtx.systemYFor(slurCtx.systemIndex)),
            drawWavyPiece,
          ),
        );
      }
    }

    for (const number of note.wavyLineStarts ?? []) {
      const startAnchor = anchorByIndex.get(idx);
      if (startAnchor === undefined) continue;
      openWavy.set(number, {
        idx,
        start: {
          systemIndex: slurCtx.systemIndex,
          measureNumber: slurCtx.measureNumber,
          anchor: startAnchor,
          x: startAnchor.x,
        },
      });
    }
  });
  for (const [number, open] of openWavy) pendingWavyLines.set(number, open.start);

  // ---- §9.17 tuplets --------------------------------------------------
  // A tuplet is a grouping of BEATS, not of pitches: its first or last
  // member may perfectly well be a rest, so unlike a slur it reads the
  // endpoint marks from a rest too.
  let openTuplet: number | undefined;
  events.forEach((event, idx) => {
    const marks = tupletMarksOf(event);
    if (marks === undefined) return;

    if (marks.tupletStart === true) openTuplet = idx;

    if (marks.tupletStop !== true) return;
    const startIdx = openTuplet;
    openTuplet = undefined;
    if (startIdx === undefined) {
      onDiagnostic(
        'UNMATCHED_TUPLET',
        'A <tuplet type="stop"> has no matching start in this measure and voice; the tuplet mark was not drawn.',
      );
      return;
    }

    const anchors = spanAnchors(startIdx, idx);
    if (anchors.length < 2) return;

    const actualNotes = marks.duration.tuplet?.actualNotes;
    if (actualNotes === undefined) {
      onDiagnostic(
        'TUPLET_WITHOUT_RATIO',
        'A <tuplet> has no <time-modification> to take its number from; the tuplet mark was not drawn.',
      );
      return;
    }
    let digitGlyph: string;
    try {
      digitGlyph = tupletDigitGlyphName(actualNotes);
    } catch {
      // §9.17's own stated limitation: single-digit counts only.
      onDiagnostic(
        'TUPLET_NUMBER_UNSUPPORTED',
        `A ${actualNotes}-note tuplet needs multi-digit layout, which §9.17 does not implement; the tuplet mark was not drawn.`,
      );
      return;
    }

    // §9.17: the bracket is redundant when one beam already shows the
    // group's extent -- which is true only if EVERY member is beamed.
    const allMembersBeamed = (() => {
      for (let i = startIdx; i <= idx; i++) {
        if (anchorByIndex.get(i) === undefined) continue;
        if (!beamedIndices.has(i)) return false;
      }
      return true;
    })();

    const first = anchors[0];
    const last = anchors[anchors.length - 1];
    if (first === undefined || last === undefined) return;
    // §9.17's side rule is the OPPOSITE of a tie's or slur's: the
    // bracket/number sits on the STEM side. The group shares one stem
    // direction in practice; the first member's is used when it does not.
    const side = tupletSide(first.direction);
    // §9.17: the number's own glyph has to clear the thing it sits over,
    // and that is the BEAM on a beamed group, not the notehead. The gap
    // alone, measured from `topPosition`, left the digit sitting inside the
    // beam on every beamed triplet. The clearance is therefore taken from
    // the beam's own outer edge when there is one, and the digit's ascent
    // (its `bBoxNE[1]`, since `renderTupletNumber` draws from the BASELINE)
    // is added on top so the INK clears rather than the baseline.
    const digitGlyphInfo = getGlyph(digitGlyph);
    const digitAscent = digitGlyphInfo?.bBox?.bBoxNE[1] ?? 0;
    const digitDescent = digitGlyphInfo?.bBox?.bBoxSW[1] ?? 0;
    const beamThickness = lineWidth(ctx.theme, 'beam', 'beamThickness', ctx.theme.style.beam.width);
    /** The obstacle's outer edge on `side`, in staff positions. */
    const obstacleEdge = (a: EventAnchor): number => {
      if (a.beamPosition === undefined) {
        return side === 'above' ? a.topPosition : a.bottomPosition;
      }
      // A beam's ink spans half its thickness either side of its centre.
      return side === 'above'
        ? a.beamPosition - beamThickness / 2
        : a.beamPosition + beamThickness / 2;
    };
    // `renderTupletNumber` draws the digit from its BASELINE, so the ink
    // extends `digitAscent` above (smaller y) and `digitDescent` below
    // (larger y) that baseline. Clear the obstacle with the digit's INK,
    // then centre that ink on the bracket line -- which is where §9.17
    // puts the number, and why the line is broken around it.
    const inkHeight = digitAscent - digitDescent;
    const tupletGap = ctx.theme.style.spans.tupletGap;
    const edge =
      side === 'above'
        ? Math.min(...anchors.map(obstacleEdge)) - tupletGap
        : Math.max(...anchors.map(obstacleEdge)) + tupletGap;
    const inkCentre = side === 'above' ? edge - inkHeight / 2 : edge + inkHeight / 2;
    // `renderTupletNumber` takes the BASELINE, so shift from the ink centre
    // back to it by half the ink's own height.
    const y = inkCentre + (digitAscent + digitDescent) / 2;
    const absoluteY = ctx.measureBottomY + y;
    /** The bracket line runs through the digit's ink centre. */
    const bracketY = ctx.measureBottomY + inkCentre;

    // §9.17 draws the number ON the bracket line, so the line is broken
    // for it. The digit's own ink -- not its 1.22-space advance -- decides
    // where the break goes, and the ink is also what the number is centred
    // on, since a tuplet digit's ink starts 0.04 sp right of its origin.
    const digitInk = glyphInkBoundsX(digitGlyph);
    const numberCentreX = (first.x + last.x) / 2;
    const numberOriginX = numberCentreX - (digitInk.left + digitInk.right) / 2;
    const numberGap =
      tupletBracketNeeded(allMembersBeamed) && digitGlyphInfo !== undefined
        ? {
            startX: numberOriginX + digitInk.left - ctx.theme.style.spans.tupletNumberBracketGap,
            endX: numberOriginX + digitInk.right + ctx.theme.style.spans.tupletNumberBracketGap,
          }
        : undefined;

    if (tupletBracketNeeded(allMembersBeamed)) {
      parts.push(
        renderTupletBracket(computeTupletBracketShape(first.x, last.x, bracketY, side, numberGap), {
          thickness: lineWidth(
            ctx.theme,
            'tupletBracket',
            'tupletBracketThickness',
            ctx.theme.style.stroke.tupletBracket,
          ),
          color: ctx.theme.colorOf('tuplet'),
        }),
      );
    }
    parts.push(
      renderTupletNumber(digitGlyph, numberOriginX, absoluteY, {
        color: ctx.theme.colorOf('tuplet'),
        fontFamily: ctx.theme.musicFont,
        glyphSource: ctx.theme.glyphSource,
      }),
    );
  });
  if (openTuplet !== undefined) {
    onDiagnostic(
      'UNMATCHED_TUPLET',
      'A <tuplet> starts in this measure and voice but never stops in it; a tuplet crossing a barline is not drawn.',
    );
  }

  return parts.join('\n');
}

/**
 * The engine's main entry point: MusicXML text in, a complete SVG string
 * out.
 *
 * It began as Phase 21's deliberately naive vertical slice (fixed-width
 * measures via `layout/naive.ts`) -- PLAN.md §22 said that phase "exists
 * to be thrown away", and Stage 8 duly threw it away. Nothing here uses
 * `layout/naive.ts` any more: measure widths come from §14's real
 * spacing algorithm (Integration E), grand-staff distance from §15's
 * skyline (Integration F), and system/page placement from §16.1/§16.2
 * (Phase 45 and Integration L).
 *
 * Content handling grew the same way: every part renders with its own
 * clefs, line counts, brace and continuous barline (Integrations A/B);
 * tab frets (C); tempo marks (D/G); articulations and ornaments (H);
 * slurs and tuplets (I); dynamics and hairpins (J); multi-voice notehead
 * collisions (K).
 */
/**
 * Phase 55/§19.10: the text a single measure carries ABOVE its staves.
 *
 * Three separate facts because they stack in a fixed order and each has
 * its own size, so "there is text above this bar" is not enough to
 * reserve room with.
 */
interface MeasureTextNeeds {
  readonly chordSymbols: boolean;
  readonly rehearsalMarks: boolean;
  readonly words: boolean;
}

/**
 * The verse numbers a part's staff actually uses, ascending -- which is
 * also the row order a lyric block is drawn in (verse 1 nearest the
 * staff, verse 2 below it, ...).
 */
function lyricVerseNumbers(
  part: { readonly measures: readonly Measure[] },
  staffNumber: number,
): readonly number[] {
  const verses = new Set<number>();
  for (const measure of part.measures) {
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        if ((event.staff ?? 1) !== staffNumber) continue;
        const notes = event.kind === 'note' ? [event] : event.kind === 'chord' ? event.notes : [];
        for (const note of notes) {
          for (const syllable of note.lyrics ?? []) verses.add(syllable.number);
        }
      }
    }
  }
  return [...verses].sort((a, b) => a - b);
}

/**
 * How far below a staff's bottom line its lyric block reaches, in staff
 * spaces: the gap to verse 1's baseline, one row per further verse, and
 * the descenders of the last row.
 */
function lyricBandHeight(
  verseCount: number,
  gap: number,
  rowHeight: number,
  fontSize: number,
): number {
  if (verseCount <= 0) return 0;
  return gap + (verseCount - 1) * rowHeight + fontSize * 0.35;
}

/**
 * Phase 55: where the above-staff text rows sit, as offsets ABOVE the
 * staff's top line, plus how far the whole stack has to be pushed up to
 * clear the measure's own content.
 *
 * One calculation, used twice: the drawing pass reads the offsets, and
 * the layout pass reads `band` to reserve room for them. They cannot
 * disagree because there is only one of them.
 *
 * The offsets are FIXED per part, not per measure. A chord symbol that
 * jumped up and down with each bar's highest melody note would read as
 * badly engraved -- chord symbols belong on a line, the way a lyric row
 * does -- so the caller passes the part's own worst-case content extent
 * (`partNorthExtent`), and the stack sits still across the whole part.
 * The one thing that moves it is content that would otherwise collide.
 */
interface NorthTextRows {
  /** Baseline offset above the top line, when this measure has chord symbols. */
  readonly chordSymbolOffset: number | undefined;
  readonly wordsOffset: number | undefined;
  readonly rehearsalOffset: number | undefined;
  /** Total band above the top line, shift included -- what layout reserves. */
  readonly band: number;
  /** How far the stack was pushed up to clear content. */
  readonly shift: number;
}

function northTextRows(
  needs: MeasureTextNeeds,
  sizes: FontSizeConfig,
  textConfig: TextConfig,
  rehearsalHeight: number,
  northExtent: number,
  style: ResolvedStyle = ENGRAVING_STYLE,
): NorthTextRows {
  const textMarkGap = style.marks.textMarkGap;
  // No text, no band and no shift -- the caller's own `northExtent` is
  // not this function's business when there is nothing to place above it.
  if (!needs.chordSymbols && !needs.words && !needs.rehearsalMarks) {
    return {
      chordSymbolOffset: undefined,
      wordsOffset: undefined,
      rehearsalOffset: undefined,
      band: 0,
      shift: 0,
    };
  }
  let offset = 0;
  let chordSymbolOffset: number | undefined;
  let wordsOffset: number | undefined;
  let rehearsalOffset: number | undefined;
  if (needs.chordSymbols) {
    chordSymbolOffset = textConfig.chordSymbolGap;
    offset =
      chordSymbolOffset +
      sizes.chordSymbol * TEXT_ASCENT_PER_EM +
      style.marks.chordSymbolStackClearance;
  }
  if (needs.words) {
    wordsOffset = offset + textMarkGap;
    offset = wordsOffset + sizes.tempo * TEXT_ASCENT_PER_EM;
  }
  if (needs.rehearsalMarks) {
    rehearsalOffset = offset + textMarkGap;
    offset = rehearsalOffset + rehearsalHeight;
  }
  // The LOWEST row is the one that meets the music, so it is the one that
  // decides how far the stack moves. Everything above moves with it, so
  // the rows keep their own spacing.
  const lowest = chordSymbolOffset ?? wordsOffset ?? rehearsalOffset ?? 0;
  const shift = Math.max(0, northExtent + style.marks.chordSymbolStackClearance - lowest);
  return { chordSymbolOffset, wordsOffset, rehearsalOffset, band: offset + shift, shift };
}

/**
 * Phase 55: a staff's own extent, plus whatever text band hangs off it.
 *
 * `addToSkyline` takes the MORE EXTREME of two y values, so adding a
 * zero band is not a no-op on a north skyline (where "extreme" is the
 * smaller number) -- it would collapse a genuinely tall extent to zero.
 * Hence the guard: no band, no change.
 */
function withTextBand(skyline: Skyline, band: number): Skyline {
  if (!(band > 0)) return skyline;
  return addToSkyline(skyline, { xStart: 0, xEnd: 1, y: band });
}

/**
 * Phase 53/§18.1: render a score that has ALREADY been parsed.
 *
 * §18.1's own performance strategy says "the `Score` and layout result
 * are cached so resize/re-theme never re-parse", and until this phase
 * there was no way to honour it: `renderFromMusicXml` always parsed, so
 * every resize, every theme change and every scroll/page switch paid for
 * the XML again. Parsing is by far the most expensive step (measured on
 * a 100-measure score in Chromium: 35.8ms of a 46.9ms total), so a host
 * driving an interactive resize was spending three quarters of its
 * budget re-deriving a `Score` it already had.
 *
 * Hold the `parseMusicXml` result, call this as often as you like.
 * `renderFromMusicXml` is exactly `parseMusicXml` + this, so nothing
 * about the one-shot path changes.
 */
function octaveShiftSpans(
  events: readonly OctaveShiftEvent[],
): readonly { start: OctaveShiftEvent; stop: OctaveShiftEvent }[] {
  const open = new Map<string, OctaveShiftEvent>();
  const spans: { start: OctaveShiftEvent; stop: OctaveShiftEvent }[] = [];
  for (const event of events) {
    const key = `${event.staff}:${event.number}`;
    if (event.type === 'stop') {
      const start = open.get(key);
      if (start) {
        spans.push({ start, stop: event });
        open.delete(key);
      }
    } else if (event.type === 'up' || event.type === 'down') open.set(key, event);
  }
  return spans;
}
export function renderParsedMusicXml(
  parsed: ParseResult,
  options?: RenderParsedMusicXmlOptions,
): RenderFromMusicXmlResult {
  const {
    score: parsedScore,
    attributes,
    attributeChanges,
    diagnostics: parseDiagnostics,
    tempoMarks,
    midiInstrumentsByPart: midiInstrumentsByPartMap,
    midiInstrumentInfoByPart: midiInstrumentInfoByPartMap,
    directions,
    octaveShifts,
    harmonies,
    prints,
    defaults: fileDefaults,
  } = parsed;
  const diagnostics: Diagnostic[] = [...parseDiagnostics];
  // W.12.2: a glyph the artwork does not carry is reported here, once per
  // mark, instead of being substituted. The reporter lives for this render
  // only and is replaced by the next one.
  const missingGlyphs = new Set<string>();
  setMissingGlyphReporter((name, what) => {
    const key = `${what}\u0000${name}`;
    if (missingGlyphs.has(key)) return;
    missingGlyphs.add(key);
    diagnostics.push(
      diagnostic(
        'warning',
        'GLYPH_NOT_DRAWN',
        `No artwork for ${what} "${name}" yet. Nothing was drawn in its place.`,
      ),
    );
  });
  const { config, diagnostics: configDiagnostics } = resolveConfigWithDiagnostics(options?.config);
  for (const d of configDiagnostics) {
    diagnostics.push(diagnostic(d.severity, d.code, `${d.message} (${d.path})`));
  }
  // §8/§16.3: every glyph's bBox, anchor and advance comes from ONE font's
  // metrics -- the bundled Bravura table unless the host registered the
  // font it asked for. Two ways that can fall short, and neither is
  // silent:
  //
  //  - the font has no registered metrics at all, so the drawing keeps
  //    Bravura's geometry and the file says so (MUSIC_FONT_METRICS);
  //  - the font has metrics, but they were assembled by ASSUMING
  //    Bravura compatibility rather than measured from the font, so the
  //    geometry may be right and may not (MUSIC_FONT_METRICS_UNVERIFIED).
  //
  // A font whose provider says `verified: true` draws with its own numbers
  // and earns no diagnostic -- the evidence is the point.
  resetMusicFontMetrics();
  const bundledFont = getFontInfo().name;
  const requestedFont = config.fonts.musicFont;
  const metrics = selectMusicFontMetrics(requestedFont);
  if (metrics === undefined) {
    diagnostics.push(
      diagnostic(
        'warning',
        'MUSIC_FONT_METRICS',
        `fonts.musicFont is "${requestedFont}", but no metrics are registered for it, so glyph ` +
          `geometry is measured from the bundled ${bundledFont} metrics. Register the font's ` +
          `metrics (registerMusicFontMetrics) or use a font whose metrics are already known; ` +
          `otherwise its glyphs will be drawn against the wrong anchors.`,
      ),
    );
  } else if (!metrics.verified) {
    diagnostics.push(
      diagnostic(
        'warning',
        'MUSIC_FONT_METRICS_UNVERIFIED',
        `fonts.musicFont is "${requestedFont}", whose registered metrics are unverified: they ` +
          `describe a font assumed to share ${bundledFont}'s geometry rather than one measured ` +
          `from "${requestedFont}" itself. Check the glyph anchors against the real font before ` +
          `trusting this output.`,
      ),
    );
  }
  const score =
    config.drums.closedHiHatPulse === 'quarter-to-eighths'
      ? expandClosedHiHatQuarterNotesToEighthPulse(
          parsedScore,
          attributes,
          midiInstrumentsByPartMap,
        )
      : parsedScore;
  /**
   * The tempo marks that are DRAWN, which is not always the ones the
   * file carries.
   *
   * `tempoMarks` itself stays whole and goes to `computePlaybackData`:
   * hiding the mark must not change when a note sounds. This is the
   * list the layout reserves room for and the renderer draws, so the
   * two can never disagree about whether there is a mark there.
   */
  const drawnTempoMarks = config.tempoMarks.display === 'off' ? [] : tempoMarks;
  // Phase 50/§8: one resolution of every user-facing drawing value, passed
  // down on RenderCtx. Everything below reads `theme`, never a constant.
  const theme = buildTheme(
    config,
    fileDefaults,
    options?.mappingRegistry ?? DEFAULT_MAPPING_REGISTRY,
  );

  // ---- Phase 55/§19.10: the text layer's own bookkeeping ---------------
  //
  // All of it is computed BEFORE layout, because layout's vertical
  // reservations depend on it. A lyric row discovered only while drawing
  // would already have been given no room and would print over the next
  // system -- which is exactly why §9.22 refused to draw floating
  // hyphens with no words: a half-drawn row is worse than none.
  const measureTextKey = (partId: string, measureNumber: number): string =>
    `${partId}:${measureNumber}`;
  const textNeedsByMeasure = new Map<string, MeasureTextNeeds>();
  {
    const mark = (
      partId: string,
      measureNumber: number,
      update: Partial<MeasureTextNeeds>,
    ): void => {
      const key = measureTextKey(partId, measureNumber);
      const existing = textNeedsByMeasure.get(key) ?? {
        chordSymbols: false,
        rehearsalMarks: false,
        words: false,
      };
      textNeedsByMeasure.set(key, { ...existing, ...update });
    };
    if (config.text.chordSymbolsDisplay === 'on') {
      for (const harmony of harmonies) {
        mark(harmony.partId, harmony.measureNumber, { chordSymbols: true });
      }
    }
    for (const direction of directions) {
      if (direction.rehearsals.length > 0 && config.text.rehearsalMarksDisplay === 'on') {
        mark(direction.partId, direction.measureNumber, { rehearsalMarks: true });
      }
      if (direction.words.length > 0 && config.text.wordsDisplay === 'on') {
        mark(direction.partId, direction.measureNumber, { words: true });
      }
    }
  }
  const NO_TEXT_NEEDS: MeasureTextNeeds = {
    chordSymbols: false,
    rehearsalMarks: false,
    words: false,
  };
  const textNeedsAt = (partId: string, measureNumber: number): MeasureTextNeeds =>
    textNeedsByMeasure.get(measureTextKey(partId, measureNumber)) ?? NO_TEXT_NEEDS;

  /** The verse numbers each (part, staff) uses, cached: the same scan runs for layout and for drawing. */
  const lyricVersesByStaff = new Map<string, readonly number[]>();
  const lyricVersesFor = (partId: string, staffNumber: number): readonly number[] => {
    if (config.text.lyricsDisplay === 'off') return [];
    const key = `${partId}:${staffNumber}`;
    const cached = lyricVersesByStaff.get(key);
    if (cached !== undefined) return cached;
    const part = score.parts.find((p) => p.id === partId);
    const verses = part === undefined ? [] : lyricVerseNumbers(part, staffNumber);
    lyricVersesByStaff.set(key, verses);
    return verses;
  };

  /** How far below one staff its lyric block reaches. */
  const southTextBand = (partIndex: number, staffNumber: number): number => {
    const part = score.parts[partIndex];
    if (part === undefined) return 0;
    return lyricBandHeight(
      lyricVersesFor(part.id, staffNumber).length,
      config.text.lyricGap,
      config.text.lyricRowHeight,
      theme.sizes.lyric,
    );
  };

  /** The tallest rehearsal-mark frame in one measure, which is what the stack has to clear. */
  const rehearsalHeightFor = (partId: string, measureNumber: number): number => {
    let height = 0;
    for (const direction of directions) {
      if (direction.partId !== partId || direction.measureNumber !== measureNumber) continue;
      for (const text of direction.rehearsals) {
        height = Math.max(height, computeRehearsalMarkBox(text, theme.sizes.tempo).height);
      }
    }
    return height;
  };

  /**
   * The part's own worst-case northward reach above staff 1, stems and
   * beams included -- the SAME over-estimate `measureNorthExtent` already
   * makes for tempo marks, but taken across the whole part so the text
   * stack cannot move from bar to bar.
   *
   * Memoized, and only ever called for a part that actually carries text,
   * so a score with no chord symbols or directions never pays for it.
   */
  const partNorthExtentCache = new Map<number, number>();
  const partNorthExtent = (partIndex: number): number => {
    const cached = partNorthExtentCache.get(partIndex);
    if (cached !== undefined) return cached;
    const part = score.parts[partIndex];
    if (part === undefined) return 0;
    let extent = 0;
    for (const measure of part.measures) {
      const attrsOfMeasure = attributesByPartAndMeasure.get(`${part.id}:${measure.number}`);
      const timeline = attributeChangesByPartAndMeasure.get(`${part.id}:${measure.number}`) ?? [];
      extent = Math.max(
        extent,
        measureNorthExtent(measure, 1, (tick) => {
          const state = attributeStateAt(timeline, tick);
          const spec = state !== undefined ? clefSpecAt(state, 1) : undefined;
          const { clefDef } = mapClef(
            spec?.sign ?? attrsOfMeasure?.clefSign ?? 'G',
            spec?.line ?? attrsOfMeasure?.clefLine,
          );
          return {
            clefDef,
            measureBottomY: 0,
            staffLines: staffLinesFor(
              1,
              state?.staffLinesByStaff,
              attrsOfMeasure?.staffLinesByStaff,
            ),
            midiInstrumentsByPart: midiInstrumentsByPartMap.get(part.id),
            theme,
            ...(part.name !== undefined ? { instrumentName: part.name } : {}),
          };
        }),
      );
    }
    partNorthExtentCache.set(partIndex, extent);
    return extent;
  };

  /**
   * How far above one staff its chord symbols / `<words>` / rehearsal
   * marks reach. Only staff 1 carries them: a `<harmony>` is parsed
   * without a staff number (MusicXML's optional `staff` attribute on it
   * is not read), and a `<words>` direction's own `staff` is honoured
   * where it is drawn, but chord symbols and rehearsal marks belong
   * above the top staff of the system in every score this engine has
   * been tested on.
   */
  const northTextBandFor = (partIndex: number, staffNumber: number): number => {
    if (staffNumber !== 1) return 0;
    const part = score.parts[partIndex];
    if (part === undefined) return 0;
    let band = 0;
    if (octaveShifts.some((shift) => shift.partId === part.id && shift.staff === 1)) band = 4.2;
    for (const measure of part.measures) {
      band = Math.max(
        band,
        northTextRows(
          textNeedsAt(part.id, measure.number),
          theme.sizes,
          config.text,
          rehearsalHeightFor(part.id, measure.number),
          partNorthExtent(partIndex),
          theme.style,
        ).band,
      );
    }
    return band;
  };
  // Collect lookup warnings once per score event instead of in the shared
  // resolver, which is called by layout and drawing. This also gives each
  // warning its source measure even when layout performs the first lookup.
  // Part E: the warning itself comes from the mapping layer, so the rule
  // lives with the profile that applies it rather than being restated here.
  for (const part of score.parts) {
    const midiInstrumentsByPart = midiInstrumentsByPartMap.get(part.id);
    for (const measure of part.measures) {
      for (const voice of measure.voices) {
        for (const event of voice.events) {
          const notes = event.kind === 'note' ? [event] : event.kind === 'chord' ? event.notes : [];
          for (const note of notes) {
            if (note.pitch.kind !== 'unpitched' || note.instrumentId === undefined) continue;
            const gmNote = midiInstrumentsByPart?.get(note.instrumentId);
            if (gmNote === undefined) continue;
            for (const d of drumLookupDiagnostics(gmNote, theme.drumMap)) {
              diagnostics.push(
                diagnostic(d.severity, d.code, d.message, {
                  partId: part.id,
                  measureNumber: measure.number,
                }),
              );
            }
          }
        }
      }
    }
  }
  /** Phase 51/§18.3: the absolute y of every staff bottom line drawn, for the skyline overlay. */
  const staffBottomYs = new Set<number>();
  /** The absolute y of every staff's TOP line drawn, so `fitSystemHeight` can trim to the staff's real top whatever its line count. */
  const staffTopYs = new Set<number>();
  /** Whether this render has already said that a tab mask cannot work on a transparent background. */
  let reportedTransparentTabMask = false;
  /**
   * §14.3's justification fills a system to a KNOWN width. Scroll mode
   * (§16.1) has no such width -- its single system is as wide as the
   * music -- so it never justifies, which is why the scroll path keeps
   * SPACING_CONFIG's own `justify: false`. Page mode does have one
   * (`usableWidth`), so it takes the config's value, whose default is
   * true. This is the semantics, not a workaround: the same score in the
   * two modes is genuinely laid out differently.
   */
  const pageSpacingConfig = config.spacing;

  if (score.parts.length === 0) {
    const doc = createSvgDocument(
      {
        viewBoxWidth: MEASURE_WIDTH,
        viewBoxHeight: SYSTEM_HEIGHT,
        pxPerStaffSpace: config.layout.pxPerStaffSpace,
        backgroundColor: theme.background,
      },
      [],
    );
    return {
      svg: doc,
      diagnostics,
      playback: computePlaybackData({
        score,
        measureNumbersInOrder: [],
        measureTicksByNumber: new Map(),
        timeSignatureByMeasure: new Map(),
        tempoMarks: [],
        measureLayoutsByNumber: new Map(),
        placementByMeasureNumber: new Map(),
        measureHeaderAllowance: MEASURE_HEADER_ALLOWANCE,
      }),
    };
  }

  /**
   * Integration L: ONE horizontal timeline for the whole score.
   *
   * This used to be computed per part, which meant a part whose measure 1
   * held eight eighth notes made that measure wide while another part's
   * whole-note measure 1 stayed narrow -- so the two parts' barlines
   * landed at completely different x positions and nothing lined up
   * vertically. §14's spacing is one shared axis for the whole SYSTEM,
   * and §9.18 says in as many words that a system shares "the same
   * horizontal measure positions ... down the system". Computing it once
   * here, from every part's voices combined, is what makes that true.
   */
  const measureNumbersInOrder: number[] = [];
  /** `partId:measureNumber` -> that part's own Measure, so the loops below never re-scan a part's measure array. */
  const measureByPartAndNumber = new Map<string, Measure>();
  {
    const seen = new Set<number>();
    for (const part of score.parts) {
      for (const m of part.measures) {
        measureByPartAndNumber.set(`${part.id}:${m.number}`, m);
        if (seen.has(m.number)) continue;
        seen.add(m.number);
        measureNumbersInOrder.push(m.number);
      }
    }
  }
  /**
   * The same index for the attributes side-table. Both exist because the
   * score-wide layout below, and the render loop after it, each look a
   * (part, measure) pair up once per measure -- with a linear `.find()`
   * that made the whole render quadratic in measure count on a large
   * score, well before §18.1's own budget would have allowed it.
   */
  const attributeChangesByPartAndMeasure = new Map<string, PositionedAttributeChange[]>();
  for (const change of attributeChanges) {
    const key = `${change.partId}:${change.measureNumber}`;
    const timeline = attributeChangesByPartAndMeasure.get(key);
    if (timeline === undefined) attributeChangesByPartAndMeasure.set(key, [change]);
    else timeline.push(change);
  }
  for (const [key, timeline] of attributeChangesByPartAndMeasure) {
    timeline.sort((a, b) => a.tick - b.tick);
    const normalized: PositionedAttributeChange[] = [];
    for (const change of timeline) {
      const previous = normalized[normalized.length - 1];
      if (previous?.tick === change.tick) normalized[normalized.length - 1] = change;
      else normalized.push(change);
    }
    attributeChangesByPartAndMeasure.set(key, normalized);
  }
  const attributeTransitionsByPartAndMeasure = new Map<
    string,
    readonly PositionedAttributeTransition[]
  >();
  for (const [key, timeline] of attributeChangesByPartAndMeasure) {
    attributeTransitionsByPartAndMeasure.set(key, positionedAttributeTransitions(timeline));
  }
  const attributeTransitionsByMeasure = new Map<number, PositionedAttributeTransition[]>();
  for (const transitions of attributeTransitionsByPartAndMeasure.values()) {
    for (const transition of transitions) {
      const list = attributeTransitionsByMeasure.get(transition.measureNumber);
      if (list === undefined)
        attributeTransitionsByMeasure.set(transition.measureNumber, [transition]);
      else list.push(transition);
    }
  }
  const attributesByPartAndMeasure = new Map<string, MeasureAttributes>();
  for (const a of attributes) {
    const key = `${a.partId}:${a.measureNumber}`;
    const startState = attributeStateAt(attributeChangesByPartAndMeasure.get(key) ?? [], 0);
    attributesByPartAndMeasure.set(
      key,
      startState !== undefined ? attributesAtMeasureStart(a, startState) : a,
    );
  }
  /**
   * MusicXML `<transpose>` semitones per measure, for playback only --
   * §10.5's "what must be added to a written pitch to get a sounding
   * pitch". The notation is DRAWN from the written pitch the file
   * carries; only the MIDI numbers a host plays are moved, so a Bb
   * clarinet part sounds a whole tone below what it reads. Sparse: a
   * measure whose part does not transpose has no entry, so a score with
   * no `<transpose>` at all produces an empty map and every downstream
   * lookup falls back to 0.
   */
  const transposeSemitonesByPartAndMeasure = new Map<string, number>();
  for (const [key, a] of attributesByPartAndMeasure) {
    if (a.transpose.semitones !== 0)
      transposeSemitonesByPartAndMeasure.set(key, a.transpose.semitones);
  }
  /** The first `<attributes>` of a part, for the score-wide passes that need a part's starting state. */
  const firstAttributesByPart = new Map<string, MeasureAttributes>();
  for (const a of attributesByPartAndMeasure.values()) {
    if (!firstAttributesByPart.has(a.partId)) firstAttributesByPart.set(a.partId, a);
  }

  const measureLayoutsByNumber = new Map<
    number,
    {
      readonly width: number;
      readonly positionsByTick: ReadonlyMap<number, number>;
      /** Seeded with the floor below, then replaced with each measure's REAL header width once system placement is known (see `resolveHeaderWidths`). */
      readonly headerWidth: number;
      readonly idealSpan: number;
    }
  >();
  const measureTicksByNumber = new Map<number, number>();
  /** Phase 48/§17.1: each measure's own time signature, from the SAME part whose ticks won the "longest wins" comparison just below -- what `computePlaybackData` needs for §17.2's beat-position math. */
  const timeSignatureByMeasure = new Map<
    number,
    { readonly numerator: number; readonly denominator: number }
  >();
  const BARLINE_METRICS = barlineMetricsFor(theme);

  /**
   * How much of `measureNumber`'s own left edge the barline drawn there
   * occupies.
   *
   * Integration Q: that barline is ONE physical line at the boundary the
   * two measures share, and either side may declare it -- a repeat-begin
   * is normally written as `location="left"` on the measure it opens.
   * Whoever declares it, it is drawn starting AT the boundary and
   * extending right, so it is this measure's space that it takes.
   */
  /**
   * The same width, maximised over every part -- what the HEADER
   * reserves, and therefore what the clef/key/time drawn inside it must
   * start after.
   *
   * Maximised rather than per-part because all parts share one
   * horizontal timeline (Integration L): if one part declares the
   * repeat barline and another does not, both parts' clefs still have
   * to line up, and they line up at the wider of the two.
   */
  const openingBarlineAllowance = (measureNumber: number): number => {
    let widest = 0;
    for (const part of score.parts) {
      widest = Math.max(widest, openingBarlineWidthForPart(part.id, measureNumber));
    }
    return widest;
  };

  const openingBarlineWidthForPart = (partId: string, measureNumber: number): number => {
    const here = attributesByPartAndMeasure.get(`${partId}:${measureNumber}`);
    const previous = attributesByPartAndMeasure.get(`${partId}:${measureNumber - 1}`);
    const style = here?.leftBarlineStyle ?? previous?.barlineStyle;
    const direction = here?.leftRepeatDirection ?? previous?.repeatDirection;
    if (style === undefined && direction === undefined) return 0;
    return computeBarlineGeometry(mapBarline(style, direction), BARLINE_METRICS).width;
  };

  /**
   * Every measure's repeat and volta marks, in written order, resolved
   * from BOTH sides of each shared barline -- what `playback/repeats.ts`
   * unfolds into the order the score is actually played.
   *
   * Read from the first part that says anything about a given barline.
   * A repeat is a property of the SCORE, not of one instrument: parts
   * must agree, and where a file only marks the repeat on one staff
   * (common enough in drum charts, where the repeat is written once on
   * the top part) taking the first part that has it is the only reading
   * that plays the piece as written.
   */
  let repeatMeasureSpecsCache: readonly RepeatMeasureSpec[] | undefined;
  const repeatMeasureSpecs = (): readonly RepeatMeasureSpec[] => {
    if (repeatMeasureSpecsCache !== undefined) return repeatMeasureSpecsCache;
    const attrsFor = (measureNumber: number) => {
      for (const part of score.parts) {
        const attrs = attributesByPartAndMeasure.get(`${part.id}:${measureNumber}`);
        if (attrs !== undefined) return attrs;
      }
      return undefined;
    };
    /** The first part that declares anything at all about this measure's edges. */
    const edgeFor = (measureNumber: number) => {
      for (const part of score.parts) {
        const attrs = attributesByPartAndMeasure.get(`${part.id}:${measureNumber}`);
        if (attrs === undefined) continue;
        if (
          attrs.repeatDirection !== undefined ||
          attrs.leftRepeatDirection !== undefined ||
          attrs.endingNumbers !== undefined ||
          attrs.leftEndingNumbers !== undefined
        ) {
          return attrs;
        }
      }
      return attrsFor(measureNumber);
    };

    repeatMeasureSpecsCache = measureNumbersInOrder.map((measureNumber, index) => {
      const here = edgeFor(measureNumber);
      const previousNumber = measureNumbersInOrder[index - 1];
      const nextNumber = measureNumbersInOrder[index + 1];
      const previous = previousNumber !== undefined ? edgeFor(previousNumber) : undefined;
      const next = nextNumber !== undefined ? edgeFor(nextNumber) : undefined;

      const repeatStart =
        here?.leftRepeatDirection === 'forward' || previous?.repeatDirection === 'forward';
      const endsRepeat =
        here?.repeatDirection === 'backward' || next?.leftRepeatDirection === 'backward';
      const declaredTimes =
        (here?.repeatDirection === 'backward' ? here.repeatTimes : undefined) ??
        (next?.leftRepeatDirection === 'backward' ? next.leftRepeatTimes : undefined);

      // An <ending type="start"> normally rides this measure's LEFT
      // barline; a file that writes it on the PREVIOUS measure's right
      // barline means the same thing, one measure earlier in the
      // document but at the same physical line.
      const endingStart =
        (here?.leftEndingType !== 'stop' && here?.leftEndingType !== 'discontinue'
          ? here?.leftEndingNumbers
          : undefined) ?? (previous?.endingType === 'start' ? previous.endingNumbers : undefined);
      const endingStop =
        here?.endingType === 'stop' ||
        here?.endingType === 'discontinue' ||
        next?.leftEndingType === 'stop' ||
        next?.leftEndingType === 'discontinue';
      const endingDiscontinue =
        here?.endingType === 'discontinue' || next?.leftEndingType === 'discontinue';

      return {
        measureNumber,
        ticks: measureTicksByNumber.get(measureNumber) ?? TICKS_PER_QUARTER * 4,
        repeatStart,
        ...(endsRepeat ? { repeatEndTimes: declaredTimes ?? DEFAULT_REPEAT_TIMES } : {}),
        ...(endingStart !== undefined ? { endingStart } : {}),
        endingStop,
        ...(endingDiscontinue ? { endingDiscontinue: true } : {}),
      };
    });
    return repeatMeasureSpecsCache;
  };

  /**
   * How wide a measure's HEADER is -- the clef, key signature and time
   * signature it actually draws -- by the same rules the draw loop uses,
   * maximised over every part and staff because all parts share ONE
   * horizontal timeline (Integration L).
   *
   * It is not a constant, and `MEASURE_HEADER_ALLOWANCE` being one was
   * two separate bugs. A measure with a FOUR-SHARP key signature needs
   * 10.5 and got 6.0, so the tempo mark and the playback cursor landed
   * inside the header. A measure that restates NOTHING needs 0.5 and
   * also got 6.0, so every barline in the score was followed by five
   * staff spaces of empty air -- visible on this project's own drum
   * file, and the thing that made it look wrong.
   *
   * `isSystemStart` is a parameter rather than a lookup because it is
   * needed BOTH before layout (to give each measure a width that fits
   * its own header) and after it (to record the final, exact width for
   * `positionToX`). Before layout the real answer does not exist yet --
   * which measures start a system is what layout decides -- so the
   * caller predicts it from the score's own `<print>` breaks, and the
   * post-layout pass corrects it.
   */
  const headerWidths = (isSystemStart: (measureNumber: number) => boolean): Map<number, number> => {
    const widthByMeasure = new Map<number, number>();
    for (const part of score.parts) {
      let previousAttrs: MeasureAttributes | undefined;
      part.measures.forEach((measure, measureIndex) => {
        const attrs = attributesByPartAndMeasure.get(`${part.id}:${measure.number}`);
        if (attrs === undefined) return;
        const systemStart = isSystemStart(measure.number);
        const { clefChanged, keyChanged, timeChanged } = headerChangesBetween(previousAttrs, attrs);

        // Per staff, because `takesKeySignature` differs between them --
        // a guitar part's tab staff draws no key signature while its
        // notation staff does, and the WIDER one governs the timeline.
        const staffNumbers = Array.from({ length: Math.max(1, attrs.staves) }, (_, n) => n + 1);
        for (const staffNumber of staffNumbers) {
          const staffClef = attrs.clefsByStaff[staffNumber] ?? attrs.clefsByStaff[1];
          const { clefDef, keySigClefName } = mapClef(
            staffClef?.sign ?? attrs.clefSign,
            staffClef?.line ?? attrs.clefLine,
          );
          const drawsKeySignature =
            (systemStart || keyChanged) && attrs.fifths !== 0 && clefDef.takesKeySignature;
          let keyAccidentalCount = 0;
          if (drawsKeySignature) {
            try {
              keyAccidentalCount = keySignatureAccidentals(attrs.fifths, keySigClefName).length;
            } catch {
              // An unsupported clef draws no key signature at all, so it
              // costs no width either. The drawing pass reports it; this
              // pass only decides how much room to leave.
              keyAccidentalCount = 0;
            }
          }
          // The SAME sum the drawing pass runs, from `layout/header.ts` --
          // including the room a barline at this measure's LEFT edge takes,
          // since it extends RIGHT into the measure and a repeat-begin
          // (heavy line, thin line, two dots) is nearly two spaces wide.
          const header = computeSystemHeader(
            {
              openingBarlineWidth: openingBarlineAllowance(measure.number),
              drawsClef: systemStart || clefChanged,
              drawsKeySignature: drawsKeySignature && keyAccidentalCount > 0,
              keyAccidentalCount,
              drawsTimeSignature: measureIndex === 0 || timeChanged,
            },
            theme.style,
          );
          widthByMeasure.set(
            measure.number,
            Math.max(widthByMeasure.get(measure.number) ?? 0, header.width),
          );
        }
        previousAttrs = attrs;
      });
    }
    return widthByMeasure;
  };

  /** Rewrites every measure layout's `headerWidth` from a (now known) isSystemStart. */
  const applyHeaderWidths = (isSystemStart: (measureNumber: number) => boolean): void => {
    const widthByMeasure = headerWidths(isSystemStart);
    for (const [measureNumber, layout] of measureLayoutsByNumber) {
      measureLayoutsByNumber.set(measureNumber, {
        ...layout,
        headerWidth: widthByMeasure.get(measureNumber) ?? MEASURE_LEADING_PAD,
      });
    }
  };

  /**
   * The pre-layout prediction. A measure starts a system if it is the
   * score's first, or if the file itself asked for a break there
   * (`<print new-system>`/`new-page`). Page mode can break elsewhere
   * too, and those measures end up slightly narrow -- the draw loop's
   * own `Math.max(noteAreaXOf(...), cursorX)` still places their notes
   * correctly, and `applyHeaderWidths` below records the exact width, so
   * nothing DRIFTS; the measure is only a little tight.
   */
  const predictedSystemStarts = new Set<number>();
  {
    const first = measureNumbersInOrder[0];
    if (first !== undefined) predictedSystemStarts.add(first);
    for (const pr of prints) {
      if (pr.newSystem || pr.newPage) predictedSystemStarts.add(pr.measureNumber);
    }
  }
  const predictedHeaderWidths = headerWidths((n) => predictedSystemStarts.has(n));

  /**
   * This measure's parts, in the shape `drawnAccidentalTicks` needs:
   * each part's own measure, its own key signature, and which of its
   * staves place notes by pitch at all.
   */
  const accidentalParts = (
    measureNumber: number,
  ): readonly {
    readonly measure: Measure;
    readonly fifths: number;
    readonly stateAtTick: (tick: number) => PositionedAttributeChange;
    readonly isPitched: (staffNumber: number, tick: number) => boolean;
  }[] => {
    const out = [];
    for (const part of score.parts) {
      const m = measureByPartAndNumber.get(`${part.id}:${measureNumber}`);
      const attrs = attributesByPartAndMeasure.get(`${part.id}:${measureNumber}`);
      if (m === undefined || attrs === undefined) continue;
      const timeline = attributeChangesByPartAndMeasure.get(`${part.id}:${measureNumber}`) ?? [];
      const stateAtTick = (tick: number): PositionedAttributeChange =>
        attributeStateAt(timeline, tick) ?? {
          partId: part.id,
          measureNumber,
          tick: 0,
          divisions: attrs.divisions,
          fifths: attrs.fifths,
          ...(attrs.mode !== undefined ? { mode: attrs.mode } : {}),
          timeNumerator: attrs.timeNumerator,
          timeDenominator: attrs.timeDenominator,
          ...(attrs.timeNumeratorDisplay !== undefined
            ? { timeNumeratorDisplay: attrs.timeNumeratorDisplay }
            : {}),
          ...(attrs.timeSymbol !== undefined ? { timeSymbol: attrs.timeSymbol } : {}),
          clefSign: attrs.clefSign,
          ...(attrs.clefLine !== undefined ? { clefLine: attrs.clefLine } : {}),
          staves: attrs.staves,
          clefsByStaff: attrs.clefsByStaff,
          staffLinesByStaff: attrs.staffLinesByStaff,
          transpose: attrs.transpose,
        };
      out.push({
        measure: m,
        fifths: attrs.fifths,
        stateAtTick,
        isPitched: (staffNumber: number, tick: number): boolean => {
          const state = stateAtTick(tick);
          const spec = clefSpecAt(state, staffNumber);
          const { clefDef } = mapClef(spec.sign, spec.line);
          return clefDef.positionsByPitch === true;
        },
      });
    }
    return out;
  };

  for (const measureNumber of measureNumbersInOrder) {
    const combinedVoices = [];
    let nominalTicks: number | undefined;
    for (const part of score.parts) {
      const m = measureByPartAndNumber.get(`${part.id}:${measureNumber}`);
      if (m === undefined) continue;
      combinedVoices.push(...m.voices);
      const attrs = attributesByPartAndMeasure.get(`${part.id}:${measureNumber}`);
      if (attrs === undefined) continue;
      const ticks = attrs.timeNumerator * (4 / attrs.timeDenominator) * TICKS_PER_QUARTER;
      // Parts SHOULD agree on the meter; if a file disagrees, the longest
      // wins so no part's last note falls outside the measure.
      if (nominalTicks === undefined || ticks > nominalTicks) {
        nominalTicks = ticks;
        timeSignatureByMeasure.set(measureNumber, {
          numerator: attrs.timeNumerator,
          denominator: attrs.timeDenominator,
        });
      }
    }
    // A measure's REAL length, not the meter's: a pickup is shorter than
    // its 4/4, a measure a file wrote one beat too long is longer. Taken
    // from what was actually written (the furthest any voice reaches) so
    // the playback timeline, the measure's own drawn width and the
    // playhead's interpolation all agree with the notes on the page. An
    // empty measure has no content to measure, so the meter stands.
    const contentTicks = combinedVoices.reduce(
      (max, voice) => Math.max(max, totalTicks(voice.events)),
      0,
    );
    const measureTicks = contentTicks > 0 ? contentTicks : (nominalTicks ?? TICKS_PER_QUARTER * 4);
    const headerWidth = predictedHeaderWidths.get(measureNumber) ?? MEASURE_LEADING_PAD;
    const layout = computeMeasureLayout(
      makeMeasure(measureNumber, combinedVoices),
      measureTicks,
      drawnTempoMarks.filter((tm) => tm.measureNumber === measureNumber),
      headerWidth,
      config.spacing,
      config.fonts.sizes.tempo,
      drawnAccidentalTicks(accidentalParts(measureNumber)),
      attributeTransitionsByMeasure.get(measureNumber) ?? [],
      config.style,
      fileDefaults,
    );
    measureLayoutsByNumber.set(measureNumber, { ...layout, headerWidth });
    measureTicksByNumber.set(measureNumber, measureTicks);
  }

  /**
   * Phase 50: whether measure `measureNumber` of the TOP part could carry
   * a bar number, for headroom purposes only.
   *
   * Which measures actually start a system isn't known until layout runs
   * -- and layout's own system height depends on the padding computed
   * from this, so it cannot simply be reordered. In scroll mode (§16.1)
   * there is exactly ONE system, so only the score's first measure can
   * start one and the answer is exact. In page mode any measure can, so
   * every measure counts as a candidate: an over-estimate of the
   * headroom, never an under-estimate that would clip a number off the
   * top of the page.
   */
  const couldCarryBarNumber = (measureNumber: number, isFirstOfScore: boolean): boolean => {
    if (config.barNumbers.display === 'systemStart') {
      return config.layout.mode === 'scroll' ? isFirstOfScore : true;
    }
    return shouldShowBarNumber(measureNumber, config.barNumbers, false);
  };

  /**
   * How far above-staff content reaches, as far as the STAFF's own
   * placement is concerned.
   *
   * In PAGE mode the sheet's own top margin is the room above the staff,
   * so nothing hanging above the staff may decide how far down the staff
   * sits: a reserve that grows with the highest note moves the staff
   * every time a note is written, and the next click lands on a
   * different line than the one aimed at. Above-staff content is placed
   * at a fixed offset instead, and the staff stays put for the whole
   * editing session. Scroll mode has no margin to fall back on -- its
   * box is drawn around the ink -- so there the content's real reach is
   * still reserved.
   */
  const northExtentForHeadroom = (partIndex: number): number =>
    config.layout.mode === 'page' ? 0 : partNorthExtent(partIndex);

  /**
   * Integration M (extended by Phase 50): how much extra room above the
   * staff the things drawn ABOVE it need -- tempo marks, and now bar
   * numbers -- beyond what STAFF_BOTTOM_Y already leaves. Computed
   * score-wide and applied uniformly, so every staff of every system
   * shifts together and nothing lands outside the viewBox. Zero when
   * nothing needs more room than the existing headroom, which is what
   * keeps most fixtures byte-identical.
   */
  const aboveStaff = (() => {
    // The headroom baseline is the FIRST staff's own height, so a score
    // whose top staff is taller than five lines (a 6-line tab or a
    // single-line percussion staff of unusual design) still reserves the
    // right room. A plain 5-line score yields the same number as before,
    // which is what keeps its output byte-identical.
    const topPart = score.parts[0];
    const topStaffLines = staffLinesFor(
      1,
      topPart === undefined ? undefined : firstAttributesByPart.get(topPart.id)?.staffLinesByStaff,
    );
    const existingHeadroom = STAFF_BOTTOM_Y - computeStaffGeometry(topStaffLines).height;
    let needed = 0;
    score.parts.forEach((part, partIndex) => {
      part.measures.forEach((m, measureIndex) => {
        const hasTempoMark = drawnTempoMarks.some(
          (t) => t.partId === part.id && t.measureNumber === m.number,
        );
        // Only the top part draws bar numbers (see where they're drawn).
        const hasBarNumber = partIndex === 0 && couldCarryBarNumber(m.number, measureIndex === 0);
        if (hasBarNumber) {
          // A bar number sits at the measure's own LEFT EDGE, before the
          // header allowance the notes start after, so unlike a tempo
          // mark it has nothing to clear but the staff's top line -- no
          // note, stem or beam is ever drawn at that x. The digits rise
          // from their own baseline, so the font size is a safe
          // over-estimate of how far above it they reach.
          needed = Math.max(needed, theme.style.marks.barNumberGap + theme.sizes.barNumber);
        }
        // Phase 55: only the TOP part's text layer sits against the top
        // of the system; every other part's is absorbed by the gap above
        // it (see `partGapForPart`).
        const textBand =
          partIndex === 0
            ? northTextRows(
                textNeedsAt(part.id, m.number),
                theme.sizes,
                config.text,
                rehearsalHeightFor(part.id, m.number),
                northExtentForHeadroom(partIndex),
                theme.style,
              ).band
            : 0;
        needed = Math.max(needed, textBand);
        if (!hasTempoMark) return;
        // The mark's own room is the gap plus its height. Asking for the
        // measure's content extent on top of that -- as this did -- made
        // the reserve depend on the notes, so every note written moved
        // the staff down and the next click landed on a different line.
        // In PAGE mode the page's top margin is already there to hold
        // the mark, so the reserve stays fixed and the staff stays put
        // while the writer types. Scroll mode draws its box around the
        // ink with no margin to fall back on, so there the extent is
        // still reserved -- and only there is it worth measuring.
        const tempoHeadroom = theme.style.marks.tempoGap + theme.style.marks.tempoHeight;
        if (config.layout.mode === 'page') {
          needed = Math.max(needed, textBand + tempoHeadroom);
          return;
        }
        // This has to mirror the mark's own draw site exactly:
        // `topStaffY - (hasAboveText ? rows.band : northExtentForHeadroom())`.
        // `textBand` IS that `rows.band`, and it already carries the
        // part-wide extent (`shift` is derived from it), so the extent
        // may only be added when there is no text -- adding it in both
        // cases reserved the clearance twice on a score with text AND a
        // tempo mark. The extent used is the PART-wide one the draw site
        // reads, not this measure's: a mark in measure 1 must not be
        // pushed off the top by a melody that peaks in measure 3.
        const tempoExtent = textBand > 0 ? 0 : northExtentForHeadroom(partIndex);
        needed = Math.max(needed, textBand + tempoExtent + tempoHeadroom);
      });
    });
    // A volta bracket (or a `×N`) is drawn above everything else that
    // goes above the staff, so it, not the bar number, sets the
    // headroom on a score that has one. `voltaGapAboveStaff` is the
    // distance to its LINE; the text of a `×N` rises above that line
    // from its own baseline, hence the font size on top.
    const specsForHeadroom = repeatMeasureSpecs();
    const needsVoltaRoom =
      specsForHeadroom.some((spec) => spec.endingStart !== undefined) ||
      specsForHeadroom.some(
        (spec) => spec.repeatEndTimes !== undefined && spec.repeatEndTimes > DEFAULT_REPEAT_TIMES,
      );
    if (needsVoltaRoom) {
      const raisedCount = specsForHeadroom.some(
        (spec) =>
          spec.repeatEndTimes !== undefined &&
          spec.repeatEndTimes > DEFAULT_REPEAT_TIMES &&
          voltaSpans(specsForHeadroom).some((span) =>
            span.measureNumbers.includes(spec.measureNumber),
          ),
      );
      needed = Math.max(
        needed,
        voltaGapAboveStaff(theme.sizes, theme.style) +
          theme.sizes.barNumber +
          (raisedCount ? theme.sizes.barNumber + theme.style.marks.voltaBarNumberClearance : 0),
      );
    }
    return { needed, padding: Math.max(0, needed - existingHeadroom) };
  })();
  const aboveStaffPadding = aboveStaff.padding;

  /**
   * `config.layout.fitSystemHeight` asks for the picture to stop where
   * the music does, and the only honest way to know where that is, is
   * to look at what was DRAWN. So nothing is decided here: the system
   * is laid out at its full reserve, rendered, and the finished markup
   * measured at the bottom of this function (`verticalInkSpan`), where
   * the box -- and only the box -- is trimmed to fit.
   *
   * It used to be decided here, by predicting how far the notes would
   * reach. That prediction could see notes and nothing else, so a score
   * carrying a dynamic, a lyric, a slur, a tuplet bracket, an
   * articulation or an ornament -- any of which is placed by a pass
   * that runs long after this point -- had to decline to fit at all
   * rather than risk trimming one off. Which is to say it declined on
   * very nearly every real score: the owner's own piano export is a
   * grand staff 28.8 staff spaces tall holding 21 spaces of music, and
   * the fit had nothing to say about the other 7.8.
   *
   * Measuring the output cannot be wrong about what the output
   * contains, so there is nothing left for it to decline over.
   */
  const trimAbove = 0;
  const trimBelow = 0;

  /** Every staff's bottom line sits this far down, above-staff headroom included. */
  const staffBottomY = STAFF_BOTTOM_Y + aboveStaffPadding - trimAbove;

  // Integration B: every part is rendered, each offset vertically below
  // the one before it. Phase 29's computeSystemLayout already handles
  // multi-PART stacking (not just multi-staff), so it is given the real
  // per-part staff counts here rather than a single part's.
  // Phase 44 wiring: for every part with a grand staff (2+ staves), the
  // REAL distance each adjacent staff pair needs, using §15's skyline --
  // "worst case" extents (the single highest/lowest note anywhere in
  // that staff, across the whole part) rather than per-x-position
  // tracking, since notes aren't positioned yet at this point in the
  // render (staff Y itself depends on this very computation). A stated
  // approximation: stems/beams/ledger lines aren't added on top of a
  // note's own position, so a very tall stem could still, in principle,
  // reach slightly further than this accounts for.
  const staffDistanceForPair = (partIndex: number, staffIndexInPart: number): number => {
    const part = score.parts[partIndex];
    if (part === undefined) return 8;
    const upperStaffNumber = staffIndexInPart + 1;
    const lowerStaffNumber = staffIndexInPart + 2;
    const midiInstrumentsByPart = midiInstrumentsByPartMap.get(part.id);
    const upperExtent = worstCaseStaffExtent(
      part,
      upperStaffNumber,
      attributes,
      'south',
      theme,
      midiInstrumentsByPart,
      attributeChangesByPartAndMeasure,
    );
    const lowerExtent = worstCaseStaffExtent(
      part,
      lowerStaffNumber,
      attributes,
      'north',
      theme,
      midiInstrumentsByPart,
      attributeChangesByPartAndMeasure,
    );
    const upperSouth = addToSkyline(emptySkyline('south'), { xStart: 0, xEnd: 1, y: upperExtent });
    const lowerNorth = addToSkyline(emptySkyline('north'), { xStart: 0, xEnd: 1, y: lowerExtent });
    // §15.1's distance is a CLEARANCE: from the upper staff's bottom line
    // down to the lower staff's TOP line (upperSouth reaches below the
    // one, lowerNorth reaches above the other). computeSystemLayoutVariableGaps
    // stacks staves by their BOTTOM lines, so the lower staff's own
    // height is added here to convert between the two frames.
    //
    // Phase 50 found this while wiring `config.staves.minStaffDistance`:
    // the clearance used to be handed to the layout as though it were
    // already a bottom-to-bottom offset, which under-allocated by exactly
    // one staff height -- visible on the crossing-hands fixture, where 16
    // units of required clearance were granted only 12.
    const lowerStaffLines = staffLinesFor(
      lowerStaffNumber,
      attributes.find((a) => a.partId === part.id)?.staffLinesByStaff,
    );
    const lowerStaffHeight = computeStaffGeometry(lowerStaffLines).height;
    // Integration W: a `<print><staff-layout number="N"><staff-distance>`
    // is the exporting program stating the gap it drew above staff N --
    // measured, as MusicXML defines it, from the previous staff's bottom
    // line to this one's top line, which is exactly the clearance
    // `computeStaffDistance` floors. It is taken as a FLOOR rather than
    // as the answer: the file's number was computed for the file's own
    // engraving, and if this engine's skyline needs MORE room than that,
    // giving it less would put a chord through a staff line.
    const statedDistance = prints.reduce<number | undefined>((best, print) => {
      if (print.partId !== part.id) return best;
      const stated = print.layout?.staffDistances?.[lowerStaffNumber];
      if (stated === undefined) return best;
      return best === undefined ? stated : Math.max(best, stated);
    }, undefined);
    return (
      lowerStaffHeight +
      computeStaffDistance(
        // Phase 55: a lyric row under the upper staff of a grand staff is
        // content the gap between the two staves has to clear, exactly
        // like a low note is -- so it is added to that staff's own
        // southward reach before the skyline compares them.
        //
        // Only when the band is non-zero: `addToSkyline` takes the more
        // EXTREME of the two y values, and for a 'north' skyline that is
        // the SMALLER one -- so adding a zero-height segment to a staff
        // with a genuinely tall north extent would collapse that extent
        // to zero and shrink the gap instead of growing it.
        withTextBand(upperSouth, southTextBand(partIndex, upperStaffNumber)),
        // And the same for text above the lower staff (a chord symbol on
        // a single-staff part whose staff happens to be staff 1).
        withTextBand(lowerNorth, northTextBandFor(partIndex, lowerStaffNumber)),
        Math.max(config.staves.minStaffDistance, statedDistance ?? 0),
      )
    );
  };

  const partStaffCounts = score.parts.map((p) => {
    const a = firstAttributesByPart.get(p.id);
    return Math.max(1, a?.staves ?? 1);
  });
  /**
   * Phase 55: the space between two parts holds TWO text layers when a
   * score has both -- the lyrics under the part above and the chord
   * symbols above the part below -- so the gap is per part rather than
   * one number for all of them. The default (12) is kept as the floor.
   */
  const partGapForPart = (partIndex: number): number => {
    const lastStaff = partStaffCounts[partIndex] ?? 1;
    return (
      theme.style.staff.partDistance +
      southTextBand(partIndex, lastStaff) +
      northTextBandFor(partIndex + 1, 1)
    );
  };
  const scoreLayout = computeSystemLayoutVariableGaps(
    partStaffCounts,
    staffDistanceForPair,
    undefined,
    partGapForPart,
  );
  const staffOffsetFor = (partIndex: number, staffIndexInPart: number): number =>
    scoreLayout.positions.find(
      (pos) => pos.partIndex === partIndex && pos.staffIndexInPart === staffIndexInPart,
    )?.y ?? 0;

  /** Where one measure sits: its x/width, which system and page it belongs to, and that system's own vertical origin. */
  interface MeasurePlacement {
    readonly x: number;
    readonly width: number;
    readonly systemY: number;
    readonly systemIndex: number;
    /** Phase 48/§17.1: always 0 in scroll mode (one page); the page-mode branch below sets the real value -- `positionToX` needs it to tell a host which page a tick's cursor lands on. */
    readonly pageIndex: number;
    readonly isSystemStart: boolean;
  }
  const placementByMeasureNumber = new Map<number, MeasurePlacement>();
  /** Each system's own left edge and vertical origin -- what a brace needs, once per system rather than once per part. */
  const systemOrigins: { systemIndex: number; x: number; systemY: number }[] = [];
  // One system's full vertical extent: the tallest staff stack in the
  // score (every part, every staff) plus the room STAFF_BOTTOM_Y already
  // reserves above the first staff.
  const lowestStaffOffset = scoreLayout.positions[scoreLayout.positions.length - 1]?.y ?? 0;
  /**
   * Phase 55: the last staff of the last part has no part below it to
   * absorb its lyric rows, so the SYSTEM grows instead. The reserve it
   * already has (SYSTEM_HEIGHT's own tail below the last staff) is
   * subtracted first, which is what keeps a one-verse score byte-
   * identical: its lyrics fit inside the room that was already there.
   *
   * Measured against THAT staff's own height -- a taller last staff
   * (6-line tab) leaves less room, so the system grows by more. A 5-line
   * last staff yields the same reserve as before.
   */
  const lastPart = score.parts[score.parts.length - 1];
  const lastStaffNumber =
    lastPart !== undefined ? (partStaffCounts[score.parts.length - 1] ?? 1) : 1;
  const lastStaffLines = staffLinesFor(
    lastStaffNumber,
    lastPart === undefined ? undefined : firstAttributesByPart.get(lastPart.id)?.staffLinesByStaff,
  );
  const systemBottomRoom =
    SYSTEM_HEIGHT - STAFF_BOTTOM_Y - computeStaffGeometry(lastStaffLines).height;
  const lastPartIndex = Math.max(0, score.parts.length - 1);
  const lastStaffSouthBand = southTextBand(lastPartIndex, partStaffCounts[lastPartIndex] ?? 1);
  const systemHeight =
    SYSTEM_HEIGHT +
    aboveStaffPadding +
    lowestStaffOffset +
    Math.max(0, lastStaffSouthBand - systemBottomRoom) -
    trimAbove -
    trimBelow;

  // §16.3: the file's own `<system-distance>`/`<top-system-distance>`, in
  // staff spaces. A system is score-wide, so the widest statement wins.
  let statedSystemDistance: number | undefined;
  let statedTopSystemDistance: number | undefined;
  for (const pr of prints) {
    const systemDistance = pr.layout?.systemDistance;
    if (systemDistance !== undefined) {
      statedSystemDistance = Math.max(statedSystemDistance ?? 0, systemDistance);
    }
    const topSystemDistance = pr.layout?.topSystemDistance;
    if (topSystemDistance !== undefined) {
      statedTopSystemDistance = Math.max(statedTopSystemDistance ?? 0, topSystemDistance);
    }
  }
  /**
   * How far the FIRST staff's top line sits below the top of a system's
   * box -- the headroom `STAFF_BOTTOM_Y` reserves, less that staff's own
   * height. `<top-system-distance>` is measured to the line, not to the
   * box, so the layout needs this to place the line exactly.
   */
  const firstPart = score.parts[0];
  const firstStaffHeight = computeStaffGeometry(
    staffLinesFor(
      1,
      firstPart === undefined
        ? undefined
        : firstAttributesByPart.get(firstPart.id)?.staffLinesByStaff,
    ),
  ).height;

  const widthOf = (measureNumber: number): number =>
    measureLayoutsByNumber.get(measureNumber)?.width ?? MEASURE_WIDTH;

  /**
   * The room a brace needs to the LEFT of the staff lines, once for the
   * whole system.
   *
   * A grand staff's brace is drawn at the system's left edge, so the
   * staves themselves start a brace's width further in -- otherwise the
   * brace sits on top of the first staff space, which is visible on any
   * exported piano score. A system is score-wide and its parts share one
   * timeline, so the widest left symbol decides the shift for every part:
   * a single-staff part beside a piano still lines up with it.
   */
  const systemBraceBand = partStaffCounts.some((count) => needsBrace(count ?? 1))
    ? braceLeftBand(requireGlyph('brace', 'brace').advanceWidth ?? 0)
    : 0;

  /**
   * §N.1: `<print><system-layout><system-margins>` states where a system's
   * own edges sit, in staff spaces from the page's own edges. It is keyed
   * by the measure the `<print>` is on because a margin belongs to the
   * system that measure STARTS -- a `<print>` mid-system cannot move an
   * edge the system already has. A system is score-wide, so where several
   * parts state one on the same measure the widest wins.
   */
  const widestOf = (a: number | undefined, b: number | undefined): number | undefined =>
    a === undefined ? b : b === undefined ? a : Math.max(a, b);
  const statedMargins = new Map<number, { left?: number; right?: number }>();
  for (const pr of prints) {
    const left = pr.layout?.systemLeftMargin;
    const right = pr.layout?.systemRightMargin;
    if (left === undefined && right === undefined) continue;
    const existing = statedMargins.get(pr.measureNumber) ?? {};
    const mergedLeft = widestOf(existing.left, left);
    const mergedRight = widestOf(existing.right, right);
    statedMargins.set(pr.measureNumber, {
      ...(mergedLeft !== undefined ? { left: mergedLeft } : {}),
      ...(mergedRight !== undefined ? { right: mergedRight } : {}),
    });
  }
  /** Scroll mode is one continuous system, so its own margin is the widest any `<print>` states. */
  const scrollLeftMargin = [...statedMargins.values()].reduce<number>(
    (best, margins) => Math.max(best, margins.left ?? 0),
    0,
  );
  const scrollRightMargin = [...statedMargins.values()].reduce<number>(
    (best, margins) => Math.max(best, margins.right ?? 0),
    0,
  );

  /** Page mode's canvas height: the sum of every page's own (possibly grown) height. Scroll mode never uses it. */
  let pageCanvasHeight = 0;
  /**
   * Where each sheet sits in the stacked canvas, in staff spaces. Empty in
   * scroll mode, which has no sheets. The background is drawn per sheet
   * from this rather than as one rectangle over the whole canvas, so a
   * `gapBetweenPages` shows the host's own surface between the pages.
   */
  let pageSheetLayout: { top: number; height: number }[] = [];
  if (config.layout.mode === 'page') {
    // §16.2: "<print new-system/new-page> from MusicXML" is respected.
    // Any part asking for a break breaks the whole system -- a system is
    // score-wide, so one part cannot break alone.
    const breaksByMeasure = new Map<number, { newSystem: boolean; newPage: boolean }>();
    for (const pr of prints) {
      const existing = breaksByMeasure.get(pr.measureNumber);
      breaksByMeasure.set(pr.measureNumber, {
        newSystem: (existing?.newSystem ?? false) || pr.newSystem,
        newPage: (existing?.newPage ?? false) || pr.newPage,
      });
    }
    const pageInputs: PageMeasureInput[] = measureNumbersInOrder.map((measureNumber) => {
      const breaks = breaksByMeasure.get(measureNumber);
      const margins = statedMargins.get(measureNumber);
      return {
        measureNumber,
        width: widthOf(measureNumber),
        ...(breaks?.newSystem === true ? { forceNewSystem: true } : {}),
        ...(breaks?.newPage === true ? { forceNewPage: true } : {}),
        // Passed as stated: the layout floors it at the page's own margin,
        // which already includes the brace band, so a margin narrower than
        // the brace needs cannot run the staves through it.
        ...(margins?.left !== undefined ? { systemLeftMargin: margins.left } : {}),
        ...(margins?.right !== undefined ? { systemRightMargin: margins.right } : {}),
      };
    });
    // §16.3: `<print><system-layout>` states the file's own vertical
    // spacing. A system is score-wide, so the widest statement wins; both
    // numbers are floors, which is what `computePageLayout` does with them.
    const statedSpacing: PageVerticalSpacing = {
      ...(statedSystemDistance !== undefined ? { systemDistance: statedSystemDistance } : {}),
      ...(statedTopSystemDistance !== undefined
        ? { topSystemDistance: statedTopSystemDistance }
        : {}),
      firstStaffInset: aboveStaffPadding + STAFF_BOTTOM_Y - firstStaffHeight,
    };
    const pageLayout = computePageLayout(
      pageInputs,
      systemHeight,
      { ...config.page, marginLeft: config.page.marginLeft + systemBraceBand },
      pageSpacingConfig,
      statedSpacing,
    );
    // A score with no measures produces no pages at all; it still gets one
    // blank page's worth of canvas, exactly as the fixed-pitch version did.
    pageCanvasHeight =
      pageLayout.pages.length > 0 ? pageLayout.totalHeight : config.page.pageHeight;
    let systemIndex = 0;
    // Pages are stacked by their own REAL heights, not a fixed pitch. A
    // page whose single system is taller than the configured page height
    // grows to hold it (see `computePageLayout`), so the next page starts
    // below the grown one rather than on top of its tail. `page.top` and
    // `system.y` are the layout's own answer -- recomputing the pitch
    // here would drift from it as soon as the page is vertically
    // justified.
    pageLayout.pages.forEach((page, pageIndex) => {
      page.systems.forEach((system) => {
        const systemY = page.top + system.y;
        // §N.1: the layout owns where this system's left edge sits (a
        // `<print>` may have widened it); the brace sits a band to its left.
        systemOrigins.push({ systemIndex, x: system.leftMargin - systemBraceBand, systemY });
        system.measures.forEach((m, i) => {
          placementByMeasureNumber.set(m.measureNumber, {
            x: system.leftMargin + m.x,
            width: m.width,
            systemY,
            systemIndex,
            pageIndex,
            isSystemStart: i === 0,
          });
        });
        systemIndex += 1;
      });
    });
    pageSheetLayout = pageLayout.pages.map((page) => ({
      top: page.top,
      height: page.height,
    }));
  } else {
    const scrollLayout = computeScrollLayout(
      measureNumbersInOrder.map((measureNumber) => ({
        measureNumber,
        width: widthOf(measureNumber),
      })),
    );
    // Scroll mode is one continuous system, so a stated margin shifts the
    // whole timeline right by it -- floored at the brace band for the same
    // reason page mode floors it, and its right margin becomes trailing
    // space on the canvas (`totalWidth` below).
    const scrollContentX = Math.max(systemBraceBand, scrollLeftMargin);
    systemOrigins.push({
      systemIndex: 0,
      x: (scrollLayout.measures[0]?.x ?? 0) + scrollContentX - systemBraceBand,
      systemY: 0,
    });
    scrollLayout.measures.forEach((m, i) => {
      placementByMeasureNumber.set(m.measureNumber, {
        x: m.x + scrollContentX,
        width: m.width,
        systemY: 0,
        systemIndex: 0,
        pageIndex: 0,
        isSystemStart: i === 0,
      });
    });
  }

  /**
   * Each measure's REAL header width -- the clef, key signature and time
   * signature it actually draws -- computed by the same rules the draw
   * loop below uses, and maximised over every part and staff because all
   * parts share ONE horizontal timeline (§Integration L).
   *
   * This exists because `MEASURE_HEADER_ALLOWANCE` is a constant (6.0)
   * and a real header is not: a four-sharp key signature makes it 10.
   * The draw loop already handled that with a local
   * `Math.max(layout.x + allowance, cursorX)`, so the NOTES were always
   * drawn in the right place -- but the tempo mark, the direction
   * placement and, worst, `positionToX` all kept using the bare
   * constant. On the user's own E-major score the playback cursor
   * reported x=6.00 for a note drawn at x=10.5. Found in the final
   * end-to-end review.
   *
   * Computing it here rather than inside the draw loop is what lets all
   * four agree: it needs `isSystemStart`, which only exists once system
   * placement is done, and it must be one number per measure rather than
   * one per staff, or a percussion part (no key signature) and a piano
   * part (four sharps) would start their notes at different x.
   */
  applyHeaderWidths(
    (measureNumber) => placementByMeasureNumber.get(measureNumber)?.isSystemStart ?? false,
  );

  /** Where a measure's notes actually begin: its own left edge plus its real header. */
  const noteAreaXOf = (measureX: number, measureNumber: number): number =>
    measureX + (measureLayoutsByNumber.get(measureNumber)?.headerWidth ?? MEASURE_HEADER_ALLOWANCE);

  /**
   * §14.3, applied within the measure: stretch every measure's attacks
   * across the width the measure really ended up with.
   *
   * `computeMeasureLayout` spaces the attacks proportionally against
   * their own content, and then the measure is widened twice over: to
   * `minMeasureWidth`'s floor, so a sparse bar is not a sliver, and
   * again by `justifySystem` in page mode, so a system reaches the
   * right margin. Neither widening touched the positions, so the notes
   * stayed packed against the header with empty staff after them -- a
   * 4/4 bar with its four quarter notes crammed into the first third
   * and a hole before the barline, which reads as missing music rather
   * than as spacing.
   *
   * The correction is one number per measure: the ratio between the run
   * from the first attack to the barline that the measure actually has,
   * and the one §14's spacing asked for. Every position scales by it,
   * so the PROPORTIONS §14 computed -- a quarter twice the space of an
   * eighth -- are kept exactly and only the scale changes, which is
   * what an engraver does to a bar that must fill more room than its
   * content needs.
   *
   * Done ONCE, here, by rewriting the shared layout map -- not at each
   * of the places that ask for a tick's x. `computePlaybackData` is
   * handed this same map, so the cursor reads the stretched positions
   * too: a stretch applied only where notes are DRAWN would leave the
   * playhead pointing at where they used to be.
   */
  for (const [measureNumber, layout] of measureLayoutsByNumber) {
    if (!(layout.idealSpan > 0)) continue;
    const width = placementByMeasureNumber.get(measureNumber)?.width ?? layout.width;
    const room = width - layout.headerWidth;
    if (!(room > layout.idealSpan)) continue;
    const scale = room / layout.idealSpan;
    const stretched = new Map<number, number>();
    // Rounded to a ten-thousandth of a staff space -- far finer than
    // any renderer can draw, and it keeps the ratio from writing
    // `9.428571428571429` into every coordinate of the markup. Rounded
    // HERE, once, so the notehead, its stem, its beam and the playback
    // cursor all read the same number.
    for (const [tick, x] of layout.positionsByTick)
      stretched.set(tick, Math.round(x * scale * 1e4) / 1e4);
    measureLayoutsByNumber.set(measureNumber, { ...layout, positionsByTick: stretched });
  }

  const svgParts: string[] = [];
  // The title block: MusicXML carries a work title and a composer, and a
  // printed score shows them above the first system. They go in the page's
  // own top margin, which the layout already reserves, so no system moves:
  // every y below is the one the layout handed out.
  const firstSheet = pageSheetLayout[0];
  if (config.layout.mode === 'page' && firstSheet !== undefined) {
    const top = firstSheet.top;
    const title = score.title?.trim() ?? '';
    const composer = score.composer?.trim() ?? '';
    if (title !== '') {
      svgParts.push(
        renderText(
          title,
          config.page.pageWidth / 2,
          top + config.page.marginTop - ENGRAVING_STYLE.titleBlock.titleLift,
          {
            fontFamily: theme.textFont,
            fontSize: theme.sizes.title,
            color: theme.ink,
            anchor: 'middle',
            bold: true,
          },
        ),
      );
    }
    if (composer !== '') {
      svgParts.push(
        renderText(
          composer,
          config.page.pageWidth - config.page.marginRight,
          top + config.page.marginTop - ENGRAVING_STYLE.titleBlock.composerLift,
          {
            fontFamily: theme.textFont,
            fontSize: theme.sizes.composer,
            color: theme.ink,
            anchor: 'end',
            italic: true,
          },
        ),
      );
    }
  }
  let totalWidth = MEASURE_WIDTH;
  for (const placement of placementByMeasureNumber.values()) {
    totalWidth = Math.max(totalWidth, placement.x + placement.width);
  }

  /**
   * How far the group symbols reach LEFT of a system's first measure.
   * A bracket is drawn in that space, not in the music's, so scroll
   * mode's viewBox has to widen by the same amount or the outermost
   * spine is clipped off the page -- exactly the way a long tie used to
   * be, and for the same reason: ink outside the computed box.
   */
  const groupSymbolsLeft = (() => {
    const groups = score.partGroups ?? [];
    if (groups.length === 0) return 0;
    const depths = groups.map(
      (group) =>
        groups.filter(
          (other) =>
            other !== group &&
            other.firstPartIndex >= group.firstPartIndex &&
            other.lastPartIndex <= group.lastPartIndex &&
            (other.firstPartIndex !== group.firstPartIndex ||
              other.lastPartIndex !== group.lastPartIndex),
        ).length,
    );
    const maxDepth = Math.max(...depths);
    const style = theme.style.staff;
    return (
      style.bracketDistance +
      maxDepth * (style.bracketHook + style.bracketNestGap) +
      style.bracketHook +
      theme.style.stroke.bracket
    );
  })();

  /**
   * Each system's own horizontal span and vertical origin, keyed by
   * `systemIndex`. A tie, hairpin or slide that runs off the end of one
   * system and back in on the next is drawn as two halves, so both halves
   * need to know where that system's own edges are. The right edge is the
   * widest measure placed on the system -- page mode justifies a system's
   * last measure to the right margin, so the widest measure IS the margin.
   */
  const systemBounds = new Map<number, { left: number; right: number; y: number }>();
  for (const origin of systemOrigins) {
    systemBounds.set(origin.systemIndex, { left: origin.x, right: origin.x, y: origin.systemY });
  }
  for (const placement of placementByMeasureNumber.values()) {
    const bounds = systemBounds.get(placement.systemIndex);
    if (bounds === undefined) continue;
    bounds.right = Math.max(bounds.right, placement.x + placement.width);
  }

  // A span that runs off one system and continues on the next is split by
  // `geometry/span.ts`, the one place that decides where the pieces meet.
  // A tie, a slur, a hairpin, a pedal line and a slide all come through
  // here, so a fix to the split fixes every one of them at once.
  const edgesOfSystem = (systemIndex: number): SystemEdges | undefined =>
    systemBounds.get(systemIndex);
  const crossSystemSegments = (
    startSystem: number,
    stopSystem: number,
    startX: number,
    endX: number,
    yFor: (systemIndex: number) => number,
  ): readonly SystemSpanSegment[] =>
    splitSpanAcrossSystems(startSystem, stopSystem, startX, endX, yFor, edgesOfSystem);

  /** `crossSystemSegments` for a marking whose pieces are all drawn the same way. */
  const crossSystemHalves = (
    startSystem: number,
    stopSystem: number,
    startX: number,
    endX: number,
    yFor: (systemIndex: number) => number,
    draw: (fromX: number, toX: number, y: number) => string,
  ): string =>
    drawSpanAcrossSystems(startSystem, stopSystem, startX, endX, yFor, edgesOfSystem, (segment) =>
      draw(segment.fromX, segment.toX, segment.fromY),
    ).join('\n');

  /**
   * Where each part's own staves actually sit on each system, keyed
   * `systemIndex:partIndex`. A `<part-group>`'s bracket spans PARTS, so
   * it can only be drawn once every part's y is known -- collected here
   * as each staff is drawn, then read by the decoration pass below.
   */
  const partExtentBySystem = new Map<string, { top: number; bottom: number }>();
  const extentKey = (systemIndex: number, partIndex: number): string =>
    `${systemIndex}:${partIndex}`;
  /**
   * A placeholder near the FRONT of the drawing. The part groups' brackets
   * and grouped barlines are known only after every part has been laid
   * out, but they are drawn at the system's own left edge and are meant to
   * sit UNDER the music they enclose, so the finished markup is spliced in
   * here rather than appended at the end.
   */
  const decorationSlot = svgParts.length;
  svgParts.push('');

  score.parts.forEach((part, partIndex) => {
    // Integration L: the measure x/width/system placement is SCORE-wide
    // now (see the block above), so a part only looks its own measures up
    // in the shared map rather than laying them out again for itself.
    const directionXFor = (measureNumber: number, tick: number): number | undefined => {
      const placement = placementByMeasureNumber.get(measureNumber);
      if (placement === undefined) return undefined;
      // The SAME note-area x the note pass uses -- Integration G's own
      // hard-won lesson was that a marking computing its x in a different
      // coordinate system than the notes drifts apart from them as soon
      // as a measure's width changes, and the final review found exactly
      // that between the constant allowance and a real wide header.
      const noteAreaX = noteAreaXOf(placement.x, measureNumber);
      const realX = measureLayoutsByNumber.get(measureNumber)?.positionsByTick.get(tick);
      if (realX !== undefined) return noteAreaX + realX;
      const measureTicks = measureTicksByNumber.get(measureNumber) ?? TICKS_PER_QUARTER * 4;
      return noteAreaX + (tick / (measureTicks || 1)) * (placement.x + placement.width - noteAreaX);
    };

    const partDirections = directions.filter((d) => d.partId === part.id);
    /**
     * The horizontal ink a dynamic actually occupies, from the first
     * glyph's left bearing to the last glyph's right bearing. `undefined`
     * for a direction that prints nothing.
     */
    const dynamicInkRange = (
      d: (typeof partDirections)[number],
    ): { readonly left: number; readonly right: number } | undefined => {
      const x = directionXFor(d.measureNumber, d.tick);
      if (x === undefined || d.dynamics.length === 0) return undefined;
      let left = x;
      let right = x;
      let cursor = x;
      d.dynamics.forEach((level, index) => {
        const bounds = glyphInkBoundsX(dynamicGlyphName(level));
        if (index === 0) left = cursor + bounds.left;
        right = cursor + bounds.right;
        cursor += glyphWidthOf(dynamicGlyphName(level));
      });
      return { left, right };
    };
    /**
     * §9.21: moves a hairpin's endpoint out of any dynamic's ink box on
     * the same staff and side. A wedge's narrow end drawn on a dynamic's
     * own origin lands inside the letters -- `mf`'s ink runs 3.27 staff
     * spaces right of that origin, and a compound mark like `sfp` is
     * wider still, so the box is measured rather than assumed.
     *
     * `side` is the wedge's own placement; only marks printed where the
     * wedge sits can collide with it.
     */
    const clearOfDynamics = (
      x: number,
      staff: number,
      side: 'above' | 'below',
      edge: 'start' | 'stop',
    ): number => {
      let result = x;
      for (const d of partDirections) {
        if (d.staff !== staff || (d.placement ?? dynamicSide()) !== side) continue;
        const ink = dynamicInkRange(d);
        if (ink === undefined) continue;
        if (!(ink.left <= result && result <= ink.right)) continue;
        const gap = theme.style.marks.dynamicToHairpinGap;
        result =
          edge === 'start' ? Math.max(result, ink.right + gap) : Math.min(result, ink.left - gap);
      }
      return result;
    };
    const partOctaveShiftEvents = octaveShifts.filter((e) => e.partId === part.id);
    const partOctaveShifts = octaveShiftSpans(partOctaveShiftEvents);
    {
      const open = new Map<string, OctaveShiftEvent>();
      for (const event of partOctaveShiftEvents) {
        const key = `${event.staff}:${event.number}`;
        if (event.type === 'stop') {
          if (!open.has(key))
            diagnostics.push(
              diagnostic(
                'info',
                'UNMATCHED_OCTAVE_SHIFT',
                `An <octave-shift type=\"stop\" number=\"${event.number}\"> has no matching start; the bracket was not drawn.`,
                { partId: part.id, measureNumber: event.measureNumber },
              ),
            );
          else open.delete(key);
        } else open.set(key, event);
      }
      for (const event of open.values())
        diagnostics.push(
          diagnostic(
            'info',
            'UNMATCHED_OCTAVE_SHIFT',
            `An <octave-shift type=\"${event.type}\" number=\"${event.number}\"> has no matching stop; the bracket was not drawn.`,
            { partId: part.id, measureNumber: event.measureNumber },
          ),
        );
    }
    /** Resolved crescendo/decrescendo spans, keyed by the measure they START in so each is drawn exactly once. */
    const wedgeSpansByMeasure = new Map<
      number,
      {
        staff: number;
        startX: number;
        endX: number;
        kind: 'crescendo' | 'decrescendo';
        startSystem: number;
        endSystem: number;
      }[]
    >();
    {
      // A wedge's own `number` distinguishes overlapping wedges; its
      // staff keeps two staves' wedges from closing each other's spans.
      const openWedges = new Map<
        string,
        {
          measureNumber: number;
          staff: number;
          x: number;
          kind: 'crescendo' | 'decrescendo';
          systemIndex: number;
          side: 'above' | 'below';
        }
      >();
      for (const d of partDirections) {
        const x = directionXFor(d.measureNumber, d.tick);
        if (x === undefined) continue;
        const systemIndex = placementByMeasureNumber.get(d.measureNumber)?.systemIndex ?? 0;
        const side = d.placement ?? dynamicSide();
        for (const wedge of d.wedges) {
          const key = `${d.staff}:${wedge.number}`;
          if (wedge.type === 'stop') {
            const open = openWedges.get(key);
            if (open === undefined) {
              diagnostics.push(
                diagnostic(
                  'info',
                  'UNMATCHED_WEDGE',
                  `A <wedge type="stop" number="${wedge.number}"> has no matching start in this part; the hairpin was not drawn.`,
                  { partId: part.id, measureNumber: d.measureNumber },
                ),
              );
              continue;
            }
            openWedges.delete(key);
            // Integration L: a hairpin whose ends land on different
            // systems is split at the break the way an engraver does it --
            // an outgoing half to the start system's right edge and an
            // incoming half from the stop system's left edge (plus a whole
            // -system hairpin on any system it fully spans). `startSystem`
            // / `endSystem` let the draw site pick the split; a same-system
            // hairpin keeps drawing as one span, byte-identically.
            const list = wedgeSpansByMeasure.get(open.measureNumber) ?? [];
            list.push({
              staff: open.staff,
              startX: open.x,
              endX: clearOfDynamics(x, open.staff, open.side, 'stop'),
              kind: open.kind,
              startSystem: open.systemIndex,
              endSystem: systemIndex,
            });
            wedgeSpansByMeasure.set(open.measureNumber, list);
          } else {
            openWedges.set(key, {
              measureNumber: d.measureNumber,
              staff: d.staff,
              x: clearOfDynamics(x, d.staff, side, 'start'),
              kind: wedge.type,
              systemIndex,
              side,
            });
          }
        }
      }
      for (const [key, open] of openWedges) {
        diagnostics.push(
          diagnostic(
            'info',
            'UNMATCHED_WEDGE',
            `A wedge (${key}) starts but never stops in this part; the hairpin was not drawn.`,
            { partId: part.id, measureNumber: open.measureNumber },
          ),
        );
      }
    }
    const pedalSpansByMeasure = new Map<number, PedalSpan[]>();
    {
      const systemOf = (measureNumber: number): number =>
        placementByMeasureNumber.get(measureNumber)?.systemIndex ?? 0;
      const open = new Map<string, OpenPedal>();
      // A pedal span closes the same way whether a `change` superseded its
      // start or a `stop` ended it, so the closing record is built once.
      const closeSpan = (prior: OpenPedal, endX: number, endMeasure: number): void => {
        const list = pedalSpansByMeasure.get(prior.measureNumber) ?? [];
        list.push({
          staff: prior.staff,
          startX: prior.x,
          endX,
          startSystem: systemOf(prior.measureNumber),
          endSystem: systemOf(endMeasure),
          startType: prior.type,
        });
        pedalSpansByMeasure.set(prior.measureNumber, list);
      };
      for (const d of partDirections) {
        const x = directionXFor(d.measureNumber, d.tick);
        if (x === undefined) continue;
        for (const pedal of d.pedals) {
          const key = `${d.staff}:${pedal.number}`;
          if (pedal.type === 'start' || pedal.type === 'change') {
            const prior = open.get(key);
            if (prior !== undefined) closeSpan(prior, x, d.measureNumber);
            open.set(key, { measureNumber: d.measureNumber, staff: d.staff, x, type: pedal.type });
          } else if (pedal.type === 'stop') {
            const prior = open.get(key);
            if (prior === undefined) {
              diagnostics.push(
                diagnostic(
                  'info',
                  'UNMATCHED_PEDAL',
                  `A <pedal type="stop" number="${pedal.number}"> has no matching start.`,
                  { partId: part.id, measureNumber: d.measureNumber },
                ),
              );
            } else {
              open.delete(key);
              closeSpan(prior, x, d.measureNumber);
            }
          }
        }
      }
      for (const prior of open.values())
        diagnostics.push(
          diagnostic(
            'info',
            'UNMATCHED_PEDAL',
            'A pedal start has no matching stop; the pedal was not drawn.',
            { partId: part.id, measureNumber: prior.measureNumber },
          ),
        );
    }
    // Phase 41: this part's own GM instrument map, if any -- used to look
    // up a real drum-table entry for an unpitched note whose <instrument
    // id> resolves to a known GM percussion note number.
    const midiInstrumentsByPart = midiInstrumentsByPartMap.get(part.id);
    // §9.15: tie anchors survive measure boundaries within a part. A single
    // SVG curve is valid only while both measures share one system; page-mode
    // system breaks are diagnosed below rather than joined with a diagonal.
    const pendingTiesByVoiceAndStaff = new Map<
      string,
      {
        x: number;
        y: number;
        direction: StemDirection;
        noteheadGlyph: string;
        pitch: Note['pitch'];
        measureNumber: number;
        systemIndex: number;
      }
    >();
    const pendingSlidesByVoiceAndStaff = new Map<string, SlideEndpoint>();
    // §9.16: like ties, a slur's start anchor survives measure boundaries
    // within a part, keyed by staff and voice. A start whose stop is in a
    // later measure is drawn when the stop is reached -- whole if the two
    // measures share one system, split at the break if they do not.
    const pendingSlursByVoiceAndStaff = new Map<string, Map<number, SlurStart>>();
    const pendingWavyLinesByVoiceAndStaff = new Map<string, Map<number, SlurStart>>();
    const tiePitchesMatch = (first: Note['pitch'], second: Note['pitch']): boolean => {
      if (first.kind === 'pitched' && second.kind === 'pitched') {
        return (
          first.step === second.step &&
          first.alter === second.alter &&
          first.octave === second.octave
        );
      }
      if (first.kind === 'unpitched' && second.kind === 'unpitched') {
        return (
          first.displayStep === second.displayStep && first.displayOctave === second.displayOctave
        );
      }
      return false;
    };

    // Integration A: accidental state is per STAFF -- a measure-local accidental
    // on the treble staff must not carry over onto the bass staff, and each
    // staff resets independently at its own barline.
    let previousAttrs: MeasureAttributes | undefined;

    part.measures.forEach((measure, i) => {
      const attrs = attributesByPartAndMeasure.get(`${part.id}:${measure.number}`);
      const layout = placementByMeasureNumber.get(measure.number);
      if (attrs === undefined || layout === undefined) return;
      const measureKey = `${part.id}:${measure.number}`;
      const stateTimeline = attributeChangesByPartAndMeasure.get(measureKey) ?? [];
      const stateAtTick = (tick: number): PositionedAttributeChange =>
        attributeStateAt(stateTimeline, tick) ?? {
          partId: part.id,
          measureNumber: measure.number,
          tick: 0,
          divisions: attrs.divisions,
          fifths: attrs.fifths,
          ...(attrs.mode !== undefined ? { mode: attrs.mode } : {}),
          timeNumerator: attrs.timeNumerator,
          timeDenominator: attrs.timeDenominator,
          ...(attrs.timeNumeratorDisplay !== undefined
            ? { timeNumeratorDisplay: attrs.timeNumeratorDisplay }
            : {}),
          ...(attrs.timeSymbol !== undefined ? { timeSymbol: attrs.timeSymbol } : {}),
          clefSign: attrs.clefSign,
          ...(attrs.clefLine !== undefined ? { clefLine: attrs.clefLine } : {}),
          staves: attrs.staves,
          clefsByStaff: attrs.clefsByStaff,
          staffLinesByStaff: attrs.staffLinesByStaff,
          transpose: attrs.transpose,
        };
      const attributeTransitions = attributeTransitionsByPartAndMeasure.get(measureKey) ?? [];
      // Integration L: in page mode a measure sits in one of several
      // stacked systems, so every y in this measure is offset by that
      // system's own origin. In scroll mode `systemY` is always 0 and
      // every formula below reduces to exactly what it was.
      const systemY = layout.systemY;
      /** §16.2: a clef and key signature are redrawn at the start of EVERY system, not only the first measure of the piece. */
      const isSystemStart = layout.isSystemStart;

      // Integration A: one pass per staff. A single-staff part runs this
      // exactly once (staffNumber 1), producing byte-identical output to
      // the pre-Integration-A single-staff renderer; a grand staff runs it once per
      // staff, each with its OWN clef and its own vertical offset.
      const staffNumbers = Array.from({ length: Math.max(1, attrs.staves) }, (_, n) => n + 1);

      /**
       * Where the top staff sits, and how far this measure's own content
       * reaches above it -- shared by everything this engine draws ABOVE
       * the system (Integration D's tempo mark, Phase 50's bar number) so
       * the two can never disagree about what they have to clear.
       *
       * Computed directly from staff 1's own known geometry, since the
       * per-staff cursorX/staffGeometry the note-rendering loop below uses
       * aren't in scope yet at this point (each staff computes its own).
       * Lazy and memoized: a measure with neither a tempo mark nor a bar
       * number never pays for measureNorthExtent's scan of its notes.
       */
      let topStaffCache: { topStaffY: number; staffHeight: number } | undefined;
      const topStaff = (): { topStaffY: number; staffHeight: number } => {
        if (topStaffCache === undefined) {
          const topStaffGeometry = computeStaffGeometry(staffLinesFor(1, attrs.staffLinesByStaff));
          topStaffCache = {
            topStaffY: staffBottomY + systemY - topStaffGeometry.height,
            staffHeight: topStaffGeometry.height,
          };
        }
        return topStaffCache;
      };

      /**
       * Integration M: how far this measure's own content reaches above
       * the top staff line -- what a TEMPO MARK has to clear. The real
       * content, not just the staff's top line: on a drum chart the
       * hi-hat line IS the top line, so a fixed offset from it put the
       * mark straight through the beams -- measured on this project's own
       * fixture, the mark sat at y=1.50 while the first note's stem ran
       * 3.56 -> 0.50 at the very same x.
       *
       * Lazy: a measure with no tempo mark never pays for the scan. (A
       * bar number does NOT use this -- see where it's drawn.)
       */
      let northExtentCache: number | undefined;
      const topStaffNorthExtent = (): number => {
        if (northExtentCache === undefined) {
          northExtentCache = measureNorthExtent(measure, 1, (tick) => {
            const state = stateAtTick(tick);
            const spec = clefSpecAt(state, 1);
            const { clefDef } = mapClef(spec.sign, spec.line);
            return {
              clefDef,
              measureBottomY: 0,
              staffLines: staffLinesFor(1, state.staffLinesByStaff, attrs.staffLinesByStaff),
              midiInstrumentsByPart: midiInstrumentsByPartMap.get(part.id),
              theme,
              ...(part.name !== undefined ? { instrumentName: part.name } : {}),
            };
          });
        }
        return northExtentCache;
      };

      // Integration D: draw this measure's own tempo marks ONCE (above the
      // topmost staff, per tempoMarkSide()), never once per staff -- a
      // tempo mark describes the whole system, not one staff of it.
      const measureTempoMarks = drawnTempoMarks.filter(
        (m) => m.partId === part.id && m.measureNumber === measure.number,
      );
      // Phase 55/§19.10: this measure's above-staff TEXT -- chord symbols,
      // `<words>` directions and rehearsal marks -- gathered here so they
      // and the tempo marks share ONE stack rather than each guessing its
      // own height.
      const measureHarmonies =
        config.text.chordSymbolsDisplay === 'off'
          ? []
          : harmonies.filter((h) => h.partId === part.id && h.measureNumber === measure.number);
      const measureDirectionText =
        config.text.wordsDisplay === 'off' && config.text.rehearsalMarksDisplay === 'off'
          ? []
          : partDirections.filter((d) => d.measureNumber === measure.number);
      const measureRehearsals =
        config.text.rehearsalMarksDisplay === 'off'
          ? []
          : measureDirectionText.flatMap((d) =>
              d.rehearsals.map((text) => ({ text, tick: d.tick })),
            );
      const measureWords =
        config.text.wordsDisplay === 'off'
          ? []
          : measureDirectionText.flatMap((d) => d.words.map((text) => ({ text, tick: d.tick })));
      const measureTextNeeds: MeasureTextNeeds = {
        chordSymbols: measureHarmonies.length > 0,
        rehearsalMarks: measureRehearsals.length > 0,
        words: measureWords.length > 0,
      };
      const hasAboveText =
        measureTextNeeds.chordSymbols || measureTextNeeds.rehearsalMarks || measureTextNeeds.words;
      if (measureTempoMarks.length > 0 || hasAboveText) {
        // Use the EXACT same header allowance the note-rendering pass
        // below uses for noteAreaX -- a real, second bug: this used to
        // compute noteAreaX as a FRACTION of the measure's own width
        // (layout.width * 0.25), which is a DIFFERENT coordinate system
        // from the notes' own fixed-allowance formula. As long as a
        // measure stayed near its old default width the two formulas
        // happened to roughly agree, but once a measure is genuinely
        // widened to fit a tempo mark (as this file's own measure 2
        // needs), the fraction-based x grows right along with it,
        // drifting the mark further from where the notes actually start
        // -- exactly the "no visible change" the user reported, since
        // widening the measure and this drift canceled each other out
        // visually.
        const noteAreaX = noteAreaXOf(layout.x, measure.number);
        const noteAreaWidth = layout.x + layout.width - noteAreaX;
        const measureTotalTicks =
          attrs.timeNumerator * (4 / attrs.timeDenominator) * TICKS_PER_QUARTER;
        const { topStaffY } = topStaff();
        const northExtent = topStaffNorthExtent();
        const rows = northTextRows(
          measureTextNeeds,
          theme.sizes,
          config.text,
          measureRehearsals.reduce(
            (height, mark) =>
              Math.max(height, computeRehearsalMarkBox(mark.text, theme.sizes.tempo).height),
            0,
          ),
          // The PART-wide extent, not this measure's: the rows hold one
          // line across the whole part (see northTextRows), so a bar with
          // a high melody note moves nothing and collides with nothing.
          hasAboveText ? partNorthExtent(partIndex) : northExtent,
          theme.style,
        );
        /** The baseline of one row, as an absolute y. */
        const rowY = (offset: number | undefined): number | undefined =>
          offset === undefined ? undefined : topStaffY - offset - rows.shift;
        const chordSymbolY = rowY(rows.chordSymbolOffset);
        const wordsY = rowY(rows.wordsOffset);
        const rehearsalY = rowY(rows.rehearsalOffset);
        const textXFor = (tick: number): number =>
          noteAreaX + (tick / (measureTotalTicks || 1)) * noteAreaWidth;

        // §9.23: chord symbols, centred over the beat their <harmony>
        // begins on, closest to the staff of everything above it.
        if (chordSymbolY !== undefined) {
          for (const harmony of measureHarmonies) {
            // A `<harmony>` with no `<root>` is legal MusicXML (a
            // continuation of the previous symbol) but has no letter to
            // draw, so there is nothing to place.
            if (harmony.rootStep === undefined) continue;
            const layoutOfSymbol = chordSymbolLayout(
              { ...harmony, rootStep: harmony.rootStep },
              theme.sizes.chordSymbol,
            );
            if (layoutOfSymbol.unsupportedKind !== undefined) {
              diagnostics.push(
                diagnostic(
                  'info',
                  'UNSUPPORTED_CHORD_KIND',
                  `A <harmony> with <kind>${layoutOfSymbol.unsupportedKind}</kind> has no ` +
                    "drawable spelling in this engine, so it was not drawn. MusicXML's " +
                    '<kind text="..."> attribute, or one of the named kinds, draws.',
                  { partId: part.id, measureNumber: measure.number },
                ),
              );
              continue;
            }
            if (layoutOfSymbol.parts.length === 0) continue;
            const x = textXFor(harmony.tick);
            svgParts.push(
              renderChordSymbol(layoutOfSymbol, x - layoutOfSymbol.width / 2, chordSymbolY, {
                textFont: theme.textFont,
                musicFont: theme.musicFont,
                fontSize: theme.sizes.chordSymbol,
                color: theme.colorOf('chordSymbol'),
                glyphSource: theme.glyphSource,
              }),
            );
          }
        }

        // §9.21: a `<words>` direction -- "Allegro", "dolce" -- as italic
        // text above the chord symbols, the way an expression mark is
        // printed. `<direction-type><words>` carries no font attributes
        // this engine parses, so italic is the conventional default
        // rather than a statement from the file.
        if (wordsY !== undefined) {
          for (const word of measureWords) {
            svgParts.push(
              renderWords(word.text, textXFor(word.tick), wordsY, {
                fontFamily: theme.textFont,
                fontSize: theme.sizes.tempo,
                color: theme.colorOf('text'),
                anchor: 'middle',
                italic: true,
              }),
            );
          }
        }

        // §9.21: rehearsal marks on top, in a frame, so they read as
        // labels rather than as part of the music.
        if (rehearsalY !== undefined) {
          for (const mark of measureRehearsals) {
            svgParts.push(
              renderRehearsalMark(mark.text, textXFor(mark.tick), rehearsalY, {
                box: computeRehearsalMarkBox(mark.text, theme.sizes.tempo),
                fontFamily: theme.textFont,
                fontSize: theme.sizes.tempo,
                color: theme.colorOf('rehearsalMark'),
                frameColor: theme.colorOf('rehearsalMark'),
              }),
            );
          }
        }

        for (const mark of measureTempoMarks) {
          const dotGlyph = mark.beatUnitDots > 0 ? metronomeDotGlyphName() : undefined;
          const eventX = textXFor(mark.tick);
          svgParts.push(
            renderMetronomeMark(metronomeNoteGlyphName(mark.beatUnit), dotGlyph, mark.perMinute, {
              x: eventX,
              // tempoMarkSide() is always 'above'. The clearance is
              // measured from whatever this measure's content actually
              // reaches (stems and beams included), not from the staff
              // line -- see the note where northExtent is computed -- and
              // then from the TOP of the text band, since the chord
              // symbols now occupy the space immediately above the staff.
              // With text above the staff, the tempo mark clears the whole
              // text stack; with none, it keeps its own long-standing
              // clearance from the measure's content extent.
              //
              // PAGE mode drops the content-extent term: a mark that
              // moves up with each new high note moves the staff down
              // with it (the reserve above is what places the staff), so
              // the line the user clicks is not the line they aimed at.
              // The page's top margin holds the mark instead, and it sits
              // at a fixed height above the staff for the whole session.
              y:
                topStaffY -
                (hasAboveText ? rows.band : northExtentForHeadroom(partIndex)) -
                theme.style.marks.tempoGap,
              color: theme.colorOf('tempo'),
              musicFont: theme.musicFont,
              textFont: theme.textFont,
              fontSize: theme.sizes.tempo,
              noteToEqualsGap: theme.style.marks.tempoNoteToEqualsGap,
              style: theme.style,
              glyphSource: theme.glyphSource,
            }),
          );
        }
      }

      // MusicXML octave-shift spans are above-staff brackets. Draw only
      // matched endpoints; malformed endpoints remain visible through
      // diagnostics. A shift that crosses a system break is drawn as a
      // bracket on each system it covers, the same split a tie or hairpin
      // gets -- otherwise the bracket vanished whenever start and stop
      // landed on different systems.
      for (const span of partOctaveShifts.filter(
        (candidate) => candidate.start.measureNumber === measure.number,
      )) {
        const startX = directionXFor(span.start.measureNumber, span.start.tick);
        const endX = directionXFor(span.stop.measureNumber, span.stop.tick);
        if (startX === undefined || endX === undefined) continue;
        const startSystem =
          placementByMeasureNumber.get(span.start.measureNumber)?.systemIndex ?? 0;
        const endSystem = placementByMeasureNumber.get(span.stop.measureNumber)?.systemIndex ?? 0;
        const topStaffHeight = computeStaffGeometry(
          staffLinesFor(1, attrs.staffLinesByStaff),
        ).height;
        // A "down" shift sounds lower, so its bracket hangs BELOW the
        // staff and hooks UP toward it; an "up" shift is the mirror.
        const side: OctaveShiftSide = span.start.type === 'down' ? 'below' : 'above';
        const metrics = octaveShiftMetrics(undefined, theme.style);
        const bracketY = (systemIndex: number): number => {
          const staffTopY =
            staffBottomY + (systemOrigins[systemIndex]?.systemY ?? 0) - topStaffHeight;
          const staffNearLineY = side === 'above' ? staffTopY : staffTopY + topStaffHeight;
          return staffNearLineY + octaveShiftOffsetFromStaff(side, metrics);
        };
        const label = octaveShiftLabel(span.start.size);
        const bracketThickness = lineWidth(
          theme,
          'bracket',
          'octaveLineThickness',
          ENGRAVING_STYLE.stroke.octaveLine,
        );
        for (const segment of crossSystemSegments(startSystem, endSystem, startX, endX, bracketY)) {
          const { fromX, toX, fromY } = segment;
          if (toX <= fromX) continue;
          svgParts.push(
            renderOctaveShift(computeOctaveShiftGeometry(toX - fromX, label, side, metrics), {
              x: fromX,
              y: fromY,
              thickness: bracketThickness,
              color: theme.colorOf('mark'),
              fontFamily: theme.textFont,
              fontSize: metrics.labelSize,
              labelInset: metrics.labelInset,
              labelLift: metrics.labelLift,
            }),
          );
        }
      }
      staffNumbers.forEach((staffNumber, staffIndex) => {
        const drawSlideFor = (
          note: Note,
          x: number,
          y: number,
          kind: SlideKind,
          stringNumber?: number,
        ): void => {
          const key = `${staffNumber}:${note.voice}:${kind}`;
          const pending = pendingSlidesByVoiceAndStaff.get(key);
          if (note.slideStop === true) {
            if (pending === undefined) {
              diagnostics.push(
                diagnostic(
                  'info',
                  'UNMATCHED_SLIDE_STOP',
                  `A <${kind}> stop has no matching start; no ${kind} was drawn.`,
                  { partId: part.id, measureNumber: measure.number },
                ),
              );
            } else if (!slideEndpointsMatch(pending, note, kind)) {
              diagnostics.push(
                diagnostic(
                  'warning',
                  'SLIDE_ENDPOINT_MISMATCH',
                  `A <${kind}> stop does not match the preceding endpoint (pitch or string); no ${kind} was drawn.`,
                  { partId: part.id, measureNumber: measure.number },
                ),
              );
            } else {
              // A slide that runs off one system and back in on the next is
              // drawn as halves, exactly as a tie or hairpin is. The split
              // itself comes from `geometry/span.ts`, the same one a tie
              // uses; only the ink differs, because a slide's incoming half
              // still lands on the stop note's own y -- a slide between two
              // pitches stays a line between them.
              const startSystemY = systemBounds.get(pending.systemIndex)?.y ?? 0;
              const yFor = (s: number): number =>
                pending.y + ((systemBounds.get(s)?.y ?? 0) - startSystemY);
              const drawSlideSeg = (
                fromX: number,
                fromY: number,
                toX: number,
                toY: number,
              ): string => {
                if (!spanHasWidth({ startX: fromX, endX: toX })) return '';
                return renderSlide(computeSlideShape(fromX, fromY, toX, toY, kind), {
                  color: theme.colorOf('slide'),
                  thickness: lineWidth(
                    theme,
                    undefined,
                    'slideThickness',
                    theme.style.stroke.slide,
                  ),
                });
              };
              const pieces = splitSpanAcrossSystems(
                pending.systemIndex,
                layout.systemIndex,
                pending.x,
                x,
                yFor,
                edgesOfSystem,
              );
              const drawn: string[] = [];
              pieces.forEach((piece, index) => {
                const last = index === pieces.length - 1;
                const markup = drawSlideSeg(
                  piece.fromX,
                  piece.fromY,
                  piece.toX,
                  last ? y : piece.toY,
                );
                if (markup !== '') drawn.push(markup);
              });
              if (drawn.length > 0) svgParts.push(drawn.join('\n'));
            }
            pendingSlidesByVoiceAndStaff.delete(key);
          }
          if (note.slideStart === true)
            pendingSlidesByVoiceAndStaff.set(key, {
              x,
              y,
              kind,
              pitch: note.pitch,
              ...(stringNumber !== undefined ? { stringNumber } : {}),
              measureNumber: measure.number,
              systemIndex: layout.systemIndex,
            });
        };
        // Integration A: THIS staff's own clef, not the part's first clef --
        // using attrs.clefSign for every staff is exactly what collapsed a
        // piano's bass staff onto its treble staff. Falls back to staff 1's
        // clef (then the parser's own default) when a file declares fewer
        // clefs than it does staves.
        const startState = stateAtTick(0);
        const staffClef = clefSpecAt(startState, staffNumber);
        const { clefDef, keySigClefName } = mapClef(staffClef.sign, staffClef.line);
        // Integration B: this staff's own line count, straight from the
        // file's <staff-details><staff-lines> (tab = 6, most = 5). Threaded
        // onto every RenderCtx below so ledger lines, stems and rest
        // defaults position against THIS staff's own lines rather than a
        // hardcoded 5 -- a 1-, 3-, 4- or 6-line pitched staff now places
        // its notes correctly. A tab staff's notes are skipped entirely
        // (see the UNSUPPORTED_CLEF diagnostic), so its own line count only
        // reaches the staff geometry and the tab note path.
        const staffLines = staffLinesFor(staffNumber, attrs.staffLinesByStaff);
        const staffGeometry = computeStaffGeometry(
          staffLines,
          clefDef.name === 'tab' ? TAB_LINE_DISTANCE : 1,
        );
        const bottomY = staffBottomY + systemY + staffOffsetFor(partIndex, staffIndex);
        // Phase 51/§18.3: every staff line this render actually drew, for
        // the skyline overlay to hang its per-staff envelopes on.
        staffBottomYs.add(bottomY);
        staffTopYs.add(bottomY - staffGeometry.height);
        {
          const key = extentKey(layout.systemIndex, partIndex);
          const top = bottomY - staffGeometry.height;
          const known = partExtentBySystem.get(key);
          if (known === undefined) partExtentBySystem.set(key, { top, bottom: bottomY });
          else {
            known.top = Math.min(known.top, top);
            known.bottom = Math.max(known.bottom, bottomY);
          }
        }

        svgParts.push(
          renderStaff(staffGeometry, {
            x: layout.x,
            y: bottomY,
            width: layout.width,
            color: theme.colorOf('staff'),
            thickness: lineWidth(
              theme,
              'staff',
              'staffLineThickness',
              ENGRAVING_STYLE.staff.lineWidth,
            ),
          }),
        );

        // Integration J: §9.21's dynamics and hairpins for THIS staff of
        // this measure. Drawn before the notes so a notehead is never
        // hidden behind a mark; both sit clear of the staff anyway.
        {
          const topLineY = bottomY - staffGeometry.height;
          const markY = (placement: 'above' | 'below'): number =>
            placement === 'above'
              ? topLineY - theme.style.marks.dynamicGap
              : bottomY + theme.style.marks.dynamicGap;

          for (const pedal of partDirections
            .filter((d) => d.measureNumber === measure.number && d.staff === staffNumber)
            .flatMap((d) =>
              d.pedals.map((p) => ({ p, x: directionXFor(d.measureNumber, d.tick) })),
            )) {
            if (pedal.x === undefined) continue;
            const glyph = pedal.p.type === 'stop' ? 'keyboardPedalUp' : 'keyboardPedalPed';
            svgParts.push(
              renderMark(glyph, {
                x: pedal.x,
                y: bottomY + theme.style.marks.dynamicGap,
                color: theme.colorOf('text'),
                fontFamily: theme.musicFont,
                glyphSource: theme.glyphSource,
              }),
            );
          }
          const pedalMetricsHere = pedalMetrics(undefined, theme.style);
          const pedalThickness = lineWidth(
            theme,
            undefined,
            'pedalLineThickness',
            ENGRAVING_STYLE.stroke.pedalLine,
          );
          for (const span of pedalSpansByMeasure.get(measure.number) ?? []) {
            if (span.staff !== staffNumber) continue;
            const pedalY = pedalLineY(bottomY, pedalMetricsHere);
            const yForSystem = (systemIndex: number): number =>
              pedalY + ((systemOrigins[systemIndex]?.systemY ?? 0) - systemY);
            const shapes = crossSystemSegments(
              span.startSystem,
              span.endSystem,
              span.startX,
              span.endX,
              yForSystem,
            );
            // The inset applies once, to the span's real start; a
            // cross-system split begins at the system's own left edge and
            // must not be pushed in again, or the two halves stop meeting.
            shapes.forEach((segment, index) => {
              if (!spanHasWidth({ startX: segment.fromX, endX: segment.toX })) return;
              const shape = computePedalLineShape(
                index === 0 ? segment.fromX : segment.fromX - pedalMetricsHere.startInset,
                segment.toX,
                segment.fromY,
                pedalMetricsHere,
              );
              svgParts.push(
                renderPedalLine(shape, {
                  thickness: pedalThickness,
                  color: theme.colorOf('text'),
                }),
              );
            });
          }

          for (const d of partDirections) {
            if (d.measureNumber !== measure.number || d.staff !== staffNumber) continue;
            if (d.dynamics.length === 0) continue;
            const x = directionXFor(d.measureNumber, d.tick);
            if (x === undefined) continue;
            // §9.21's default is 'below'; a file that states its own
            // placement is believed instead, the same way Phase 35
            // already lets an explicit <stem> or <notehead> win over
            // this engine's own convention.
            const y = markY(d.placement ?? dynamicSide());
            // Several <dynamics> children in one element are ONE compound
            // marking ("sf" + "p" = sfp), so they are laid out left to
            // right rather than stacked on one spot.
            let cursor = x;
            for (const level of d.dynamics) {
              const glyphName = dynamicGlyphName(level);
              svgParts.push(
                renderMark(glyphName, {
                  x: cursor,
                  y,
                  color: theme.colorOf('dynamic'),
                  fontFamily: theme.musicFont,
                  glyphSource: theme.glyphSource,
                }),
              );
              cursor += glyphWidthOf(glyphName);
            }
          }

          for (const span of wedgeSpansByMeasure.get(measure.number) ?? []) {
            if (span.staff !== staffNumber) continue;
            const baseY = markY(dynamicSide());
            const drawHairpin = (fromX: number, toX: number, y: number): string => {
              if (!spanHasWidth({ startX: fromX, endX: toX })) return '';
              return renderHairpin(computeHairpinShape(fromX, toX, y, span.kind, theme.style), {
                thickness: lineWidth(
                  theme,
                  'wedge',
                  'hairpinThickness',
                  theme.style.stroke.hairpin,
                ),
                color: theme.colorOf('hairpin'),
              });
            };
            if (span.startSystem === span.endSystem) {
              svgParts.push(drawHairpin(span.startX, span.endX, baseY));
            } else {
              const yFor = (s: number): number => baseY + ((systemBounds.get(s)?.y ?? 0) - systemY);
              const split = crossSystemHalves(
                span.startSystem,
                span.endSystem,
                span.startX,
                span.endX,
                yFor,
                drawHairpin,
              );
              if (split !== '') svgParts.push(split);
            }
          }
        }

        const isFirstMeasureOfPart = i === 0;
        const { clefChanged, keyChanged, timeChanged } = headerChangesBetween(previousAttrs, attrs);

        // ONE header layout, from `layout/header.ts` -- the same call
        // `headerWidths` makes, so the room reserved and the ink drawn in
        // it cannot come apart. `headerWidths` reserves past whatever
        // barline is drawn at this measure's own left edge, which extends
        // RIGHT into the measure; the clef used to be drawn on top of it,
        // so the dots of a repeat-begin on measure 1 landed inside the
        // percussion clef.
        const drawsKeySignature =
          (isSystemStart || keyChanged) && attrs.fifths !== 0 && clefDef.takesKeySignature;
        let keyAccidentalCountForHeader = 0;
        let keySignatureError: string | undefined;
        if (drawsKeySignature) {
          try {
            keyAccidentalCountForHeader = keySignatureAccidentals(
              attrs.fifths,
              keySigClefName,
            ).length;
          } catch (err) {
            // An unsupported clef draws nothing, so it must reserve nothing
            // either. The throw is KEPT, though: reserving zero width makes
            // `keySignatureX` undefined, which skips the drawing block below
            // -- and that block is where the warning lived. Dropping the
            // error here is what made an unengravable key signature vanish
            // with no diagnostic at all, despite the warning being written.
            keyAccidentalCountForHeader = 0;
            keySignatureError = errorMessage(err);
          }
        }
        const headerLayout = computeSystemHeader(
          {
            openingBarlineWidth: openingBarlineAllowance(measure.number),
            drawsClef: isSystemStart || clefChanged,
            drawsKeySignature: drawsKeySignature && keyAccidentalCountForHeader > 0,
            keyAccidentalCount: keyAccidentalCountForHeader,
            drawsTimeSignature: isFirstMeasureOfPart || timeChanged,
          },
          theme.style,
        );
        if (headerLayout.clefX !== undefined) {
          svgParts.push(
            renderClef(clefDef, {
              x: layout.x + headerLayout.clefX,
              // Integration A bug fix: a clef glyph belongs on the line it names
              // (gClef on G, fClef on F), not on the staff's bottom line.
              // Passing bottomY alone drew every clef too low -- barely
              // noticeable for treble (1 space) but glaring for bass (3).
              //
              // `glyphY` is a staff POSITION, so it is scaled by this
              // staff's own line distance: identity for every unit-spacing
              // staff, but a tab staff spaces its lines 1.5 apart, and its
              // clef must sit at the centre of THAT staff.
              y: bottomY + clefDef.glyphY * staffGeometry.lineDistance,
              color: theme.colorOf('clef'),
              fontFamily: theme.musicFont,
              glyphSource: theme.glyphSource,
            }),
          );
        }

        // A key signature is drawn only on a staff that HAS a key --
        // `clefDef.takesKeySignature`, which is false for tab (says which
        // fret, not which pitch) and for percussion (a drum staff has no
        // key), and true everywhere else. NOT `positionsByPitch`: a
        // percussion clef does position by pitch, since it maps
        // `<unpitched>` display-step/octave through treble's reference
        // line, so that predicate would have kept the bug on drum staves.
        //
        // Found in the final end-to-end review, on the user's own guitar
        // file: it drew an F# on the TAB staff.
        if (headerLayout.keySignatureX !== undefined) {
          try {
            const accidentals = keySignatureAccidentals(attrs.fifths, keySigClefName);
            svgParts.push(
              renderKeySignature(accidentals, {
                x: layout.x + headerLayout.keySignatureX,
                spacing: theme.style.header.keySignatureAdvance,
                staffBottomY: bottomY,
                color: theme.colorOf('keySignature'),
                fontFamily: theme.musicFont,
                glyphSource: theme.glyphSource,
              }),
            );
          } catch (err) {
            diagnostics.push(
              diagnostic('warning', 'UNSUPPORTED_KEY_SIGNATURE_CLEF', errorMessage(err), {
                partId: part.id,
                measureNumber: measure.number,
              }),
            );
          }
        } else if (keySignatureError !== undefined) {
          // The signature was asked for but could not be built, so no width
          // was reserved and the block above never ran. Report it here
          // instead of letting the file's key signature disappear silently.
          diagnostics.push(
            diagnostic('warning', 'UNSUPPORTED_KEY_SIGNATURE_CLEF', keySignatureError, {
              partId: part.id,
              measureNumber: measure.number,
            }),
          );
        }

        // A time signature, unlike a clef or key signature, is NOT
        // restated at each system start -- only where it actually changes
        // (and at the very start of the part).
        if (headerLayout.timeSignatureX !== undefined) {
          try {
            // STATUS C3/§9.4: an additive meter is DRAWN as the file
            // wrote it ("3+2+2") while every tick calculation keeps using
            // the numeric total (7). Phase 12 could already render this;
            // the parser only started supplying it with Phase 35 Tier 2.
            const sig = timeSignature(attrs.timeNumerator, attrs.timeDenominator, {
              ...(attrs.timeNumeratorDisplay !== undefined
                ? { numeratorDisplay: attrs.timeNumeratorDisplay }
                : {}),
              ...(attrs.timeSymbol !== undefined ? { symbol: attrs.timeSymbol } : {}),
            });
            svgParts.push(
              renderTimeSignature(sig, {
                x: layout.x + headerLayout.timeSignatureX,
                staffBottomY: bottomY,
                color: theme.colorOf('timeSignature'),
                fontFamily: theme.musicFont,
                style: theme.style,
                glyphSource: theme.glyphSource,
              }),
            );
          } catch (err) {
            diagnostics.push(
              diagnostic('warning', 'INVALID_TIME_SIGNATURE', errorMessage(err), {
                partId: part.id,
                measureNumber: measure.number,
              }),
            );
          }
        }

        let accidentalState: AccidentalState = createAccidentalState(attrs.fifths);
        let activeFifths = attrs.fifths;

        if (clefDef.positionsByPitch) {
          const ctx: RenderCtx = {
            clefDef,
            measureBottomY: bottomY,
            staffLines,
            midiInstrumentsByPart,
            theme,
            ...(part.name !== undefined ? { instrumentName: part.name } : {}),
            ...(fileDefaults !== undefined ? { fileDefaults } : {}),
          };
          // Phase 43/44 wiring: the header allowance every measure reserves
          // (see computeMeasureLayout), not a fraction of this measure's
          // own (now content-driven, no longer fixed) width.
          // `noteAreaXOf` is the score-wide maximum across every part and
          // staff, so it is already at least this staff's own cursorX --
          // the Math.max that used to live here only ever compensated for
          // the constant being too small.
          const noteAreaX = noteAreaXOf(layout.x, measure.number);
          const measureLayout = measureLayoutsByNumber.get(measure.number);
          const ctxAtTick = (tick: number): RenderCtx =>
            ctxOfStaffAtTick(staffNumber, tick, bottomY);
          /**
           * §N.2: the same ctx for ANY staff of this part. A cross-staff beam
           * group is drawn once, on its home staff, but its members sit on
           * other staves -- each of those needs its own clef, line count and
           * origin, which is exactly what this builds.
           */
          const ctxOfStaffAtTick = (
            staffNo: number,
            tick: number,
            staffBottom: number,
          ): RenderCtx => {
            const state = stateAtTick(tick);
            const spec = clefSpecAt(state, staffNo);
            return {
              clefDef: mapClef(spec.sign, spec.line).clefDef,
              measureBottomY: staffBottom,
              staffLines:
                state.staffLinesByStaff[staffNo] ?? staffLinesFor(staffNo, attrs.staffLinesByStaff),
              midiInstrumentsByPart,
              theme,
              ...(part.name !== undefined ? { instrumentName: part.name } : {}),
              ...(fileDefaults !== undefined ? { fileDefaults } : {}),
            };
          };
          /** The origin of another staff of this part, in this measure's system. */
          const staffBottomOf = (staffNo: number): number =>
            staffNo === staffNumber
              ? bottomY
              : staffBottomY + systemY + staffOffsetFor(partIndex, staffNo - 1);
          for (const transition of attributeTransitions) {
            if (transition.staffNumber !== staffNumber) continue;
            const tickX = measureLayout?.positionsByTick.get(transition.tick);
            if (tickX === undefined) continue;
            const {
              layout: change,
              naturals,
              accidentals,
              newClef,
              keyError,
            } = midSystemChangeOf(transition);
            const changeWidth = change.width > 0 ? change.width + change.pad : 0;
            if (changeWidth <= 0) continue;
            const groupX = noteAreaX + tickX - changeWidth;
            const changeX = (dx: number): number => groupX + dx;

            if (change.clefX !== undefined) {
              svgParts.push(
                renderClef(newClef.clefDef, {
                  x: changeX(change.clefX),
                  y: bottomY + newClef.clefDef.glyphY * staffGeometry.lineDistance,
                  color: theme.colorOf('clef'),
                  fontFamily: theme.musicFont,
                  glyphSource: theme.glyphSource,
                }),
              );
            }

            if (change.naturalsX !== undefined) {
              svgParts.push(
                renderCancellationNaturals(naturals, {
                  x: changeX(change.naturalsX),
                  spacing: theme.style.header.keySignatureAdvance,
                  staffBottomY: bottomY,
                  color: theme.colorOf('keySignature'),
                  fontFamily: theme.musicFont,
                  glyphSource: theme.glyphSource,
                }),
              );
            }

            if (change.keySignatureX !== undefined) {
              svgParts.push(
                renderKeySignature(accidentals, {
                  x: changeX(change.keySignatureX),
                  spacing: theme.style.header.keySignatureAdvance,
                  staffBottomY: bottomY,
                  color: theme.colorOf('keySignature'),
                  fontFamily: theme.musicFont,
                  glyphSource: theme.glyphSource,
                }),
              );
            }

            // A key change this engine cannot engrave is still reported: a
            // silent drop hides that the file asked for something missing.
            if (keyError !== undefined) {
              diagnostics.push(
                diagnostic('warning', 'UNSUPPORTED_KEY_SIGNATURE_CLEF', keyError, {
                  partId: part.id,
                  measureNumber: measure.number,
                }),
              );
            }

            if (change.timeSignatureX !== undefined) {
              try {
                const sig = timeSignature(
                  transition.current.timeNumerator,
                  transition.current.timeDenominator,
                  {
                    ...(transition.current.timeNumeratorDisplay !== undefined
                      ? { numeratorDisplay: transition.current.timeNumeratorDisplay }
                      : {}),
                    ...(transition.current.timeSymbol !== undefined
                      ? { symbol: transition.current.timeSymbol }
                      : {}),
                  },
                );
                svgParts.push(
                  renderTimeSignature(sig, {
                    x: changeX(change.timeSignatureX),
                    staffBottomY: bottomY,
                    color: theme.colorOf('timeSignature'),
                    fontFamily: theme.musicFont,
                    style: theme.style,
                    glyphSource: theme.glyphSource,
                  }),
                );
              } catch (err) {
                diagnostics.push(
                  diagnostic('warning', 'INVALID_TIME_SIGNATURE', errorMessage(err), {
                    partId: part.id,
                    measureNumber: measure.number,
                  }),
                );
              }
            }
          }
          // §9.14: forced stem direction only applies once a staff genuinely
          // has multiple voices sharing it -- a single voice keeps ordinary
          // automatic direction (renderNoteOrRest/renderChord/renderBeamGroup
          // all fall back to automatic when this is undefined).
          //
          // Counted on THIS STAFF, not across the measure. A grand staff
          // is one Measure with two voices in it -- the right hand's and
          // the left hand's -- and they share no staff at all, so
          // nothing about them is a two-voice situation. Counting the
          // measure's voices instead forced every treble stem up and
          // every bass stem down, overriding the <stem> the file itself
          // states for each note, and pushed every rest a staff space
          // off the middle line, where the file's own `default-y` says
          // it belongs. Two voices on one staff still get the rule,
          // which is the case the rule is for.
          const voicesOnThisStaff = new Set(
            measure.voices
              .filter((v) => v.events.some((e) => (e.staff ?? 1) === staffNumber))
              .map((v) => v.id),
          );
          const isMultiVoice = voicesOnThisStaff.size > 1;
          // Integration K/§9.14: computed once per (measure, staff),
          // because a collision is by definition a fact ABOUT two voices
          // and cannot be seen from inside either one's own loop.
          const collisionOffsets = computeVoiceCollisionOffsets(
            measure,
            staffNumber,
            ctxAtTick,
            theme.style,
          );
          // Integration U: and the same for rests, which move out of the
          // other voice's way vertically rather than horizontally.
          const restPushes = computeRestClearanceOffsets(
            measure,
            staffNumber,
            ctxAtTick,
            theme.style,
          );
          // The id comes from notationEventId, the SAME function the playback
          // event stream builds its noteIds from (§17.1). One helper is shared
          // by consolidated drum attacks and ordinary per-voice rendering.
          const withEventId = (svg: string, voiceId: number, eventIndex: number): string =>
            svgGroup([svg], {
              'data-id': notationEventId(part.id, measure.number, voiceId, eventIndex),
            });
          const drumAttackEvents = collectDrumAttackEvents(measure, staffNumber);
          const unifyQuarterDrumBeams = shouldUnifyQuarterDrumBeams(
            measure,
            staffNumber,
            drumAttackEvents,
          );
          // In mixed voices, a shared attack used to be drawn in its own beam
          // group, splitting the continuous quarter-note hand run around it.
          // For the narrowly-defined full-staff groove, send every attack
          // through that shared renderer; otherwise preserve the old behavior.
          const sharedDrumEvents = unifyQuarterDrumBeams
            ? drumAttackEvents
            : drumAttackEvents.filter(
                (group) => new Set(group.members.map((member) => member.voiceId)).size > 1,
              );
          const sharedDrumEventKeys = new Set(
            sharedDrumEvents.flatMap((group) =>
              group.members.map((member) => `${member.voiceId}:${member.index}`),
            ),
          );
          if (sharedDrumEvents.length > 0) {
            const sharedTotalTicks = Math.max(
              1,
              ...measure.voices.map((voice) => totalTicks(voice.events)),
            );
            const sharedXs = sharedDrumEvents.map((group) => {
              const realX = measureLayout?.positionsByTick.get(group.tick);
              return realX !== undefined
                ? noteAreaX + realX
                : noteAreaX +
                    (group.tick / sharedTotalTicks) * (layout.x + layout.width - noteAreaX);
            });
            const sharedBeamableEvents = sharedDrumEvents.map((group) => ({
              durationType: group.event.duration.type,
              isRest: false,
              ...(group.event.duration.type === 'quarter' ? { forceBeam: true } : {}),
            }));
            const sharedGroups = groupBeams(
              sharedBeamableEvents,
              sharedDrumEvents.map((group) => group.tick),
              attrs.timeNumerator,
              attrs.timeDenominator,
            );
            const sharedBeamedIndices = beamedEventIndices(sharedGroups);
            const sharedGroupByFirstIndex = new Map<number, (typeof sharedGroups)[number]>();
            for (const group of sharedGroups) {
              const firstIndex = group.eventIndices[0];
              if (firstIndex !== undefined) sharedGroupByFirstIndex.set(firstIndex, group);
            }
            sharedDrumEvents.forEach((group, index) => {
              if (sharedBeamedIndices.has(index)) {
                const beamGroup = sharedGroupByFirstIndex.get(index);
                if (beamGroup === undefined) return;
                const groupEvents = beamGroup.eventIndices
                  .map((memberIndex) => sharedDrumEvents[memberIndex]?.event)
                  .filter((event): event is Chord => event !== undefined);
                const groupXs = beamGroup.eventIndices.map(
                  (memberIndex) => sharedXs[memberIndex] ?? 0,
                );
                const firstIndex = beamGroup.eventIndices[0] ?? index;
                const firstTick = sharedDrumEvents[firstIndex]?.tick ?? group.tick;
                const fifths = stateAtTick(firstTick).fifths;
                const { memberSvgs, beamSvg } = renderBeamGroup(
                  groupEvents,
                  groupXs,
                  ctxAtTick(firstTick),
                  createAccidentalState(fifths),
                  fifths,
                  groupEvents.map(() => fifths),
                  theme.beamStyle,
                  'up',
                );
                memberSvgs.forEach((memberSvg, memberIndex) => {
                  const attackIndex = beamGroup.eventIndices[memberIndex];
                  const attack =
                    attackIndex !== undefined ? sharedDrumEvents[attackIndex] : undefined;
                  const source = attack?.members.length === 1 ? attack.members[0] : undefined;
                  svgParts.push(
                    source !== undefined
                      ? withEventId(memberSvg, source.voiceId, source.index)
                      : memberSvg,
                  );
                });
                svgParts.push(beamSvg);
                return;
              }
              const fifths = stateAtTick(group.tick).fifths;
              const { svg } = renderChord(
                group.event,
                sharedXs[index] ?? 0,
                ctxAtTick(group.tick),
                createAccidentalState(fifths),
                'up',
              );
              const source = group.members.length === 1 ? group.members[0] : undefined;
              svgParts.push(
                source !== undefined
                  ? withEventId(
                      scaleCueSvg(
                        svg,
                        group.event,
                        sharedXs[index] ?? 0,
                        ctxAtTick(group.tick).measureBottomY,
                        ctx.theme.style,
                        fileDefaults,
                      ),
                      source.voiceId,
                      source.index,
                    )
                  : scaleCueSvg(
                      svg,
                      group.event,
                      sharedXs[index] ?? 0,
                      ctxAtTick(group.tick).measureBottomY,
                      ctx.theme.style,
                      fileDefaults,
                    ),
              );
            });
          }

          for (const voice of measure.voices) {
            const forcedDirection = isMultiVoice ? voiceForcedDirection(voice.id) : undefined;
            const tieKey = `${staffNumber}:${voice.id}`;
            let pendingSlursForVoice = pendingSlursByVoiceAndStaff.get(tieKey);
            if (pendingSlursForVoice === undefined) {
              pendingSlursForVoice = new Map<number, SlurStart>();
              pendingSlursByVoiceAndStaff.set(tieKey, pendingSlursForVoice);
            }
            let pendingWavyForVoice = pendingWavyLinesByVoiceAndStaff.get(tieKey);
            if (pendingWavyForVoice === undefined) {
              pendingWavyForVoice = new Map<number, SlurStart>();
              pendingWavyLinesByVoiceAndStaff.set(tieKey, pendingWavyForVoice);
            }
            const restOffset = isMultiVoice
              ? voiceRestOffset(voice.id, theme.style) + (restPushes.get(voice.id) ?? 0)
              : 0;
            const starts = eventStartTicks(voice.events);
            const total = totalTicks(voice.events) || 1;
            // Phase 43/44 wiring: a real, content-driven position for every
            // tick that has an event ANYWHERE in the measure (computed once,
            // shared across every voice and staff of this measure -- see
            // computeMeasureLayout). Falls back to the old tick-fraction
            // formula only if this measure had no notes at all to build a
            // real map from (computeMeasureLayout's own empty-measure case).
            const fallbackNoteAreaWidth = layout.x + layout.width - noteAreaX;
            const eventXs = voice.events.map((_, idx) => {
              const startTick = starts[idx] ?? 0;
              const realX = measureLayout?.positionsByTick.get(startTick);
              const baseX =
                realX !== undefined
                  ? noteAreaX + realX
                  : noteAreaX + (startTick / total) * fallbackNoteAreaWidth;
              // §9.14's shift is applied to the event's x itself, so the
              // notehead, its accidental, its ledger lines, its stem and
              // any tie/slur anchored to it all move together -- exactly
              // what §9.14 requires ("its own ledger lines / accidental,
              // which move with it").
              return baseX + (collisionOffsets.get(`${voice.id}:${startTick}`) ?? 0);
            });
            // A grace run shares its principal's tick, so every grace in
            // it would otherwise draw on the principal's own x. Spread
            // them across the leading space the spacing pass reserved.
            applyGraceRunOffsets(voice.events, starts, eventXs, graceNoteStep(ctx.theme.style));

            // Phase 23 grouping: treat a rest, a chord, OR a grace note as
            // breaking a beamable run. Chords aren't supported by
            // renderBeamGroup yet (documented scope limit). Grace notes draw
            // as one precomposed Phase 34 glyph with the flag/stem already
            // baked in -- they must never be swept into an ordinary beam
            // group alongside real notes, which is exactly what happened
            // before this check existed: a real MusicXML fixture with two
            // grace notes immediately preceding a beamed triplet produced a
            // single 5-note beam group (2 grace + 3 real), silently drawing
            // the grace notes as if they were ordinary noteheads and never
            // reaching the grace-note rendering branch below at all.
            const beamableEvents = voice.events.map((event, eventIndex) => {
              // Integration M: a CHORD is beamable now. It used to be
              // lumped in with rests here, which broke every beam run a
              // chord sat in -- on a drum chart, where hi-hat + snare
              // struck together IS a chord, that was most of them.
              const beamSource =
                event.kind === 'chord' ? event.notes[0] : event.kind === 'note' ? event : undefined;
              // Drum attacks consumed by the consolidated attack pass above
              // must break this voice-local run so they are not drawn twice.
              const isRest =
                event.kind === 'rest' ||
                (event.kind === 'note' && event.isGrace === true) ||
                sharedDrumEventKeys.has(`${voice.id}:${eventIndex}`);
              // §10.4/§10.8: the file's own level-1 <beam>, when it wrote
              // one. A chord's <beam> lives on its first note, exactly
              // where MusicXML puts it.
              const level1 = isRest ? undefined : beamSource?.beams?.find((b) => b.number === 1);
              // 44130 and similar drum exports use quarter durations for
              // continuous drum patterns but the target engraving still
              // draws shared beams over those runs. Apply this only to
              // unpitched drum events; pitched quarter-note passages remain
              // standard notation. This deliberately covers both hand and
              // foot voices, including kick and left-foot hi-hat.
              const isUnpitchedDrumEvent =
                event.duration.type === 'quarter' &&
                (event.kind === 'note'
                  ? event.pitch.kind === 'unpitched'
                  : event.kind === 'chord'
                    ? event.notes.length > 0 &&
                      event.notes.every((note) => note.pitch.kind === 'unpitched')
                    : false);
              return {
                durationType: event.duration.type,
                isRest,
                ...(level1 !== undefined ? { beamValue: level1.value } : {}),
                ...(isUnpitchedDrumEvent ? { forceBeam: true } : {}),
              };
            });
            // §10.8: a file that states its own beaming is the authority
            // on it. Only when NO note in this voice gave a level-1 hint
            // does Phase 23's time-signature inference decide instead.
            const groups = groupBeamsWithAttributeChanges(
              beamableEvents,
              starts,
              attributeTransitions,
              stateAtTick,
            );
            const beamedIndices = beamedEventIndices(groups);
            const groupByFirstIndex = new Map<number, (typeof groups)[number]>();
            for (const group of groups) {
              const firstIndex = group.eventIndices[0];
              if (firstIndex !== undefined) groupByFirstIndex.set(firstIndex, group);
            }

            // Integration I: every drawn event's geometry, keyed by its
            // own index in this voice, for the span pass below.
            const anchorByIndex = new Map<number, EventAnchor>();
            voice.events.forEach((event, idx) => {
              // Integration A: a multi-staff part's voices carry events for
              // EVERY staff; this pass draws only the ones belonging to the
              // staff currently being rendered. An event with no <staff> is
              // staff 1, matching MusicXML's own default. Note the x
              // positions were computed from ALL events above, deliberately
              // -- both staves of a grand staff share one horizontal
              // timeline, so a bass note stays aligned under the treble note
              // it sounds with.
              const eventStaff = event.staff ?? 1;
              if (sharedDrumEventKeys.has(`${voice.id}:${idx}`)) return;
              const eventX = eventXs[idx] ?? 0;
              const eventTick = starts[idx] ?? 0;
              const eventAttributes = stateAtTick(eventTick);
              // Only a note this pass actually DRAWS moves the accidental
              // cursor: an event of the other staff passing through here (a
              // cross-staff member, or any event of a grand staff's lower
              // voice) must not reset this staff's state behind its back.
              if (eventStaff === staffNumber && eventAttributes.fifths !== activeFifths) {
                activeFifths = eventAttributes.fifths;
                accidentalState = createAccidentalState(activeFifths);
              }
              const eventCtx = ctxAtTick(eventTick);
              if (!eventCtx.clefDef.positionsByPitch) return;

              // Defense in depth: grace notes are already excluded from
              // `beamableEvents` above, so `beamedIndices` should never
              // contain one -- but route them to their own path
              // unconditionally regardless, rather than relying solely on
              // that upstream exclusion holding forever.
              const isGraceNote = event.kind === 'note' && event.isGrace === true;

              if (!isGraceNote && beamedIndices.has(idx)) {
                const group = groupByFirstIndex.get(idx);
                if (group === undefined) return; // a non-first member of an already-rendered group
                // §N.2: a cross-staff group is drawn ONCE, in the pass of the
                // staff its beam belongs to -- not in the pass of its first
                // member, which is what used to leave a borrowed notehead
                // either drawn twice or not at all.
                const groupNotesForStaff = group.eventIndices
                  .map((i) => voice.events[i])
                  .filter(
                    (e): e is Note | Chord =>
                      e !== undefined && (e.kind === 'note' || e.kind === 'chord'),
                  );
                const homeStaff = beamHomeStaff(groupNotesForStaff);
                if (homeStaff !== staffNumber) return;
                // The indices, the notes and the x positions are all
                // derived from ONE filtered list. They used to be derived
                // separately -- `groupNotes` filtered to real notes while
                // `groupXs` mapped every index unfiltered -- so any group
                // member that was not a plain Note would have silently
                // shifted every following note onto the wrong x. Nothing
                // can currently put a non-note in a group, which is
                // exactly why the misalignment would have been so hard to
                // find if something ever did.
                const groupIndices = group.eventIndices.filter((i) => {
                  const kind = voice.events[i]?.kind;
                  return kind === 'note' || kind === 'chord';
                });
                const groupNotes = groupIndices
                  .map((i) => voice.events[i])
                  .filter(
                    (e): e is Note | Chord =>
                      e !== undefined && (e.kind === 'note' || e.kind === 'chord'),
                  );
                const groupXs = groupIndices.map((i) => eventXs[i] ?? 0);
                const {
                  memberSvgs,
                  beamSvg,
                  newAccidentalState,
                  anchors: groupAnchors,
                } = renderBeamGroup(
                  groupNotes,
                  groupXs,
                  eventCtx,
                  accidentalState,
                  activeFifths,
                  groupIndices.map((groupIndex) => stateAtTick(starts[groupIndex] ?? 0).fifths),
                  theme.beamStyle,
                  forcedDirection,
                  // Every member is drawn on its OWN staff; the group's beam
                  // stays on `eventCtx`'s (see `beamHomeStaff`).
                  groupNotes.map((member, memberIndex) => {
                    const groupIndex = groupIndices[memberIndex] ?? 0;
                    return ctxOfStaffAtTick(
                      member.staff ?? 1,
                      starts[groupIndex] ?? 0,
                      staffBottomOf(member.staff ?? 1),
                    );
                  }),
                );
                groupAnchors.forEach((anchor, memberIndex) => {
                  const eventIndex = groupIndices[memberIndex];
                  if (eventIndex !== undefined) anchorByIndex.set(eventIndex, anchor);
                });
                // §9.15: a tie between two members of the SAME beam group
                // is a short curve between their noteheads, so it is drawn
                // from the group's own member anchors -- which is why the
                // group is rendered before this pass runs. The beam itself
                // belongs to no single member, so its geometry never enters
                // the tie; only the two noteheads' x and staff position do.
                //
                // A member whose tie leaves the group (the last member, or
                // one whose successor is a rest/chord/a different pitch)
                // leaves its anchor pending for the next event instead of
                // being dropped, and a tie arriving from before the group
                // lands on the group's first member.
                const groupFirstAnchor = groupAnchors[0];
                const groupFirstIndex = groupIndices[0];
                const groupFirstEvent =
                  groupFirstIndex === undefined ? undefined : voice.events[groupFirstIndex];
                const arrivingTie = pendingTiesByVoiceAndStaff.get(tieKey);
                if (arrivingTie !== undefined) {
                  const arrivingX = groupXs[0];
                  if (
                    groupFirstEvent?.kind === 'note' &&
                    groupFirstEvent.tieStop &&
                    groupFirstAnchor !== undefined &&
                    arrivingX !== undefined &&
                    tiePitchesMatch(arrivingTie.pitch, groupFirstEvent.pitch)
                  ) {
                    svgParts.push(
                      renderTie(
                        computeTieShape(
                          arrivingTie.x + noteheadWidth(arrivingTie.noteheadGlyph),
                          arrivingX,
                          arrivingTie.y,
                          tieSide(arrivingTie.direction),
                          theme.style,
                        ),
                        {
                          color: theme.colorOf('tie'),
                          midpointThickness: lineWidth(
                            theme,
                            'tieMiddle',
                            'tieMidpointThickness',
                            theme.style.slur.tieMidWidth,
                          ),
                          endThickness: theme.style.slur.tieEndWidth,
                        },
                      ),
                    );
                  }
                  pendingTiesByVoiceAndStaff.delete(tieKey);
                }
                groupIndices.forEach((eventIndex, memberIndex) => {
                  const memberEvent = voice.events[eventIndex];
                  const memberAnchor = groupAnchors[memberIndex];
                  if (memberEvent?.kind !== 'note' || memberAnchor === undefined) return;
                  if (!memberEvent.tieStart) return;
                  const memberX = groupXs[memberIndex];
                  if (memberX === undefined) return;
                  const nextIndex = groupIndices[memberIndex + 1];
                  const nextEvent = nextIndex === undefined ? undefined : voice.events[nextIndex];
                  const nextAnchor = groupAnchors[memberIndex + 1];
                  const nextX = nextIndex === undefined ? undefined : groupXs[memberIndex + 1];
                  if (
                    nextEvent?.kind === 'note' &&
                    nextAnchor !== undefined &&
                    nextX !== undefined &&
                    nextEvent.tieStop &&
                    tiePitchesMatch(memberEvent.pitch, nextEvent.pitch)
                  ) {
                    svgParts.push(
                      renderTie(
                        computeTieShape(
                          memberX + noteheadWidth(memberAnchor.noteheadGlyph),
                          nextX,
                          eventCtx.measureBottomY + memberAnchor.topPosition,
                          tieSide(memberAnchor.direction),
                          theme.style,
                        ),
                        {
                          color: theme.colorOf('tie'),
                          midpointThickness: lineWidth(
                            theme,
                            'tieMiddle',
                            'tieMidpointThickness',
                            theme.style.slur.tieMidWidth,
                          ),
                          endThickness: theme.style.slur.tieEndWidth,
                        },
                      ),
                    );
                    return;
                  }
                  pendingTiesByVoiceAndStaff.set(tieKey, {
                    x: memberX,
                    y: eventCtx.measureBottomY + memberAnchor.topPosition,
                    direction: memberAnchor.direction,
                    noteheadGlyph: memberAnchor.noteheadGlyph,
                    pitch: memberEvent.pitch,
                    measureNumber: measure.number,
                    systemIndex: layout.systemIndex,
                  });
                });
                // Phase 51/§18.3: each member carries its OWN id, not the
                // group's -- a beam is a relationship between events, and
                // a host highlighting one eighth note must not light up
                // the other three it happens to be beamed to.
                memberSvgs.forEach((memberSvg, memberIndex) => {
                  const eventIndex = groupIndices[memberIndex];
                  if (eventIndex === undefined) return;
                  svgParts.push(withEventId(memberSvg, voice.id, eventIndex));
                });
                svgParts.push(beamSvg);
                accidentalState = newAccidentalState;
                const lastGroupIndex = groupIndices[groupIndices.length - 1];
                if (lastGroupIndex !== undefined) {
                  activeFifths = stateAtTick(starts[lastGroupIndex] ?? 0).fifths;
                }
                return;
              }

              if (eventStaff !== staffNumber) return;

              if (event.kind === 'chord') {
                // Chord-member ties need independent anchors and side rules;
                // keep the supported single-note tie from jumping across it.
                pendingTiesByVoiceAndStaff.delete(tieKey);
                const { svg, newAccidentalState, anchor } = renderChord(
                  event,
                  eventX,
                  eventCtx,
                  accidentalState,
                  forcedDirection,
                );
                if (anchor !== undefined) {
                  anchorByIndex.set(idx, anchor);
                  const first = event.notes[0];
                  if (
                    first !== undefined &&
                    (first.slideStart === true || first.slideStop === true)
                  )
                    drawSlideFor(
                      first,
                      eventX,
                      eventCtx.measureBottomY + anchor.topPosition,
                      first.slideStartKind ?? first.slideStopKind ?? 'slide',
                      first.stringNumber,
                    );
                }
                svgParts.push(
                  withEventId(
                    scaleCueSvg(
                      svg,
                      event,
                      eventX,
                      eventCtx.measureBottomY,
                      ctx.theme.style,
                      fileDefaults,
                    ),
                    voice.id,
                    idx,
                  ),
                );
                accidentalState = newAccidentalState;
              } else {
                const { svg, newAccidentalState, tieAnchor, spanAnchor } = renderNoteOrRest(
                  event,
                  eventX,
                  eventCtx,
                  accidentalState,
                  forcedDirection,
                  restOffset,
                );
                // A rest holds a tuplet's endpoint as readily as a note
                // does, so it needs an anchor for the span pass; a tie
                // still needs a pitch and stays note-only.
                if (spanAnchor !== undefined) anchorByIndex.set(idx, spanAnchor);

                if (
                  event.kind === 'note' &&
                  (event.slideStart === true || event.slideStop === true) &&
                  tieAnchor !== undefined
                ) {
                  drawSlideFor(
                    event,
                    eventX,
                    eventCtx.measureBottomY + tieAnchor.position,
                    event.slideStartKind ?? event.slideStopKind ?? 'slide',
                    event.stringNumber,
                  );
                }
                const pendingTie = pendingTiesByVoiceAndStaff.get(tieKey);
                if (event.kind === 'note' && event.tieStop && pendingTie !== undefined) {
                  if (!tiePitchesMatch(pendingTie.pitch, event.pitch)) {
                    diagnostics.push(
                      diagnostic(
                        'warning',
                        'TIE_PITCH_MISMATCH',
                        'A <tie type="stop"> does not match the preceding tie start pitch; no tie was drawn.',
                        { partId: part.id, measureNumber: measure.number },
                      ),
                    );
                  } else if (pendingTie.systemIndex === layout.systemIndex) {
                    const side = tieSide(pendingTie.direction);
                    const startX = pendingTie.x + noteheadWidth(pendingTie.noteheadGlyph);
                    const shape = computeTieShape(startX, eventX, pendingTie.y, side, theme.style);
                    svgParts.push(
                      renderTie(shape, {
                        color: theme.colorOf('tie'),
                        midpointThickness: lineWidth(
                          ctx.theme,
                          'tieMiddle',
                          'tieMidpointThickness',
                          theme.style.slur.tieMidWidth,
                        ),
                        endThickness: theme.style.slur.tieEndWidth,
                      }),
                    );
                  } else {
                    // §9.15: a tie that runs off one system and back in
                    // on the next is engraved as two halves -- the start
                    // note's half runs to its system's right edge, the
                    // stop note's half comes in from its system's left
                    // edge. Systems share one staff layout, so the note
                    // sits at the same height within its staff on every
                    // system; each half is shifted to its own system's
                    // vertical origin. A tie spanning two or more full
                    // systems also gets a whole-system tie on each system
                    // between.
                    //
                    // The height within the staff is the tied NOTE's own
                    // staff position, not the staff's bottom line: a tie
                    // on C6 must run six spaces above the bottom of every
                    // system it crosses, exactly as it does on the system
                    // the note is written on. `pendingTie.y` already holds
                    // that absolute y on the START system, so the position
                    // is recovered against the START system's own staff
                    // bottom and re-applied to each system in turn.
                    const side = tieSide(pendingTie.direction);
                    const startNoteheadWidth = noteheadWidth(pendingTie.noteheadGlyph);
                    const stopSystemY = systemBounds.get(layout.systemIndex)?.y ?? 0;
                    const staffBottomOffset = eventCtx.measureBottomY - stopSystemY;
                    const tiePosition =
                      pendingTie.y -
                      ((systemBounds.get(pendingTie.systemIndex)?.y ?? 0) + staffBottomOffset);
                    const tied = crossSystemHalves(
                      pendingTie.systemIndex,
                      layout.systemIndex,
                      pendingTie.x + startNoteheadWidth,
                      eventX,
                      (s) => (systemBounds.get(s)?.y ?? 0) + staffBottomOffset + tiePosition,
                      (fromX, toX, y) => {
                        if (!spanHasWidth({ startX: fromX, endX: toX })) return '';
                        return renderTie(computeTieShape(fromX, toX, y, side, theme.style), {
                          color: theme.colorOf('tie'),
                          midpointThickness: lineWidth(
                            ctx.theme,
                            'tieMiddle',
                            'tieMidpointThickness',
                            theme.style.slur.tieMidWidth,
                          ),
                          endThickness: theme.style.slur.tieEndWidth,
                        });
                      },
                    );
                    if (tied !== '') svgParts.push(tied);
                  }
                  pendingTiesByVoiceAndStaff.delete(tieKey);
                } else if (event.kind === 'rest') {
                  pendingTiesByVoiceAndStaff.delete(tieKey);
                } else if (
                  event.kind === 'note' &&
                  !event.tieStart &&
                  !event.tieStop &&
                  pendingTie !== undefined
                ) {
                  // A tie must join the immediately following note in its
                  // voice; discard an unmatched anchor instead of attaching
                  // it to a later unrelated note.
                  pendingTiesByVoiceAndStaff.delete(tieKey);
                }
                if (event.kind === 'note' && event.tieStart && tieAnchor !== undefined) {
                  pendingTiesByVoiceAndStaff.set(tieKey, {
                    x: eventX,
                    y: ctx.measureBottomY + tieAnchor.position,
                    direction: tieAnchor.direction,
                    noteheadGlyph: tieAnchor.noteheadGlyph,
                    pitch: event.pitch,
                    measureNumber: measure.number,
                    systemIndex: layout.systemIndex,
                  });
                }

                svgParts.push(
                  withEventId(
                    scaleCueSvg(
                      svg,
                      event,
                      eventX,
                      eventCtx.measureBottomY,
                      ctx.theme.style,
                      fileDefaults,
                    ),
                    voice.id,
                    idx,
                  ),
                );
                accidentalState = newAccidentalState;
              }
            });

            // Integration I: §9.16 slurs and §9.17 tuplets, drawn after
            // every event in this voice is placed (both endpoints of a
            // span must exist before either can be drawn).
            const spans = renderSpans(
              voice.events,
              anchorByIndex,
              beamedIndices,
              pendingSlursForVoice,
              pendingWavyForVoice,
              ctx,
              {
                measureNumber: measure.number,
                systemIndex: layout.systemIndex,
                systemYFor: (s) => systemBounds.get(s)?.y ?? 0,
                splitAcrossSystems: crossSystemHalves,
              },
              (code, message) => {
                diagnostics.push(
                  diagnostic('info', code, message, {
                    partId: part.id,
                    measureNumber: measure.number,
                  }),
                );
              },
            );
            if (spans !== '') svgParts.push(spans);
          }
        } else if (clefDef.name === 'tab') {
          // Integration C: tablature places a note by STRING and FRET, not
          // by pitch. The horizontal timeline is computed exactly as the
          // pitched branch does, so a tab staff stays aligned under the
          // notation staff it accompanies.
          // `noteAreaXOf` is the score-wide maximum across every part and
          // staff, so it is already at least this staff's own cursorX --
          // the Math.max that used to live here only ever compensated for
          // the constant being too small.
          const noteAreaX = noteAreaXOf(layout.x, measure.number);
          const fallbackNoteAreaWidth = layout.x + layout.width - noteAreaX;
          const measureLayout = measureLayoutsByNumber.get(measure.number);

          for (const voice of measure.voices) {
            const starts = eventStartTicks(voice.events);
            const total = totalTicks(voice.events) || 1;

            voice.events.forEach((event, idx) => {
              if (event.kind !== 'note') return;
              if ((event.staff ?? 1) !== staffNumber) return;
              if (event.stringNumber === undefined || event.fret === undefined) {
                // A tab staff whose notes carry no <string>/<fret> can't be
                // drawn -- say so rather than rendering an empty staff with
                // no explanation.
                diagnostics.push(
                  diagnostic(
                    'info',
                    'TAB_NOTE_MISSING_STRING_OR_FRET',
                    `A note on a tab staff has no <string>/<fret>; it cannot be placed and was skipped.`,
                    { partId: part.id, measureNumber: measure.number },
                  ),
                );
                return;
              }

              let position: number;
              try {
                position = tabStringPosition(event.stringNumber, staffLines, TAB_LINE_DISTANCE);
              } catch {
                diagnostics.push(
                  diagnostic(
                    'warning',
                    'TAB_STRING_OUT_OF_RANGE',
                    `String ${event.stringNumber} does not exist on this ${staffLines}-line tab staff; the note was skipped.`,
                    { partId: part.id, measureNumber: measure.number },
                  ),
                );
                return;
              }

              const startTick = starts[idx] ?? 0;
              const realX = measureLayout?.positionsByTick.get(startTick);
              const eventX =
                realX !== undefined
                  ? noteAreaX + realX
                  : noteAreaX + (startTick / total) * fallbackNoteAreaWidth;
              // Integration C's fret-number mask is painted in the
              // page's background colour, which a transparent render
              // does not have. Said once per render, not once per
              // fret -- a 200-note tab part would otherwise bury every
              // other diagnostic.
              if (!hasBackground(theme.background) && !reportedTransparentTabMask) {
                reportedTransparentTabMask = true;
                diagnostics.push(
                  diagnostic(
                    'info',
                    'TAB_MASK_ON_TRANSPARENT_BACKGROUND',
                    'Tab fret numbers cannot mask the string line behind them on a transparent ' +
                      'background, so the line runs through them. Set colors.background to the ' +
                      'colour this render will sit on.',
                    { partId: part.id, measureNumber: measure.number },
                  ),
                );
              }
              if (event.slideStart === true || event.slideStop === true) {
                drawSlideFor(
                  event,
                  eventX,
                  bottomY + position,
                  event.slideStartKind ?? event.slideStopKind ?? 'slide',
                  event.stringNumber,
                );
              }
              svgParts.push(
                renderTabNumber(fretDigitGlyphNames(event.fret), {
                  x: eventX,
                  y: bottomY + position,
                  color: theme.colorOf('tabNumber'),
                  backgroundColor: theme.background,
                  fontFamily: theme.musicFont,
                  glyphSource: theme.glyphSource,
                  style: theme.style,
                }),
              );
            });
          }
        } else {
          // Currently UNREACHABLE: tab is the only clef with
          // positionsByPitch === false, and Integration C gave it its own
          // branch above. Deliberately retained rather than deleted, so
          // that a future non-pitch clef fails loudly here instead of
          // silently dropping every note on that staff. If one is added,
          // this branch becomes live again and needs its own test.
          diagnostics.push(
            diagnostic(
              'info',
              'UNSUPPORTED_CLEF_FOR_NOTES',
              `Clef "${attrs.clefSign}" does not position notes by pitch; skipping notes in this measure.`,
              { partId: part.id, measureNumber: measure.number },
            ),
          );
        }

        // ---- Phase 55/§19.10: §9.22's lyrics -----------------------------
        //
        // The first ordinary PROSE this engine has ever drawn. One row per
        // verse, below the staff, each syllable centred on the note it
        // belongs to -- and every x computed the same way the noteheads
        // were, from the measure's own positionsByTick, so a syllable
        // cannot drift away from its note when a measure is widened.
        //
        // A file with no `<lyric>` pays nothing: `lyricVersesFor` returns
        // an empty list and this whole block is one comparison.
        {
          const verses = lyricVersesFor(part.id, staffNumber);
          if (verses.length > 0) {
            const lyricNoteAreaX = noteAreaXOf(layout.x, measure.number);
            const lyricFallbackWidth = layout.x + layout.width - lyricNoteAreaX;
            const measureTotalTicksForLyrics =
              measureTicksByNumber.get(measure.number) ?? TICKS_PER_QUARTER * 4;
            const hyphenWidth = glyphWidthOf(lyricHyphenGlyphName()) * (theme.sizes.lyric / 4);
            const elisionWidth = glyphWidthOf(lyricElisionGlyphName()) * (theme.sizes.lyric / 4);
            for (const [rowIndex, verse] of verses.entries()) {
              const boxes: LyricSyllableBox[] = [];
              const seenTicks = new Set<number>();
              for (const voice of measure.voices) {
                const starts = eventStartTicks(voice.events);
                voice.events.forEach((event, index) => {
                  if ((event.staff ?? 1) !== staffNumber) return;
                  const notes =
                    event.kind === 'note' ? [event] : event.kind === 'chord' ? event.notes : [];
                  // ALL of this note's syllables in this verse, not the
                  // first: a file writes two `<lyric number="1">` on one
                  // note to mean an elision ("A-men" on a single note), and
                  // taking only the first would silently drop half the word.
                  const syllables = notes
                    .flatMap((note) => note.lyrics ?? [])
                    .filter((candidate) => candidate.number === verse && candidate.text.length > 0);
                  if (syllables.length === 0) return;
                  const tick = starts[index] ?? 0;
                  // Two voices carrying the SAME syllable at the same tick
                  // (a drum chart's hi-hat and snare both marked up) are
                  // one word, not an elision of two.
                  if (seenTicks.has(tick)) return;
                  seenTicks.add(tick);
                  const realX = measureLayoutsByNumber
                    .get(measure.number)
                    ?.positionsByTick.get(tick);
                  const x =
                    lyricNoteAreaX +
                    (realX ?? (tick / (measureTotalTicksForLyrics || 1)) * lyricFallbackWidth);
                  for (const syllable of syllables) {
                    boxes.push({
                      text: syllable.text,
                      x,
                      width: estimateTextWidth(syllable.text, theme.sizes.lyric),
                      ...(syllable.syllabic !== undefined ? { syllabic: syllable.syllabic } : {}),
                      extend: syllable.extend,
                      // Where a melisma runs to when nothing follows it in
                      // this row: the measure's own last ink, not its
                      // barline -- a line that touches the barline reads as
                      // a barline, not as a melisma.
                      melismaEndX: layout.x + layout.width - theme.style.measure.trailingMargin,
                    });
                  }
                });
              }
              if (boxes.length === 0) continue;
              boxes.sort((a, b) => a.x - b.x);
              const items = layoutLyricRow(boxes, {
                hyphenWidth,
                elisionWidth,
                punctuationGap: 0.25,
              });
              svgParts.push(
                renderLyricRow(
                  items,
                  lyricRowBaselineY(
                    bottomY,
                    rowIndex,
                    config.text.lyricGap,
                    config.text.lyricRowHeight,
                  ),
                  {
                    fontFamily: config.fonts.lyricFont,
                    fontSize: theme.sizes.lyric,
                    musicFont: theme.musicFont,
                    color: theme.colorOf('lyric'),
                    glyphSource: theme.glyphSource,
                    hyphenWidth,
                    elisionWidth,
                    extenderLineThickness: lineWidth(
                      theme,
                      undefined,
                      'lyricLineThickness',
                      ENGRAVING_STYLE.stroke.lyricLine,
                    ),
                    style: theme.style,
                  },
                ),
              );
            }
          }
        }
      });

      // Integration Q: the boundary this measure draws at its OWN right
      // edge is the exact same physical barline the NEXT measure might
      // instead describe via `location="left"` on ITS `<barline>` -- a
      // real file's repeat-begin is commonly written that way, on the
      // first measure of the repeated section, rather than as this
      // measure's own `location="right"`. When the next measure states
      // one, it wins (drawn HERE, at the shared boundary) over whatever
      // (usually nothing, defaulting to a plain single line) this measure
      // declared for the same edge -- never both, so the boundary is
      // still drawn exactly once.
      //
      // With ONE exception: if the next measure starts a new SYSTEM, the
      // barline it declares belongs to that system's left edge, not to
      // the trailing edge of this one. A repeat-begin drawn at the end
      // of a line is the wrong place for it -- the reader is told to
      // repeat from a point that is then on the next line.
      const nextAttrs = attributesByPartAndMeasure.get(`${part.id}:${measure.number + 1}`);
      const nextStartsSystem =
        placementByMeasureNumber.get(measure.number + 1)?.isSystemStart ?? false;
      const barlineType = mapBarline(
        (nextStartsSystem ? undefined : nextAttrs?.leftBarlineStyle) ?? attrs.barlineStyle,
        (nextStartsSystem ? undefined : nextAttrs?.leftRepeatDirection) ?? attrs.repeatDirection,
      );
      const barlineGeometry = computeBarlineGeometry(barlineType, BARLINE_METRICS);
      // §9.18: within a brace group (one instrument's own multiple staves),
      // the barline runs CONTINUOUSLY through every staff and the gaps
      // between them -- one tall barline, not one per staff.
      const outerStaffGeometry = computeStaffGeometry(
        staffLinesFor(staffNumbers[0] ?? 1, attrs.staffLinesByStaff),
      );
      const firstStaffOffset = staffOffsetFor(partIndex, 0);
      const lastStaffOffset = staffOffsetFor(partIndex, staffNumbers.length - 1);
      // A `short` barline is the one shape that does not reach the whole
      // group: it hangs from the TOP staff's own extent, which is what
      // makes it read as "this part only" rather than "this system".
      const shortBarline = barlineType === 'short';
      // §10.4 `<group-barline>yes`: across DIFFERENT parts the same rule
      // applies one level up -- this part's barline carries on to the last
      // member of its group, so the group reads as one system-wide line.
      const groupEndPart = groupBarlineEnd(score.partGroups ?? [], partIndex);
      const groupLastOffset =
        groupEndPart === -1
          ? undefined
          : staffOffsetFor(groupEndPart, (partStaffCounts[groupEndPart] ?? 1) - 1);
      const reachesGroup = groupLastOffset !== undefined && groupLastOffset > lastStaffOffset;
      const barlineBottomY = shortBarline
        ? staffBottomY + systemY + firstStaffOffset
        : staffBottomY + systemY + (reachesGroup ? groupLastOffset : lastStaffOffset);
      const barlineHeight = shortBarline
        ? outerStaffGeometry.height
        : needsContinuousBarline(staffNumbers.length) || reachesGroup
          ? outerStaffGeometry.height +
            ((reachesGroup ? groupLastOffset : lastStaffOffset) - firstStaffOffset)
          : outerStaffGeometry.height;
      svgParts.push(
        renderBarline(barlineGeometry, {
          x: layout.x + layout.width,
          staffBottomY: barlineBottomY,
          height: barlineHeight,
          color: theme.colorOf('barline'),
          fontFamily: theme.musicFont,
          glyphSource: theme.glyphSource,
          style: theme.style,
        }),
      );

      // This measure's OWN left edge, drawn only where no measure before
      // it could have: the first measure of the score, and any measure
      // that starts a system (whose predecessor now deliberately skips
      // it, just above).
      //
      // `openingBarlineWidth` has always RESERVED room for this -- which
      // is how a repeat-begin on measure 1 came to occupy space with
      // nothing drawn in it. A repeat from the top of the chart is about
      // as ordinary as a repeat gets, so this is not an edge case.
      if (
        isSystemStart &&
        (attrs.leftBarlineStyle !== undefined || attrs.leftRepeatDirection !== undefined)
      ) {
        svgParts.push(
          renderBarline(
            computeBarlineGeometry(
              mapBarline(attrs.leftBarlineStyle, attrs.leftRepeatDirection),
              BARLINE_METRICS,
            ),
            {
              x: layout.x,
              staffBottomY: barlineBottomY,
              height: barlineHeight,
              color: theme.colorOf('barline'),
              fontFamily: theme.musicFont,
              glyphSource: theme.glyphSource,
              style: theme.style,
            },
          ),
        );
      }

      // Phase 50/§13.1: the bar number, drawn per `config.barNumbers`
      // (default 'systemStart'). Like a tempo mark this belongs to the
      // SYSTEM, not to a staff, so only the top part draws it -- a piano
      // score must not number each measure twice, once per staff.
      //
      // Drawn AFTER this measure's staves and notes so the digits sit on
      // top of anything they overlap, and at the measure's own left edge
      // (before the header allowance the notes start after), which keeps
      // it clear of a tempo mark in the same measure without needing to
      // know whether there is one: the mark starts at the note area, a
      // full MEASURE_HEADER_ALLOWANCE to the right of a one- or two-digit
      // number.
      if (
        partIndex === 0 &&
        shouldShowBarNumber(measure.number, config.barNumbers, isSystemStart)
      ) {
        const { topStaffY, staffHeight } = topStaff();
        svgParts.push(
          renderBarNumber(measure.number, {
            x: layout.x,
            staffBottomY: topStaffY + staffHeight,
            staffHeight,
            // A fixed gap above the TOP LINE, not above the measure's
            // content the way Integration M clears a tempo mark: the
            // number is at the measure's left edge, where no note, stem or
            // beam is ever drawn, so there is nothing else to clear.
            offsetAboveStaff: theme.style.marks.barNumberGap,
            color: theme.colorOf('barNumber'),
            fontFamily: theme.textFont,
            fontSize: theme.sizes.barNumber,
          }),
        );
      }

      previousAttrs = attrs;
    });

    for (const pending of pendingSlidesByVoiceAndStaff.values())
      diagnostics.push(
        diagnostic(
          'info',
          'UNMATCHED_SLIDE_START',
          `A <${pending.kind}> start has no matching stop; no ${pending.kind} was drawn.`,
          { partId: part.id, measureNumber: pending.measureNumber },
        ),
      );
    // §9.16: a slur start that never reached a stop in the whole part.
    for (const slurs of pendingSlursByVoiceAndStaff.values())
      for (const pending of slurs.values())
        diagnostics.push(
          diagnostic(
            'info',
            'UNMATCHED_SLUR',
            'A <slur type="start"> has no matching stop in this part; the slur was not drawn.',
            { partId: part.id, measureNumber: pending.measureNumber },
          ),
        );
    // §9.20: a trill extension whose stop never came.
    for (const waves of pendingWavyLinesByVoiceAndStaff.values())
      for (const pending of waves.values())
        diagnostics.push(
          diagnostic(
            'info',
            'UNMATCHED_WAVY_LINE',
            'A <wavy-line type="start"> has no matching stop in this part; no trill extension was drawn.',
            { partId: part.id, measureNumber: pending.measureNumber },
          ),
        );
    // §9.18/Phase 29: a part with 2+ staves is ONE instrument, so its staves
    // are joined by a brace at each system's left edge -- drawn once per
    // SYSTEM (page mode has several), not once per measure.
    const partStaffCount = partStaffCounts[partIndex] ?? 1;
    if (needsBrace(partStaffCount)) {
      const firstOffset = staffOffsetFor(partIndex, 0);
      const lastOffset = staffOffsetFor(partIndex, partStaffCount - 1);
      // This block sits outside the measure loop, so it reads the part's
      // own first <attributes> rather than a per-measure `attrs`.
      const partFirstAttrs = firstAttributesByPart.get(part.id);
      const topStaffHeight = computeStaffGeometry(
        staffLinesFor(1, partFirstAttrs?.staffLinesByStaff),
      ).height;
      for (const origin of systemOrigins) {
        const braceShape = computeBraceShape(
          staffBottomY + origin.systemY + firstOffset - topStaffHeight,
          staffBottomY + origin.systemY + lastOffset,
          // `origin.x` is the brace's own room: the layout put it a band
          // left of the staff's edge, not on the first staff line.
          origin.x,
        );
        svgParts.push(
          renderBrace(braceShape, {
            color: theme.colorOf('brace'),
            fontFamily: theme.musicFont,
            glyphSource: theme.glyphSource,
          }),
        );
      }
    }
  });

  /**
   * §10.4 `<part-group>`: the brackets, braces and group barlines that
   * bind several PARTS into one family -- a woodwind bracket, a string
   * bracket, a choir brace.
   *
   * Drawn here rather than in the part loop because a group's symbol
   * spans PARTS, and only now is every part's y on every system known
   * (`partExtentBySystem`). One symbol per (group, system): a bracket
   * that wraps three systems is three brackets, as engraved.
   *
   * Nesting: a group that encloses more parts sits further from the
   * staves, so an orchestra's outer bracket is left of the woodwind
   * bracket inside it -- `rank` is how many other groups this one
   * encloses, and each rank steps out by `staff.bracketNestGap` from the
   * `staff.bracketDistance` the first rank already takes.
   */
  const partGroups = score.partGroups ?? [];
  if (partGroups.length > 0) {
    const decorations: string[] = [];
    // Widest span first, so an enclosing bracket is drawn before (and to
    // the left of) the groups it contains.
    const groups = partGroups
      .map((group) => ({ group, span: group.lastPartIndex - group.firstPartIndex }))
      .sort((a, b) => b.span - a.span);
    for (const [systemIndex, bounds] of systemBounds) {
      for (const { group, span } of groups) {
        const first = partExtentBySystem.get(extentKey(systemIndex, group.firstPartIndex));
        const last = partExtentBySystem.get(extentKey(systemIndex, group.lastPartIndex));
        if (first === undefined || last === undefined) continue;
        const top = first.top;
        const bottom = last.bottom;
        if (!(bottom > top)) continue;
        const rank = groups.filter((other) => other.span < span).length;
        const rawX =
          bounds.left - theme.style.staff.bracketDistance - rank * theme.style.staff.bracketNestGap;
        // Page mode's canvas is the sheet: a symbol placed off it would be
        // clipped away entirely, so the leftmost rank pins to the edge.
        const x = config.layout.mode === 'page' ? Math.max(0, rawX) : rawX;
        if (group.symbol === 'brace') {
          decorations.push(
            renderBrace(computeBraceShape(top, bottom, x), {
              color: theme.colorOf('brace'),
              fontFamily: theme.musicFont,
              glyphSource: theme.glyphSource,
            }),
          );
        } else if (group.symbol === 'bracket' || group.symbol === 'line') {
          const shape = computeBracketShape(
            top,
            bottom,
            x,
            theme.style,
            group.symbol === 'bracket',
          );
          if (shape !== undefined)
            decorations.push(renderSystemBracket(shape, { color: theme.colorOf('brace') }));
        }
      }
    }
    if (decorations.length > 0) svgParts[decorationSlot] = decorations.join('\n');
  }

  /**
   * §9.18: the two things a repeat structure draws ABOVE the staff --
   * volta ("1." / "2.") brackets, and the `×N` over a repeat played
   * more than twice.
   *
   * Drawn after every part, from `placementByMeasureNumber`, for one
   * reason the measure loop could not give: a volta spans a RANGE of
   * measures, and that range may cross a system break. Knowing which
   * measures share a system is exactly what the placement map is, so
   * one bracket per (volta, system) falls out of it -- with hooks only
   * at the volta's real ends, not at the break.
   */
  {
    const topPart = score.parts[0];
    const specs = topPart !== undefined ? repeatMeasureSpecs() : [];
    const spans = voltaSpans(specs);
    const repeatCounts = specs.filter(
      (spec) => spec.repeatEndTimes !== undefined && spec.repeatEndTimes > DEFAULT_REPEAT_TIMES,
    );
    if (topPart !== undefined && (spans.length > 0 || repeatCounts.length > 0)) {
      const topAttrs = firstAttributesByPart.get(topPart.id);
      const topStaffHeight = computeStaffGeometry(
        staffLinesFor(1, topAttrs?.staffLinesByStaff),
      ).height;
      const voltaGap = voltaGapAboveStaff(theme.sizes, theme.style);
      const lineYFor = (measureNumber: number): number | undefined => {
        const placement = placementByMeasureNumber.get(measureNumber);
        if (placement === undefined) return undefined;
        return staffBottomY + placement.systemY - topStaffHeight - voltaGap;
      };
      const metrics = {
        thickness: lineWidth(
          theme,
          'ending',
          'repeatEndingLineThickness',
          ENGRAVING_STYLE.stroke.ending,
        ),
        hookDepth: theme.style.marks.voltaHookDepth,
      };

      for (const span of spans) {
        // One bracket per contiguous run of the span's measures that
        // share a system.
        let runStart = 0;
        for (let i = 0; i <= span.measureNumbers.length; i++) {
          const current = span.measureNumbers[i];
          const previous = span.measureNumbers[i - 1];
          const sameSystem =
            current !== undefined &&
            previous !== undefined &&
            placementByMeasureNumber.get(current)?.systemIndex ===
              placementByMeasureNumber.get(previous)?.systemIndex;
          if (i > 0 && sameSystem) continue;
          if (i > 0) {
            const first = span.measureNumbers[runStart];
            const last = span.measureNumbers[i - 1];
            const firstPlacement =
              first !== undefined ? placementByMeasureNumber.get(first) : undefined;
            const lastPlacement =
              last !== undefined ? placementByMeasureNumber.get(last) : undefined;
            const y = first !== undefined ? lineYFor(first) : undefined;
            if (firstPlacement !== undefined && lastPlacement !== undefined && y !== undefined) {
              svgParts.push(
                renderVolta(
                  computeVoltaGeometry(
                    {
                      width: lastPlacement.x + lastPlacement.width - firstPlacement.x,
                      hasStartHook: runStart === 0,
                      hasEndHook: span.closed && i === span.measureNumbers.length,
                    },
                    metrics,
                  ),
                  {
                    x: firstPlacement.x,
                    y,
                    // Only the volta's FIRST piece is labelled; a
                    // continuation after a system break repeating "1."
                    // would read as a second, different ending.
                    label: runStart === 0 ? voltaLabel(span.numbers) : '',
                    color: theme.colorOf('volta'),
                    fontFamily: theme.textFont,
                    fontSize: theme.sizes.barNumber,
                  },
                ),
              );
            }
          }
          runStart = i;
        }
      }

      for (const spec of repeatCounts) {
        const placement = placementByMeasureNumber.get(spec.measureNumber);
        const y = lineYFor(spec.measureNumber);
        if (placement === undefined || y === undefined || spec.repeatEndTimes === undefined) {
          continue;
        }
        // The count sits ON the volta band when nothing else is there,
        // and one text height above it when a volta bracket already
        // ends at this very barline -- which is the normal case, since
        // a repeat played four times is usually the one with the
        // endings.
        const underVolta = spans.some((span) => span.measureNumbers.includes(spec.measureNumber));
        svgParts.push(
          renderRepeatCount(spec.repeatEndTimes, {
            x: placement.x + placement.width,
            y: underVolta
              ? y - (theme.sizes.barNumber + theme.style.marks.voltaBarNumberClearance)
              : y,
            color: theme.colorOf('volta'),
            fontFamily: theme.textFont,
            fontSize: theme.sizes.barNumber,
          }),
        );
      }
    }
  }

  // Phase 51/§18.3: the overlays, appended LAST so they sit on top of the
  // music they describe. Both are measured from the SVG this render just
  // produced (see `measureSvgBoxes`), so neither can disagree with what
  // was actually drawn -- and when both are off (the default) nothing
  // below runs at all.
  if (config.debug.drawBoundingBoxes || config.debug.drawSkyline) {
    const boxes = measureSvgBoxes(svgParts.join('\n'));
    if (config.debug.drawBoundingBoxes) {
      svgParts.push(renderBoundingBoxOverlay(boxes, { color: config.debug.boundingBoxColor }));
    }
    if (config.debug.drawSkyline) {
      const skylines = computeDebugSkylines(
        boxes,
        [...staffBottomYs].sort((a, b) => a - b),
      );
      svgParts.push(renderSkylineOverlay(skylines, { color: config.debug.skylineColor }));
    }
  }

  /**
   * §16.2/`config.layout.fitSystemHeight`: the box, trimmed to the ink.
   *
   * A system reserves four staff spaces above its top line and eight
   * below its bottom one, whatever is actually drawn there, because the
   * reserve has to be decided before anything is placed. On the owner's
   * own piano export that leaves 7.8 of 28.8 staff spaces empty -- and
   * since the page gives the strip a fixed height, every empty space is
   * one the notes are not drawn at. The music comes out a quarter
   * smaller than the same strip could hold.
   *
   * So the finished markup is measured and the box pulled in to what is
   * in it. Three things make this safe to do at the very end:
   *
   *  - It moves the BOX, not the music. Every y in the markup still
   *    means what it meant, so a host that finds the staff lines in the
   *    output to hang a playhead on them still finds them where they
   *    are. Nothing is re-laid out and nothing is rendered twice.
   *  - It GROWS as readily as it shrinks. A drum chart's china cymbal
   *    and its stem reach higher than the four-space reserve and used
   *    to be cut off at the top of the picture; measured ink is still
   *    ink, and the box now opens up to hold it.
   *  - It keeps the staff's own lines plus a playhead's overhang
   *    whatever the measurement says, so a score whose every note sits
   *    inside the staff cannot end up with a box too tight for the
   *    marker a host draws on it.
   *
   * Scroll mode only. Page mode's canvas is the PAGE -- a fixed sheet
   * the music is placed on, not a box drawn around it -- and its
   * systems are stacked at a pitch computed long before here.
   */
  const fitted = ((): { minY: number; height: number } | undefined => {
    if (config.layout.fitSystemHeight !== true) return undefined;
    if (config.layout.mode === 'page') return undefined;
    const ink = verticalInkSpan(svgParts.join('\n'));
    if (ink === undefined) return undefined;
    const lines = [...staffBottomYs];
    // The staff's real top line, from whichever staff reaches highest --
    // a 6-line staff's top is two spaces above a 5-line one's, so a fixed
    // 5-line height would trim into the staff's own lines.
    const staffTop =
      staffTopYs.size > 0
        ? Math.min(...staffTopYs)
        : Math.min(...lines) - computeStaffGeometry(STANDARD_STAFF_LINES).height;
    const staffBottom = Math.max(...lines);
    const top = Math.min(ink.top, staffTop - PLAYHEAD_OVERHANG) - FIT_MARGIN;
    const bottom = Math.max(ink.bottom, staffBottom + PLAYHEAD_OVERHANG) + FIT_MARGIN;
    if (!Number.isFinite(top) || !Number.isFinite(bottom) || bottom <= top) return undefined;
    return { minY: top, height: bottom - top };
  })();

  /**
   * Without a fit request the box is the standard system reserve. That
   * reserve is a fixed 16 staff spaces with the staff lines four spaces
   * from the top, which is room for a stem and a beam -- but a drum chart
   * stacks a beam and its own upper voice above that, and the reserve ran
   * out: a drum beam and a tab clef's ink were cut off at the top edge in
   * six of the repository's own fixtures. Clipping real ink is never
   * right, so the reserve is a MINIMUM: where the drawing reaches further,
   * the box grows to take it in. Nothing is trimmed, so a score that fits
   * the reserve keeps exactly the box it had.
   */
  const reserve = ((): { minY: number; height: number } | undefined => {
    if (fitted !== undefined) return undefined;
    if (config.layout.mode === 'page') return undefined;
    const ink = verticalInkSpan(svgParts.join('\n'));
    if (ink === undefined) return undefined;
    const top = Math.min(0, ink.top);
    const bottom = Math.max(systemHeight, ink.bottom);
    if (!Number.isFinite(top) || !Number.isFinite(bottom) || bottom <= top) return undefined;
    return { minY: top, height: bottom - top };
  })();

  const box = fitted ?? reserve;

  // A page-mode canvas is a stack of sheets. When the sheets are apart the
  // background has to be drawn per sheet, or the gap would be filled with
  // the page colour and the break would be invisible. Each sheet rect
  // carries its index so a host can style the sheets themselves (a
  // hairline edge, a shadow) without having to parse the drawing.
  const sheetsApart = pageSheetLayout.length > 0 && (config.page.gapBetweenPages ?? 0) > 0;
  const sheetRects = sheetsApart
    ? pageSheetLayout.map((sheet, index) =>
        svgRect(0, sheet.top, config.page.pageWidth, sheet.height, {
          fill: theme.background,
          'data-page': String(index),
        }),
      )
    : [];

  const svg = createSvgDocument(
    {
      // §16.2: page mode's canvas is the PAGE, however much or little of
      // it the music fills; scroll mode's is as wide as the music itself.
      // Scroll mode gets one staff-space of optical breathing room on both
      // sides. Clefs and system-start bar numbers have real glyph ink that
      // naturally overhangs their nominal x origin; starting the viewBox at
      // zero clipped that ink in small web renders and made the score feel
      // cramped against the edge.
      viewBoxWidth:
        config.layout.mode === 'page'
          ? config.page.pageWidth
          : totalWidth + groupSymbolsLeft + 3 + scrollRightMargin,
      ...(config.layout.mode === 'page' ? {} : { viewBoxMinX: -1 }),
      // Integration A/B: the viewBox must fit EVERY staff of EVERY part,
      // or the lower ones are simply clipped out of the rendered image.
      // In page mode that means every page, stacked.
      viewBoxHeight:
        box?.height ?? (config.layout.mode === 'page' ? pageCanvasHeight : systemHeight),
      ...(box !== undefined ? { viewBoxMinY: box.minY } : {}),
      pxPerStaffSpace: config.layout.pxPerStaffSpace,
      backgroundColor: sheetsApart ? 'none' : theme.background,
    },
    sheetsApart ? [...sheetRects, ...svgParts] : svgParts,
  );

  const playback = computePlaybackData({
    score,
    measureNumbersInOrder,
    measureTicksByNumber,
    timeSignatureByMeasure,
    tempoMarks,
    measureLayoutsByNumber,
    placementByMeasureNumber,
    measureHeaderAllowance: MEASURE_HEADER_ALLOWANCE,
    repeatMeasures: repeatMeasureSpecs(),
    transposeSemitonesByPartAndMeasure,
    midiInstrumentInfoByPart: midiInstrumentInfoByPartMap,
    directions,
  });
  // One diagnostic channel for the caller (§18.3), whichever module
  // produced the finding -- `playback/repeats.ts` keeps its own
  // reporting shape for the same reason `timing/` does, and this is
  // where the two meet.
  for (const d of playback.repeatDiagnostics) {
    diagnostics.push({ severity: d.severity, code: d.code, message: d.message });
  }

  // §18.3: ONE diagnostic channel, severity-filtered by
  // `config.debug.logLevel` -- the engine has no console logging anywhere
  // for this filter to have to compete with. The default ('info') passes
  // everything, so a caller that sets nothing sees exactly what it always
  // did.
  setMissingGlyphReporter(undefined);
  return { svg, diagnostics: filterDiagnostics(diagnostics, config.debug.logLevel), playback };
}

/**
 * Parse a MusicXML document and render it, in one call -- the ordinary
 * entry point, and exactly `parseMusicXml` followed by
 * `renderParsedMusicXml`.
 *
 * For anything that re-renders the SAME score (a resize, a theme change,
 * a scroll/page switch), keep the `parseMusicXml` result and call
 * `renderParsedMusicXml` instead: parsing is the expensive step, and
 * §18.1's interactive budgets assume it is not repeated.
 */
export function renderFromMusicXml(
  xmlText: string,
  options?: RenderFromMusicXmlOptions,
): RenderFromMusicXmlResult {
  return renderParsedMusicXml(parseMusicXml(xmlText, options), options);
}
