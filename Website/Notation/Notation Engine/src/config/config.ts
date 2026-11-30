/**
 * The engine's single config object. PLAN.md §8 is where every one
 * of these sections eventually gets fully fleshed out (once the phase it
 * belongs to actually exists) and unified into the documented theming API
 * -- this file is where each section's SLOT gets reserved up front, so no
 * later phase needs to bolt a new top-level option onto some unrelated
 * object. Every section has a sensible default (see DEFAULT_CONFIG below)
 * and every section is independently overridable via resolveConfig().
 */

import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import { QUARTER_NOTE_SPACE } from '../notation-defaults/spacing-law.js';
import { resolveStyle, styleDiagnostics, styleValueAt } from './style.js';
import type { ResolvedStyle, StyleConfig } from './style.js';

// ---- colors (Phase 18: note color system; Phase 48: full theming) ----

export interface ColorConfig {
  /** Default drawing color for everything (staff lines, stems, noteheads, text) unless a more specific override applies. */
  readonly ink: string;
  /**
   * The colour of the background rectangle drawn behind the whole
   * score.
   *
   * **`'none'` or `'transparent'` draws no rectangle at all** -- not a
   * rectangle that happens to be see-through. That is what a host
   * compositing the notation over something else needs: a video frame,
   * a dark page, a PNG with a real alpha channel. A `fill="none"` rect
   * would still be an element in the document, still hit-testable, and
   * would still fill an exported PNG with opaque white in any
   * rasteriser that treats a missing fill as the default.
   */
  readonly background: string;
  /**
   * Per-element-category overrides, keyed by a category name Phase 18
   * will define (e.g. "notehead", "stem", "lyric"). Reserved as a generic
   * string-keyed map now since the exact category set isn't decided yet.
   */
  readonly overrides?: Readonly<Record<string, string>>;
}

// ---- layout (Phase 41/42: scroll vs page; Phase 44: arbitrary resize) ----

export type LayoutMode = 'scroll' | 'page';

export interface LayoutConfig {
  readonly mode: LayoutMode;
  /**
   * Shrink a system's height to what its music actually reaches.
   *
   * A system reserves four staff spaces above the top line and eight
   * below the bottom one, for everything a score may carry there. Most
   * scores carry far less, and on a PAGE that reserve is just margin --
   * but in a video frame, where the staff is given a fixed band of the
   * picture, every space of it is height the notes did not get. A drum
   * chart spent half its box on room nothing was drawn in.
   *
   * With this on, the reserve becomes the real reach of the notes, their
   * stems and their beams, plus a space of margin. The STAFF does not
   * change size in staff spaces -- nothing about the engraving moves --
   * the box around it just stops being bigger than the music, so a host
   * scaling that box to a fixed height gets bigger notes for free.
   *
   * It is off by default, and it refuses itself on a score it cannot
   * measure: anything with dynamics, lyrics, slurs or tuplets keeps the
   * full reserve, because those are placed by passes that run after this
   * is decided and trimming to the notes alone would cut them off.
   */
  readonly fitSystemHeight?: boolean;
  /**
   * Real CSS pixels per staff space -- the single number Phase 44's
   * arbitrary-width/height resize changes (see Phase 6's
   * createSvgDocument, which takes exactly this value).
   */
  readonly pxPerStaffSpace: number;
  /**
   * The thinnest any line is drawn, in staff spaces. A FLOOR, not a
   * multiplier, and zero by default.
   *
   * Engraving weights are print weights. A staff line is 0.11 staff
   * spaces and a stem 0.10 because at 1.75mm to the space on paper that
   * is a crisp hairline, and the ratio is what makes the page look
   * right. On a screen the ratio still holds and the hairline does not:
   * at the size a video frame draws this -- about 7 pixels to the staff
   * space in the piano page's preview -- a staff line is 0.75 of a
   * pixel and a stem is 0.68, and a line narrower than a pixel is not
   * drawn as a thin line. It is drawn as a grey smear across two rows
   * of pixels at part opacity. White on black, it reads as a ghost, and
   * the notes stop standing out from the staff at all.
   *
   * So the host says how thin it can actually draw, and nothing goes
   * under it. A floor rather than a multiplier because it must do
   * NOTHING at a size that does not need it: at 1920 the natural 0.11
   * is already two pixels, the floor sits below it, and the engraving
   * is the house style untouched.
   *
   * Beams, barlines and ledger lines are thicker than the floor at any
   * realistic size, so in practice this moves the staff lines and the
   * stems -- which are exactly the two the eye loses first.
   */
  readonly minStrokeWidth?: number;
}

// ---- fonts (Phase 50/§8.2: the music font, the text font, and every text size) ----

export interface FontSizeConfig {
  /** In staff spaces, like every other size in this engine -- NOT CSS pixels, so a font size survives `resize` unchanged. */
  readonly barNumber: number;
  readonly lyric: number;
  readonly dynamic: number;
  readonly tempo: number;
  readonly chordSymbol: number;
  /** The work title above the first system. Page mode only. */
  readonly title: number;
  /** The composer line, at the page's right margin under the title. */
  readonly composer: number;
}

export interface FontsConfig {
  /**
   * The music font named in `font-family` for glyphs drawn in `font` mode.
   *
   * Glyph geometry comes from ONE provider: this engine's own artwork,
   * unless the host registered a provider for the font it names
   * (`registerMusicFontMetrics`). Two failure modes, and neither is
   * silent:
   *
   * - a font with no registered metrics draws against the engine's own
   *   anchors and reports `MUSIC_FONT_METRICS`;
   * - a font whose registered provider says `verified: false` draws with
   *   metrics that only ASSUME another font's geometry, and reports
   *   `MUSIC_FONT_METRICS_UNVERIFIED`.
   *
   * A provider that says `verified: true` -- measured from that exact
   * font -- draws with its own numbers and reports nothing.
   */
  readonly musicFont: string;
  /** The ordinary text font for bar numbers and other non-glyph text. */
  readonly textFont: string;
  readonly lyricFont: string;
  readonly sizes: FontSizeConfig;
}

// ---- glyphs (Part W: which artwork notation symbols are drawn from) ----

export type GlyphSource = 'font' | 'original';

export interface GlyphsConfig {
  /**
   * Where notation artwork comes from.
   *
   * `'original'` (the default since W.12) draws this engine's own glyph
   * geometry (`src/glyphs/original/`). A glyph the artwork does not carry
   * yet is left out and reported as `GLYPH_NOT_DRAWN` -- it is never
   * substituted from another font, because a substituted shape is a wrong
   * notehead nobody notices.
   *
   * `'font'` draws through the active `MusicFontMetricsProvider`, which
   * describes a real SMuFL font a host registered; this package ships none.
   */
  readonly source: GlyphSource;
}

// ---- cursor (Phase 45-47: cursor-moves vs notation-moves sync) ----

export type CursorMode = 'cursorMoves' | 'notationMoves';

export interface CursorConfig {
  readonly mode: CursorMode;
  /**
   * Phase 49/§17.2: `notationMoves` only -- where in the viewport the
   * fixed marker sits, as a 0..1 fraction of its width. Ignored by
   * `cursorMoves`, where the marker goes to the note rather than the
   * note coming to the marker.
   */
  readonly fixedFraction: number;
  /** Marker thickness in staff spaces. */
  readonly thickness: number;
  /** Marker colour. Its own field rather than `colors.ink`: a cursor is an overlay on the music, and is conventionally NOT the same colour as the notes it sits over. */
  readonly color: string;
  /** 0..1 marker opacity. */
  readonly opacity: number;
}

// ---- notehead mapping (Phase 16/17: per-instrument notehead shapes) ----

export interface NoteheadMappingConfig {
  /**
   * The notehead SHAPE FAMILY used when nothing more specific matches --
   * one of 'normal', 'x', 'circle-x', 'diamond', 'triangle', 'square',
   * 'slash', 'plus' (§9.7's own table, in `geometry/notehead.ts`).
   *
   * A shape family, not a glyph name: the fill still follows the
   * duration, so 'normal' means noteheadWhole/Half/Black as the note
   * requires. Naming one fixed glyph here would draw every whole note
   * filled.
   */
  readonly defaultShape: string;
  /**
   * Per-instrument/pitch overrides. The exact key scheme (by MIDI note
   * number? by instrument id + step?) is Phase 17's decision -- this slot
   * is reserved as a generic string-keyed map until that's designed, so
   * e.g. a drum kit's kick/snare/hi-hat mapping doesn't need a different
   * config shape than a pitched instrument's muted-note override.
   */
  readonly overridesByKey?: Readonly<Record<string, string>>;
}

// ---- beam style (Phase 24: straight/flat/curved) ----

export type BeamStyle = 'straight' | 'flat' | 'curved';

export interface BeamConfig {
  readonly style: BeamStyle;
}

// ---- bar/measure numbering (Phase 13) ----

/**
 * Whether the metronome mark the file carries is DRAWN.
 *
 * `'auto'` draws it wherever the file puts one, which is what a page of
 * music wants. `'off'` draws none -- for a frame that already states
 * the tempo somewhere else, where a second copy over the staff is both
 * a repetition and, because the engine reserves the room for it above
 * every system, four staff spaces of height the music could have had.
 *
 * It never changes the TIMING. The tempo map playback is driven from
 * is built from the file either way; this decides only what is drawn.
 */
export type TempoMarkDisplay = 'auto' | 'off';

export interface TempoMarkConfig {
  readonly display: TempoMarkDisplay;
}

export type BarNumberDisplay = 'off' | 'everyBar' | 'everyNBars' | 'systemStart';

export interface BarNumberConfig {
  readonly display: BarNumberDisplay;
  /** Only meaningful when display === 'everyNBars'. */
  readonly everyNBars?: number;
}

// ---- key signature style (Phase 11) ----

/** Only "standard" exists so far -- reserved as a union (not a bare string) so Phase 11 can add real alternatives later without a breaking type change for existing callers. */
export type KeySignatureStyle = 'standard';

export interface KeySignatureConfig {
  readonly style: KeySignatureStyle;
}

// ---- horizontal spacing (Phase 43, §14) ----

/**
 * §14's own published constants (LilyPond's, used as this engine's
 * defaults -- the product of decades of real engraving practice, not
 * invented here). `spacingIncrement` is roughly one notehead width;
 * `shortestDurationSpace` is how many increments the reference duration
 * itself gets. `minNoteDistance` is §14.2's own minimum-gap floor
 * (notehead + accidentals + dots + wide articulations, plus this), a
 * small value chosen the same way every other "reasonable small gap"
 * default in this codebase already was (Integration C's tab mask
 * padding, Phase 24's beam bulge, etc.) -- real, but not itself derived
 * from a single universal source, and fully overridable for exactly
 * that reason. `justify` disables stretching entirely per §14.3.
 */
/**
 * Which law decides how much room a note's duration earns.
 *
 * `'power'` is the multiplicative law: a quarter note gets
 * `quarterNoteSpace` and every doubling MULTIPLIES that by
 * `durationSlope`. `'increment'` is §14's own: every doubling ADDS
 * `spacingIncrement`. They agree at the reference duration and nowhere
 * else, and the difference is visible at a glance -- a whole note is 7.9
 * staff spaces under `'power'`, 4.8 under `'increment'`.
 *
 * The default is `'power'`, the more common published convention.
 */
export type SpacingLaw = 'power' | 'increment';

export interface SpacingConfig {
  readonly law: SpacingLaw;
  /**
   * `'power'` only: the staff spaces a quarter note is worth before any
   * stretch.
   */
  readonly quarterNoteSpace: number;
  /**
   * `'power'` only: the factor a note's space is multiplied by each time
   * its duration doubles.
   */
  readonly durationSlope: number;
  /**
   * `'power'` only: a divisor. Above 1 the music is packed tighter,
   * below 1 it is let out.
   */
  readonly spacingDensity: number;
  /** `'increment'` only: the staff spaces one doubling of duration adds. */
  readonly spacingIncrement: number;
  /** `'increment'` only: the reference duration's own space, in increments. */
  readonly shortestDurationSpace: number;
  readonly minNoteDistance: number;
  readonly justify: boolean;
  /**
   * The minimum width, in staff spaces, of one measure's NOTE AREA (so:
   * not counting whatever clef/key/time header that measure draws), for
   * a measure one whole note long. Shorter or longer measures scale
   * with their own notated duration.
   *
   * §14's proportional spacing answers "how far apart are these notes",
   * which says nothing at all about a bar holding one whole rest -- that
   * bar came out barely wider than the rest itself, and a bar of three
   * quarters came out noticeably narrower than its neighbours of four.
   * A reader reported exactly this: a bar needs a standard width even
   * when nothing is written in it. Engraving practice agrees; so does
   * every other notation program.
   *
   * 8.0 is the house `minMeasureWidth`, and it is the right floor for
   * the spacing law that now sits above it: under that law a plain 4/4
   * bar of four quarter notes is 14 staff spaces of note area, so 8
   * lifts the sparse bars without touching the ordinary ones. (Under
   * §14's increment law the same bar was 10.2 and the floor had to be
   * 12. The two numbers go together; moving one without the other makes
   * every bar the same width.)
   *
   * This engine scales it by the measure's own notated length: a 2/4 bar
   * should not be as wide as a 4/4 one. That part is ours.
   */
  readonly minMeasureWidth: number;
}

// ---- skyline / staff distance (Phase 44, §15) ----

/**
 * The floor that applies even when both staves are otherwise empty. The
 * skyline computes the REAL distance two adjacent staves need given
 * their actual content; this is only what it may never go below.
 *
 * Both numbers are CLEARANCES -- the empty space between two staves, not
 * the distance between their lines -- and they are the house numbers:
 * 6.5 and 8.5. They sit above §15.1's "around 3.5 staff spaces at
 * minimum; generous scores use more", which is where this engine's own
 * earlier 4.0 and 6.0 came from -- the house style is simply the more
 * generous of the two, and the scores being read were engraved to it.
 */
export interface StavesConfig {
  readonly minStaffDistance: number;
  /**
   * §15.2: the floor between the BOTTOM staff of one system and the TOP
   * staff of the next. Systems are conventionally separated by more than
   * the staves within a system, so this is deliberately its own number
   * rather than reusing `minStaffDistance`.
   */
  readonly minSystemDistance: number;
}

// ---- page geometry (Phase 46, §16.2) ----

/**
 * §16.2's own requirement: "page geometry (size, margins) comes from
 * `config.page`." Defaults match a standard A4 page in staff spaces at
 * a typical engraving scale (roughly 7mm per staff space, the same
 * scale most notation software defaults to) -- a reasonable starting
 * point, fully overridable, the same way every other config default in
 * this codebase already is.
 */
export interface PageConfig {
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly marginTop: number;
  readonly marginBottom: number;
  readonly marginLeft: number;
  readonly marginRight: number;
  /**
   * The empty strip between two stacked pages, in staff spaces. Zero
   * stacks pages edge to edge, which is what a single-sheet render
   * wants; a host showing a scrollable score wants a visible break
   * between sheets, the way a notation program does.
   *
   * A gap also switches the background from ONE rectangle behind the
   * whole canvas to one rectangle per page -- otherwise the gap would
   * be filled with the page colour and there would be nothing to see.
   */
  readonly gapBetweenPages?: number;
  /**
   * Spread each page's systems down its usable height, so the last
   * system of a page sits on the bottom margin instead of leaving the
   * leftover space under it. This is the "fill the page" behaviour of
   * engraving programs; it only ever moves systems apart, never closer
   * than `staves.minSystemDistance`.
   *
   * Only a page that is already reasonably full is spread -- see
   * `fillThreshold`.
   *
   * Off by default: it changes the vertical position of every system,
   * so a host that positions its own overlays from the drawn staff
   * lines should opt in deliberately.
   */
  readonly verticalJustify?: boolean;
  /**
   * How full a page must already be before `verticalJustify` spreads
   * its systems, as a fraction of the usable height. The house value is
   * 0.70: three systems on an A4 sheet fill about a third of it, and
   * stretching those three down the whole sheet would leave gaps of
   * sixty staff spaces between them. Below the threshold the systems
   * keep their natural pitch and the leftover simply stays at the
   * bottom, which is what a lightly-filled page should look like.
   *
   * Only consulted when `verticalJustify` is on.
   */
  readonly fillThreshold?: number;
}

// ---- drum mapping (Phase 41) ----

/**
 * §13.3: every field of the default GM percussion table
 * (`DEFAULT_DRUM_MAPPING_TABLE`, in `drums/drum-map.ts`) is overridable
 * here, keyed by GM MIDI note number -- "the default table is a
 * starting point, not a constraint: house styles differ on which line a
 * tom sits on, and the user must be able to change it." A partial entry
 * overrides only the fields it names for that note; fields it omits
 * keep the default table's own value for that entry.
 *
 * This shape is defined structurally here rather than importing
 * `DrumMapEntry` from `drums/` -- §4.1's dependency table is explicit
 * that `config/` may import from nothing else in the codebase.
 * `drums/`'s own `DrumMapEntry` is written to match this structurally,
 * so the two remain freely combinable wherever a caller (e.g.
 * `render-from-musicxml.ts`) merges a default table with these
 * overrides, without either module depending on the other.
 */
export interface DrumMapEntryOverride {
  readonly name?: string;
  readonly staffPosition?: number;
  readonly noteheadShape?: string;
  /**
   * One exact SMuFL glyph, for a drum no shape family contains -- see
   * `DrumMapEntry.noteheadGlyph`. Naming a `noteheadShape` and no glyph
   * CLEARS whatever glyph the default table had for that drum, since
   * the two say the same thing and the one the caller wrote wins.
   */
  readonly noteheadGlyph?: string;
  readonly stemDirection?: 'up' | 'down';
  readonly articulation?: string;
}

export interface DrumsConfig {
  readonly mapping?: Readonly<Record<number, DrumMapEntryOverride>>;
  /**
   * Optional display-only normalization for a steady 4/4 closed-hi-hat
   * quarter-note pulse. The default is faithful to the source MusicXML.
   */
  readonly closedHiHatPulse?: 'as-written' | 'quarter-to-eighths';
}

// ---- the text layer (Phase 55, §19.10) ----

/**
 * §19.10 named ONE gap hit in four places: lyrics, chord symbols,
 * rehearsal marks and `<words>` directions were all parsed and preserved
 * but never drawn, because none of them is a single SMuFL glyph. This
 * section is the switchboard for the text layer that closed it.
 *
 * Flat rather than nested on purpose: `resolveConfig` merges each
 * section with one spread, and a nested object would need a hand-written
 * sub-merge (as `fonts.sizes` has) for no benefit -- these seven fields
 * are independent.
 *
 * `gap` is measured from the staff line the text hangs off: below the
 * bottom line for lyrics, above the top line for chord symbols, both in
 * staff spaces and both to the text's BASELINE. `rowHeight` is the
 * baseline-to-baseline step between two verses, so a score with two
 * verses reserves exactly twice the room rather than overlapping them.
 */
export interface TextConfig {
  readonly lyricsDisplay: 'on' | 'off';
  readonly lyricGap: number;
  readonly lyricRowHeight: number;
  readonly chordSymbolsDisplay: 'on' | 'off';
  readonly chordSymbolGap: number;
  readonly rehearsalMarksDisplay: 'on' | 'off';
  readonly wordsDisplay: 'on' | 'off';
}

// ---- debug (Phase 51, §18.3) ----

/**
 * §18.3's own severity ladder. `silent` returns nothing, `error` only
 * errors, `warn` errors + warnings, and `info`/`debug` everything --
 * `debug` is distinguished from `info` not by which diagnostics pass
 * (both pass all three severities) but by it being the level at which a
 * host says "give me everything you have", which future internal tracing
 * can key off without changing what `info` means today.
 */
export type LogLevel = 'silent' | 'error' | 'warn' | 'info' | 'debug';

export interface DebugConfig {
  /** Filters the `diagnostics` a render returns (§10.7's single channel -- there is no console logging anywhere in this engine). */
  readonly logLevel: LogLevel;
  /** Overlay every drawn element's real bounding box on the SVG. */
  readonly drawBoundingBoxes: boolean;
  /** Overlay §15's north/south skylines, per staff. */
  readonly drawSkyline: boolean;
  /** Colour of the bounding-box overlay. Its own field, not `colors.overrides`: an overlay is not part of the music. */
  readonly boundingBoxColor: string;
  readonly skylineColor: string;
}

// ---- the whole thing ----

export interface EngineConfig {
  readonly colors: ColorConfig;
  readonly layout: LayoutConfig;
  readonly fonts: FontsConfig;
  readonly glyphs: GlyphsConfig;
  readonly cursor: CursorConfig;
  readonly noteheadMapping: NoteheadMappingConfig;
  readonly beam: BeamConfig;
  readonly barNumbers: BarNumberConfig;
  readonly tempoMarks: TempoMarkConfig;
  readonly keySignature: KeySignatureConfig;
  readonly spacing: SpacingConfig;
  readonly staves: StavesConfig;
  readonly page: PageConfig;
  readonly drums: DrumsConfig;
  readonly text: TextConfig;
  readonly debug: DebugConfig;
  /**
   * The engraving-style table every line, gap and glyph size is drawn
   * from -- `ENGRAVING_STYLE` with the caller's `style` override merged
   * on top. One resolved table per render, read by the renderer as
   * `theme.style`; see `config/style.ts`.
   */
  readonly style: ResolvedStyle;
  /**
   * The dotted style paths the caller actually set (e.g.
   * `stroke.staff`), derived by `resolveStyle` -- not a user input.
   *
   * The renderer needs the distinction: a stroke is resolved as the
   * file's own `<line-width>`, then a style OVERRIDE, then the font's
   * `engravingDefaults`, then the built-in number. Without this list a
   * default style value would outrank the font the engine was handed.
   */
  readonly styleOverrides: readonly string[];
}

/** Same shape as EngineConfig, but every section and every field within it is optional -- what callers pass to resolveConfig(). */
export interface PartialEngineConfig {
  readonly colors?: Partial<ColorConfig>;
  readonly layout?: Partial<LayoutConfig>;
  readonly glyphs?: Partial<GlyphsConfig>;
  readonly fonts?: Partial<Omit<FontsConfig, 'sizes'>> & {
    readonly sizes?: Partial<FontSizeConfig>;
  };
  readonly cursor?: Partial<CursorConfig>;
  readonly noteheadMapping?: Partial<NoteheadMappingConfig>;
  readonly beam?: Partial<BeamConfig>;
  readonly barNumbers?: Partial<BarNumberConfig>;
  readonly tempoMarks?: Partial<TempoMarkConfig>;
  readonly keySignature?: Partial<KeySignatureConfig>;
  readonly spacing?: Partial<SpacingConfig>;
  readonly staves?: Partial<StavesConfig>;
  readonly page?: Partial<PageConfig>;
  readonly drums?: Partial<DrumsConfig>;
  readonly text?: Partial<TextConfig>;
  readonly debug?: Partial<DebugConfig>;
  /** Any subset of the engraving-style table; unknown fields are reported, not applied. */
  readonly style?: StyleConfig;
}

/**
 * Reasonable defaults for every section -- black ink on white, scroll
 * layout at a modest pixel scale, notation-moves cursor sync (matching
 * the earlier drum-video project's panning behavior), plain noteheads,
 * straight beams, bar numbers at each system start, standard key
 * signatures.
 */
export const DEFAULT_CONFIG: EngineConfig = {
  colors: {
    ink: '#000000',
    background: '#ffffff',
  },
  layout: {
    mode: 'scroll',
    // 20 real pixels per staff space -- the scale `renderFromMusicXml`
    // has always emitted, now stated here instead of inside the renderer.
    pxPerStaffSpace: 20,
  },
  glyphs: {
    // W.12.2 flips this to `'original'` once the test suite reads artwork
    // output as readily as it reads the font's characters; until then the
    // font stays the shipped default so nothing a host sees changes
    // silently. `'original'` is complete for the fixture corpus, which is
    // what Glyph-Coverage.md measures.
    source: 'font',
  },
  fonts: {
    musicFont: 'Bravura',
    // The project's own UI font, with a generic fallback so a host that
    // has not loaded it still gets proportional text rather than serif.
    textFont: 'Manrope, sans-serif',
    lyricFont: 'Manrope, sans-serif',
    // Staff spaces, not pixels (see FontSizeConfig) -- §13.1's own bar
    // number size, and the text sizes the renderer already drew at.
    sizes: {
      barNumber: 1.6,
      lyric: 1.8,
      dynamic: 2.2,
      // The house Tempo text style is 12pt, and the default spatium is
      // 1.75mm; 12pt is 4.2336mm, so one staff space is 2.42 of them.
      // Rounded to 2.4.
      tempo: 2.4,
      chordSymbol: 1.8,
      // The title is the largest thing on a page and the composer the
      // smallest text that is still a heading; both are house sizes, in
      // the same staff-space unit as every other size here.
      title: 2.6,
      composer: 1.5,
    },
  },
  cursor: {
    mode: 'notationMoves',
    fixedFraction: 1 / 3,
    thickness: 0.3,
    color: '#C81E2C',
    opacity: 0.85,
  },
  noteheadMapping: {
    defaultShape: 'normal',
  },
  beam: {
    style: 'straight',
  },
  barNumbers: {
    display: 'systemStart',
  },
  tempoMarks: {
    display: 'auto',
  },
  keySignature: {
    style: 'standard',
  },
  spacing: {
    // The house horizontal law and its numbers: quarterNoteSpace 3.5,
    // durationSlope 1.5, spacingDensity 1.0, minNoteDistance 0.35,
    // minMeasureWidth 8.0 -- see `notation-defaults/spacing-law.ts` and
    // `notation-defaults/engraving-style.ts`. §14's own increment law is
    // still here and still reachable by setting `law: 'increment'`.
    law: 'power',
    quarterNoteSpace: QUARTER_NOTE_SPACE,
    durationSlope: ENGRAVING_STYLE.measure.spacing,
    spacingDensity: ENGRAVING_STYLE.measure.spacingDensity,
    spacingIncrement: 1.2,
    shortestDurationSpace: 2.0,
    minNoteDistance: ENGRAVING_STYLE.note.minNoteDistance,
    justify: true,
    minMeasureWidth: ENGRAVING_STYLE.measure.minWidth,
  },
  staves: {
    // The house `staffDistance` and `minSystemDistance`. Both are
    // clearances -- empty space between two staves, not the distance
    // between their lines.
    minStaffDistance: ENGRAVING_STYLE.staff.staffDistance,
    minSystemDistance: ENGRAVING_STYLE.staff.minSystemDistance,
  },
  page: {
    // A4 (210mm x 297mm) at roughly 7mm per staff space -- a common
    // engraving scale, not a universal standard; fully overridable.
    pageWidth: 30,
    pageHeight: 42,
    marginTop: 3,
    marginBottom: 3,
    marginLeft: 2.5,
    marginRight: 2.5,
    // Sheets touch by default, so an existing single-page render keeps
    // its exact bytes and one background rectangle.
    gapBetweenPages: 0,
    verticalJustify: false,
  },
  drums: {},
  text: {
    lyricsDisplay: 'on',
    // 2.2 staff spaces below the bottom line to the first verse's
    // baseline. The staff's own descender room plus a lyric's ascender
    // is what this clears; it is the same order as the 2.5 used for a
    // dynamic, which sits in the same band under the staff.
    lyricGap: 2.2,
    // One lyric line of 1.8 plus a little air, so two verses do not
    // touch. The house lyric line spacing is ~1.4x the text size.
    lyricRowHeight: 2.6,
    chordSymbolsDisplay: 'on',
    chordSymbolGap: 1.0,
    rehearsalMarksDisplay: 'on',
    wordsDisplay: 'on',
  },
  style: ENGRAVING_STYLE,
  styleOverrides: [],
  debug: {
    // 'info' keeps every diagnostic the engine produces, which is what
    // every caller got before this section existed -- a filter whose
    // default drops information would be a surprising regression.
    logLevel: 'info',
    drawBoundingBoxes: false,
    drawSkyline: false,
    // Translucent primaries: an overlay has to be legible ON TOP of black
    // notation without being mistaken for part of it.
    boundingBoxColor: 'rgba(0, 120, 255, 0.55)',
    skylineColor: 'rgba(220, 40, 40, 0.75)',
  },
};

/**
 * Merges a partial config against DEFAULT_CONFIG, section by section --
 * every section not mentioned in `overrides` keeps its default wholesale,
 * and every field not mentioned within a section that IS overridden keeps
 * that section's default for just that field. This is the ONE function
 * the rest of the engine should call to get a usable config; nothing else
 * should read DEFAULT_CONFIG directly or hardcode a fallback value.
 */
/**
 * Style paths that ALSO exist as a knob of their own under `spacing` or
 * `staves`.
 *
 * The layout knobs predate `config.style`; both name the same measurement,
 * and two ways to say one number is how the two drift apart. A style
 * override is therefore projected onto its knob -- and a knob the caller
 * set EXPLICITLY still wins, because naming the knob is the more specific
 * request (the same precedence the rest of the config follows).
 */
const LAYOUT_STYLE_PROJECTIONS: readonly {
  readonly path: string;
  readonly section: 'spacing' | 'staves';
  readonly field: string;
}[] = [
  { path: 'measure.spacing', section: 'spacing', field: 'durationSlope' },
  { path: 'measure.spacingDensity', section: 'spacing', field: 'spacingDensity' },
  { path: 'note.minNoteDistance', section: 'spacing', field: 'minNoteDistance' },
  { path: 'measure.minWidth', section: 'spacing', field: 'minMeasureWidth' },
  { path: 'staff.staffDistance', section: 'staves', field: 'minStaffDistance' },
  { path: 'staff.minSystemDistance', section: 'staves', field: 'minSystemDistance' },
];

export function resolveConfig(overrides?: PartialEngineConfig): EngineConfig {
  const resolvedStyle = resolveStyle(overrides?.style);
  const spacing: Record<string, unknown> = { ...DEFAULT_CONFIG.spacing, ...overrides?.spacing };
  const staves: Record<string, unknown> = { ...DEFAULT_CONFIG.staves, ...overrides?.staves };
  for (const projection of LAYOUT_STYLE_PROJECTIONS) {
    if (!resolvedStyle.overridden.has(projection.path)) continue;
    const explicit = overrides?.[projection.section] as Record<string, unknown> | undefined;
    if (explicit?.[projection.field] !== undefined) continue;
    const value = styleValueAt(resolvedStyle.style, projection.path);
    if (typeof value === 'number') {
      (projection.section === 'spacing' ? spacing : staves)[projection.field] = value;
    }
  }
  return {
    colors: { ...DEFAULT_CONFIG.colors, ...overrides?.colors },
    layout: { ...DEFAULT_CONFIG.layout, ...overrides?.layout },
    // `fonts` is the one section with a nested object, so its `sizes` gets
    // the same field-by-field merge the sections themselves get -- overriding
    // one size must not drop the other four.
    fonts: {
      ...DEFAULT_CONFIG.fonts,
      ...overrides?.fonts,
      sizes: { ...DEFAULT_CONFIG.fonts.sizes, ...overrides?.fonts?.sizes },
    },
    glyphs: { ...DEFAULT_CONFIG.glyphs, ...overrides?.glyphs },
    cursor: { ...DEFAULT_CONFIG.cursor, ...overrides?.cursor },
    noteheadMapping: { ...DEFAULT_CONFIG.noteheadMapping, ...overrides?.noteheadMapping },
    beam: { ...DEFAULT_CONFIG.beam, ...overrides?.beam },
    barNumbers: { ...DEFAULT_CONFIG.barNumbers, ...overrides?.barNumbers },
    tempoMarks: { ...DEFAULT_CONFIG.tempoMarks, ...overrides?.tempoMarks },
    keySignature: { ...DEFAULT_CONFIG.keySignature, ...overrides?.keySignature },
    spacing: spacing as unknown as SpacingConfig,
    staves: staves as unknown as StavesConfig,
    page: { ...DEFAULT_CONFIG.page, ...overrides?.page },
    drums: { ...DEFAULT_CONFIG.drums, ...overrides?.drums },
    text: { ...DEFAULT_CONFIG.text, ...overrides?.text },
    debug: { ...DEFAULT_CONFIG.debug, ...overrides?.debug },
    // `style` is the one section that is deep-merged rather than
    // shallow-merged: naming one stroke must keep the other thirty.
    style: resolvedStyle.style,
    styleOverrides: [...resolvedStyle.overridden],
  };
}

// ---- runtime validation (PLAN.md Part H) ----

/**
 * A problem found in a caller-supplied config.
 *
 * TypeScript catches these at compile time, but this engine's callers are
 * not all TypeScript -- the bundle is a plain global a page drives from
 * JavaScript, where `{ layout: { pxPerStaffSpace: 0 } }` or a mistyped
 * enum compiles fine and then draws nothing. The rule is the same one the
 * parsers follow: never silently accept input the engine cannot use.
 */
export interface ConfigDiagnostic {
  readonly severity: 'warning';
  readonly code:
    | 'INVALID_CONFIG_VALUE'
    | 'UNKNOWN_CONFIG_VALUE'
    | 'UNKNOWN_CONFIG_FIELD'
    /** A real style path nothing reads yet -- accepted, but reported rather than ignored in silence. */
    | 'UNSUPPORTED_STYLE_PATH';
  /** Dotted path to the offending value, e.g. `layout.pxPerStaffSpace`. */
  readonly path: string;
  readonly message: string;
}

interface NumericRule {
  readonly path: string;
  /** Inclusive lower bound. */
  readonly min?: number;
  /** Inclusive upper bound. */
  readonly max?: number;
  /** When set, `min` is exclusive (the value must be strictly greater). */
  readonly exclusiveMin?: boolean;
}

interface EnumRule {
  readonly path: string;
  readonly allowed: readonly string[];
}

const NUMERIC_RULES: readonly NumericRule[] = [
  { path: 'layout.pxPerStaffSpace', min: 0, exclusiveMin: true },
  { path: 'fonts.sizes.barNumber', min: 0, exclusiveMin: true },
  { path: 'fonts.sizes.lyric', min: 0, exclusiveMin: true },
  { path: 'fonts.sizes.dynamic', min: 0, exclusiveMin: true },
  { path: 'fonts.sizes.tempo', min: 0, exclusiveMin: true },
  { path: 'fonts.sizes.chordSymbol', min: 0, exclusiveMin: true },
  { path: 'fonts.sizes.title', min: 0, exclusiveMin: true },
  { path: 'fonts.sizes.composer', min: 0, exclusiveMin: true },
  { path: 'cursor.fixedFraction', min: 0, max: 1 },
  { path: 'cursor.thickness', min: 0, exclusiveMin: true },
  { path: 'cursor.opacity', min: 0, max: 1 },
  { path: 'spacing.quarterNoteSpace', min: 0, exclusiveMin: true },
  { path: 'spacing.durationSlope', min: 0, exclusiveMin: true },
  { path: 'spacing.spacingDensity', min: 0, exclusiveMin: true },
  { path: 'spacing.spacingIncrement', min: 0, exclusiveMin: true },
  { path: 'spacing.shortestDurationSpace', min: 0, exclusiveMin: true },
  { path: 'spacing.minNoteDistance', min: 0 },
  { path: 'spacing.minMeasureWidth', min: 0, exclusiveMin: true },
  { path: 'staves.minStaffDistance', min: 0, exclusiveMin: true },
  { path: 'staves.minSystemDistance', min: 0, exclusiveMin: true },
  { path: 'page.pageWidth', min: 0, exclusiveMin: true },
  { path: 'page.pageHeight', min: 0, exclusiveMin: true },
  { path: 'page.marginTop', min: 0 },
  { path: 'page.marginBottom', min: 0 },
  { path: 'page.marginLeft', min: 0 },
  { path: 'page.marginRight', min: 0 },
  { path: 'page.gapBetweenPages', min: 0 },
  { path: 'page.fillThreshold', min: 0, max: 1 },
  { path: 'text.lyricGap', min: 0 },
  { path: 'text.lyricRowHeight', min: 0, exclusiveMin: true },
  { path: 'text.chordSymbolGap', min: 0 },
  { path: 'barNumbers.everyNBars', min: 1, exclusiveMin: true },
];

const ENUM_RULES: readonly EnumRule[] = [
  { path: 'layout.mode', allowed: ['scroll', 'page'] },
  { path: 'cursor.mode', allowed: ['cursorMoves', 'notationMoves'] },
  { path: 'beam.style', allowed: ['straight', 'flat', 'curved'] },
  { path: 'barNumbers.display', allowed: ['off', 'everyBar', 'everyNBars', 'systemStart'] },
  { path: 'tempoMarks.display', allowed: ['auto', 'off'] },
  { path: 'keySignature.style', allowed: ['standard'] },
  { path: 'spacing.law', allowed: ['power', 'increment'] },
  { path: 'drums.closedHiHatPulse', allowed: ['as-written', 'quarter-to-eighths'] },
  { path: 'text.lyricsDisplay', allowed: ['on', 'off'] },
  { path: 'text.chordSymbolsDisplay', allowed: ['on', 'off'] },
  { path: 'text.rehearsalMarksDisplay', allowed: ['on', 'off'] },
  { path: 'text.wordsDisplay', allowed: ['on', 'off'] },
  { path: 'debug.logLevel', allowed: ['silent', 'error', 'warn', 'info', 'debug'] },
];

function valueAtPath(root: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => {
    if (node === null || typeof node !== 'object') return undefined;
    return (node as Record<string, unknown>)[key];
  }, root);
}

function describeBound(rule: NumericRule): string {
  if (rule.min !== undefined && rule.max !== undefined)
    return `between ${rule.min} and ${rule.max}`;
  if (rule.min !== undefined)
    return `${rule.exclusiveMin === true ? 'greater than' : 'at least'} ${rule.min}`;
  if (rule.max !== undefined) return `at most ${rule.max}`;
  return 'a number';
}

/**
 * Every problem in a resolved config, as diagnostics rather than throws --
 * a caller gets a usable score plus a list of what it should fix.
 *
 * Checks the config a caller would actually render with, so an override
 * that TypeScript would have caught is still caught here.
 */
export function validateConfig(config: EngineConfig): readonly ConfigDiagnostic[] {
  const out: ConfigDiagnostic[] = [];

  for (const rule of NUMERIC_RULES) {
    const value = valueAtPath(config, rule.path);
    if (value === undefined) continue; // an unset optional (e.g. everyNBars) is fine
    const ok =
      typeof value === 'number' &&
      Number.isFinite(value) &&
      (rule.min === undefined ||
        (rule.exclusiveMin === true ? value > rule.min : value >= rule.min)) &&
      (rule.max === undefined || value <= rule.max);
    if (!ok) {
      out.push({
        severity: 'warning',
        code: 'INVALID_CONFIG_VALUE',
        path: rule.path,
        message: `${rule.path} must be ${describeBound(rule)}, but is ${JSON.stringify(value)}.`,
      });
    }
  }

  for (const rule of ENUM_RULES) {
    const value = valueAtPath(config, rule.path);
    if (value === undefined) continue;
    if (typeof value !== 'string' || !rule.allowed.includes(value)) {
      out.push({
        severity: 'warning',
        code: 'UNKNOWN_CONFIG_VALUE',
        path: rule.path,
        message: `${rule.path} must be one of ${rule.allowed.join(', ')}, but is ${JSON.stringify(value)}.`,
      });
    }
  }

  // `everyNBars` only means anything under `display: 'everyNBars'`.
  if (config.barNumbers.display !== 'everyNBars' && config.barNumbers.everyNBars !== undefined) {
    out.push({
      severity: 'warning',
      code: 'INVALID_CONFIG_VALUE',
      path: 'barNumbers.everyNBars',
      message:
        'barNumbers.everyNBars is set but barNumbers.display is not "everyNBars", so it is ignored.',
    });
  }

  return out;
}

/**
 * Fields a section does not define. Derived from DEFAULT_CONFIG, so it
 * stays correct as sections gain fields. A caller that passes a mistyped
 * field name (`{ layout: { pxPerStaffspace: 30 } }`) otherwise gets the
 * default silently, which looks like the override was ignored.
 *
 * A few fields are genuinely optional and so absent from DEFAULT_CONFIG
 * (a map that starts empty, a switch that only means something under
 * another value); they are listed here so they are not mistaken for
 * typos.
 */
const OPTIONAL_FIELDS: Readonly<Record<string, readonly string[]>> = {
  colors: ['overrides'],
  layout: ['fitSystemHeight', 'minStrokeWidth'],
  noteheadMapping: ['overridesByKey'],
  barNumbers: ['everyNBars'],
  drums: ['mapping'],
};

function unknownFieldDiagnostics(overrides: PartialEngineConfig): ConfigDiagnostic[] {
  const out: ConfigDiagnostic[] = [];
  for (const [section, value] of Object.entries(overrides)) {
    if (value === null || typeof value !== 'object') continue;
    const known = [
      ...Object.keys(DEFAULT_CONFIG[section as keyof EngineConfig]),
      ...(OPTIONAL_FIELDS[section] ?? []),
    ];
    for (const field of Object.keys(value as Record<string, unknown>)) {
      if (known.includes(field)) continue;
      out.push({
        severity: 'warning',
        code: 'UNKNOWN_CONFIG_FIELD',
        path: `${section}.${field}`,
        message: `${section} has no field "${field}", so it was ignored.`,
      });
    }
  }
  return out;
}

/**
 * `resolveConfig`, plus the diagnostics for anything the caller got wrong.
 * This is what the renderer calls, so a bad config surfaces through the
 * same `diagnostics` channel as a bad score file.
 */
export function resolveConfigWithDiagnostics(overrides?: PartialEngineConfig): {
  readonly config: EngineConfig;
  readonly diagnostics: readonly ConfigDiagnostic[];
} {
  const config = resolveConfig(overrides);
  const diagnostics = [
    ...unknownFieldDiagnostics(overrides ?? {}),
    ...styleDiagnostics(overrides?.style),
    ...validateConfig(config),
  ];
  return { config, diagnostics };
}
