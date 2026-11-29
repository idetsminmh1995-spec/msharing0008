/**
 * engraving-style.ts — this engine's engraving measurements.
 *
 * These are the numbers that decide whether a page LOOKS right even when
 * every note is in the right place: how thick a staff line is, how far a
 * ledger line sticks out past a notehead, how wide a final barline is,
 * how far a beam sits from the next beam down. All of them are in staff
 * spaces, which is this engine's own unit.
 *
 * ## Two kinds of number, and why the distinction is kept
 *
 *   - A number a FONT recommends is marked `smufl` in a comment: the
 *     bundled font's own `engravingDefaults` carry it, and this engine
 *     reads that metadata too, so the two already agree by construction.
 *   - A number that is OUR house choice is marked `house`. Where a
 *     convention exists we follow it; where several are defensible we
 *     pick one, and the choice is stated here rather than left implicit.
 *
 * The whole table is a plain frozen object rather than config: it is the
 * DEFAULT a renderer reads, and every field is overridable through
 * `EngineConfig`. It lives here so a value and its justification sit
 * together.
 */

import type { DefaultsSource } from './sources.js';

export const STYLE_SOURCE: DefaultsSource = {
  source: 'smuflEngravingDefaults',
  symbol: 'engravingDefaults',
  what: 'recommended line, stem, beam and slur thicknesses, in staff spaces',
};

export const BEAM_SPACING_SOURCE: DefaultsSource = {
  source: 'houseStyle',
  symbol: 'beam spacing',
  what: 'the distance between two stacked beams',
};

/** One staff space, in millimetres, at the default page scale. */
export const SPATIUM_MM = 1.75;

/**
 * The two beam numbers, named before the table so `beam.distance` can be
 * derived from them rather than written down a second time. See
 * `beam.distance` below for why that matters.
 */
const BEAM_WIDTH = 0.5;
const BEAM_SPACING_GAP = 0.25;

/**
 * The primitives below exist so that a single physical measurement is
 * written down ONCE, even though more than one section names it.
 *
 * A staff line's thickness is `staff.lineWidth` in the staff section and
 * `stroke.staff` in the stroke table; those were two literals reading
 * 0.13, which is one number with two chances to drift. Same for the stem,
 * the beam, the two barline strokes, the ledger line and the slur's
 * midpoint. Deriving one from the other makes the table's shape say what
 * is true: these are the same ink.
 */
const STAFF_LINE_WIDTH = 0.13;
const STEM_WIDTH = 0.12;
const LEDGER_THICKNESS = 0.16;
const LEDGER_LENGTH = 0.4;
const THIN_BARLINE_WIDTH = 0.16;
const THICK_BARLINE_WIDTH = 0.5;
const BARLINE_SEPARATION = 0.4;
const REPEAT_DOT_DIAMETER = 0.4;
const SLUR_MID_THICKNESS = 0.22;
const SLUR_END_THICKNESS = 0.1;
const TUPLET_BRACKET_THICKNESS = 0.16;
const HAIRPIN_THICKNESS = 0.16;
const ENDING_LINE_THICKNESS = 0.16;
const BRACKET_THICKNESS = 0.16;
const OCTAVE_LINE_THICKNESS = 0.16;
const PEDAL_LINE_THICKNESS = 0.16;
const LYRIC_LINE_THICKNESS = 0.16;
const H_BAR_THICKNESS = 1.0;
const SLIDE_THICKNESS = 0.13;

export const ENGRAVING_STYLE = {
  /** One staff space, in millimetres: the default page scale. */
  spatiumMm: SPATIUM_MM,

  staff: {
    /** `smufl` — staffLineThickness. */
    lineWidth: STAFF_LINE_WIDTH,
    /** `house` — between the staves of two different instruments. */
    staffDistance: 6.5,
    /** `house` — between the two staves of one grand staff. */
    braceDistance: 6.5,
    /** `house` — from the system's left edge out to a `<part-group>` bracket's spine. */
    bracketDistance: 1.6,
    /** `house` — how far a bracket's hook reaches back toward the staves. */
    bracketHook: 0.6,
    /** `house` — the gap between one nesting level of brackets and the next. */
    bracketNestGap: 0.9,
    minSystemDistance: 8.5,
    maxSystemDistance: 15.0,
  },

  note: {
    /** `smufl` — stemThickness. */
    stemWidth: STEM_WIDTH,
    /** `house` — the smallest gap to leave between two adjacent notes. */
    minNoteDistance: 0.35,
    /** `smufl` — legerLineThickness / legerLineExtension. */
    ledgerLineWidth: LEDGER_THICKNESS,
    ledgerLineLength: LEDGER_LENGTH,
    /** `house` — from the notehead to its first augmentation dot, and between dots. */
    dotNoteDistance: 0.5,
    dotDotDistance: 0.65,
    /** `house` — a rest's dot sits closer: a rest has no head to clear. */
    dotRestDistance: 0.25,
    /** `house` — the dot itself, as a multiplier on full size. */
    dotMag: 1.0,
    /** `house` — between an accidental and its notehead, and between two accidentals. */
    accidentalNoteDistance: 0.25,
    /**
     * `house` — how far apart two accidentals in one chord must sit vertically
     * before they can share a column. A second's worth of vertical ink, so a
     * stacked pair always splits into two columns.
     */
    accidentalColumnClearance: 2.5,
    accidentalDistance: 0.25,
    /**
     * `house` — a cue note, as a multiplier on full size.
     *
     * A cue is the conductor's reminder of another part's music, drawn
     * small and light so no one mistakes it for the part being played.
     * 0.75 is the drawn value; `smallNoteMag` below is the general
     * "small note" ratio a theme may prefer for other reduced-size music.
     */
    cueNoteMag: 0.75,
    /** `house` — cue and grace notes, as a multiplier on full size. */
    smallNoteMag: 0.7,
    graceNoteMag: 0.7,
    /** `house` — a cue staff, and a clef drawn mid-staff. */
    smallStaffMag: 0.7,
    smallClefMag: 0.8,
  },

  /**
   * Stems.
   *
   * `length` and `shortest` are plain multiples of a staff space rather
   * than font metrics. A stem reaches `length` from the notehead and is
   * allowed to shorten, note by note, no further than `shortest`;
   * `shortenFrom` is how many spaces past the staff a note has to be
   * before the shortening starts.
   */
  stem: {
    length: 3.5,
    shortest: 2.5,
    shorten: true,
    /**
     * How many staff spaces past the staff's own edge a note must sit
     * before its stem begins to shorten.
     *
     * 0 means "as soon as the notehead is outside the staff at all",
     * which is the rule this engine has always drawn: a stem that heads
     * away from the middle line gives up exactly the distance its own
     * notehead already stands beyond the staff, floored at `shortest`.
     * The field exists so a theme can hold the shortening back a space or
     * two without the rule itself moving.
     */
    shortenFrom: 0,
    /** The slash through an acciaccatura's stem. */
    slashPosition: 2.0,
    slashAngleDegrees: 40.0,
    slashThickness: 0.125,
  },

  beam: {
    /** `smufl` — beamThickness. */
    width: BEAM_WIDTH,
    /**
     * `smufl` — beamSpacing: the GAP between one beam's edge and the next
     * beam's edge. Two beam CENTRES are therefore `width + spacingGap`
     * apart, which is the `distance` below.
     */
    spacingGap: BEAM_SPACING_GAP,
    /**
     * `house` — between the centre lines of two stacked beams.
     *
     * Derived, not written down: it is `width + spacingGap`, so changing
     * either one moves it. Stored this way because a beam's centre
     * separation was quoted as 0.75 (three quarter-spaces) in the house
     * style while SMuFL's own spacing is 0.25, and the two numbers were
     * being read as if they were the same measurement.
     */
    distance: BEAM_WIDTH + BEAM_SPACING_GAP,
    wideDistance: 1.0,
    useWideBeams: false,
    /** The shortest a beam may be. */
    minLength: 1.1,
  },

  barline: {
    /** `smufl` — thinBarlineThickness / barlineThickness. */
    width: THIN_BARLINE_WIDTH,
    /** `smufl` — thinBarlineThickness, on a double barline's own thin stroke. */
    doubleWidth: THIN_BARLINE_WIDTH,
    /** `smufl` — thickBarlineThickness. */
    endWidth: THICK_BARLINE_WIDTH,
    /**
     * `smufl` — barlineSeparation: the gap inside a double barline, and
     * before a final one's thick line.
     *
     * This said 0.37 while the renderer read the font's own 0.4, so the
     * documented value and the drawn one disagreed by 0.03sp. The font is
     * the authority here and the number is now the same one.
     */
    doubleDistance: BARLINE_SEPARATION,
    endDistance: BARLINE_SEPARATION,
    /**
     * `house` — how far a `tick` barline hangs down from the staff's top
     * line. One staff space: a tick divides a section, it does not close
     * one, and a full-height stroke would read as a barline.
     */
    tickLength: 1.0,
  },

  measure: {
    /** `house` — the narrowest a measure may be drawn. */
    minWidth: 8.0,
    /**
     * The spacing SLOPE — see `spacing-law.ts`. Not a width: it is the
     * factor a note's space is multiplied by each time its duration
     * doubles.
     */
    spacing: 1.5,
    spacingDensity: 1.0,
  },

  /**
   * What sits at the head of a system, and how far apart.
   *
   * A `*LeftMargin` is the gap BEFORE the thing; a `*Distance` is the gap
   * between two of them; a `*RightMargin` is the gap after the thing
   * before whatever follows. They are not interchangeable, and getting a
   * clef's left margin where its right margin belongs shifts every
   * system's first note.
   */
  header: {
    /**
     * The three items' own advances, in staff spaces.
     *
     * A clef's advance is the room it takes before the key signature can
     * start; a key signature's advance is per accidental (so a seven-sharp
     * key is seven times as wide as a one-sharp key, plus its own right
     * margin); a time signature's is the width of the two stacked digits.
     *
     * These are WIDTHS, not margins -- the `*Margin` and `*Distance` fields
     * below the gaps between them. Separating the two is what lets the
     * layout and the drawing share one sum instead of each restating it.
     */
    clefAdvance: 3.0,
    keySignatureAdvance: 1.0,
    keySignatureRightMargin: 0.5,
    timeSignatureAdvance: 2.5,
    clefLeftMargin: 0.75,
    keysigLeftMargin: 0.5,
    timesigLeftMargin: 0.63,
    clefKeyDistance: 0.75,
    clefKeyRightMargin: 0.8,
    /** A clef or key change in the MIDDLE of a system is given more room. */
    midClefKeyRightMargin: 1.0,
    clefTimesigDistance: 1.0,
    keyTimesigDistance: 1.0,
    clefBarlineDistance: 0.5,
    keyBarlineDistance: 1.0,
    timesigBarlineDistance: 0.5,
    /**
     * The whole header to the first note, and the least it may be.
     *
     * `systemHeaderDistance` is the clear gap between the last header item
     * and the first note; the layout adds it on top of the items' own
     * advances, so a header is never merely the sum of its parts.
     */
    systemHeaderDistance: 2.5,
    systemHeaderTimeSigDistance: 2.0,
    systemHeaderMinStartOfSystemDistance: 1.25,
    /** The closing clef/key of a system to the right-hand margin. */
    systemTrailerRightMargin: 0.5,
    /** Between two accidentals of a key signature, and before a natural. */
    keysigAccidentalDistance: 0.3,
    keysigNaturalDistance: 0.4,
  },

  /**
   * How close a barline and the music either side of it may come.
   *
   * Asymmetric on purpose: a note needs more room after it before a
   * barline (`noteBarDistance`) than a barline needs before the next note
   * (`barNoteDistance`), and an accidental on that next note needs more
   * again.
   */
  barlineSpacing: {
    /**
     * The clear space AFTER a barline, before whatever comes next.
     *
     * This is also the pad at the head of a measure, because a clef stands
     * exactly where that first note would: `layout/header.ts` reads it for
     * both. It said 1.25 while the renderer padded by 0.5 -- the documented
     * number and the drawn one disagreed by three quarters of a staff
     * space on every measure of every system. The drawn value wins here for
     * the same reason `barline.doubleDistance` does: changing it would move
     * every note in every score, and 0.5 is what the layout was tuned
     * against.
     */
    barNoteDistance: 0.5,
    noteBarDistance: 1.5,
    barAccidentalDistance: 0.65,
    beginRepeatLeftMargin: 1.0,
  },

  slur: {
    /**
     * `smufl` — slurEndpointThickness / tieEndpointThickness.
     *
     * 0.1, not the 0.05 the table used to say: the font's own value was
     * read straight out of `bravura_metadata.json`, and 0.05 was a typo
     * that made the "tapered lens" shape taper to half the thickness a
     * reader's eye expects at a slur's tip.
     */
    endWidth: SLUR_END_THICKNESS,
    /** `smufl` — slurMidpointThickness. */
    midWidth: SLUR_MID_THICKNESS,
    /** `smufl` — tieEndpointThickness. */
    tieEndWidth: SLUR_END_THICKNESS,
    /** `smufl` — tieMidpointThickness. */
    tieMidWidth: SLUR_MID_THICKNESS,
    minTieLength: 1.0,
    /**
     * How high a slur (or tie) arcs, as a function of how long it is.
     *
     * There is no single number for this: the curve is shaped from the
     * span. A short curve's shoulder rises straight with its length; past
     * two staff spaces it rises logarithmically, so a slur over half a bar
     * is taller than one over two notes without a slur over a whole system
     * becoming a dome. The three numbers here are that rule's own:
     *
     *   span <= 2 spaces:  shoulder = span * shortSlope
     *   span >  2 spaces:  shoulder = min(log10(1 + (span-2)/2) * 2, logCap) + base
     *
     * `shoulder` is where the curve's two inner control points go, not
     * where the curve itself reaches — see `arcHeightForSpan`.
     */
    shoulderShortSlope: 0.25,
    shoulderBase: 0.5,
    shoulderLogCap: 3.0,
  },

  /**
   * Articulations.
   *
   * `distanceFromHead` is the ONE ink clearance every articulation uses,
   * whichever mark it is. Measured from the marked glyph's own ink rather
   * than from its origin, because a quarter rest reaches 1.5 spaces below
   * its origin while a whole rest reaches 0.54 -- one offset measured from
   * the origin cannot give both the same visible gap. See
   * `renderNoteMarks` for the measurement itself.
   */
  articulation: {
    /** Between an articulation and whatever it is placed against. */
    minDistance: 0.5,
    distanceFromHead: 0.5,
    distanceFromStem: 0.5,
    /** The mark itself, as a multiplier on full size. */
    mag: 1.0,
  },

  /**
   * Ornaments.
   *
   * An ornament sits clear of the STAFF rather than beside a notehead, so
   * it reads at a wider gap than an articulation's -- the same relationship
   * a fermata has to both, one step further out again.
   */
  ornament: {
    inkGap: 1.0,
    /**
     * §9.20's `<wavy-line>`: how far the zigzag swings above and below its
     * own centre line, and how long one full wave is. Bravura's own `wiggle`
     * glyph is the model (0.35 x 1.0 at one staff space), but the span is
     * DRAWN rather than glyphs tiled, so both are plain numbers: the shape
     * has to fit an arbitrary span exactly, and a tiled glyph cannot.
     */
    wavyAmplitude: 0.35,
    wavyWavelength: 1.0,
    /** The zigzag's own pen -- a trill extension is a hairline, not a stroke. */
    wavyLineWidth: 0.12,
    /**
     * §9.20's `<accidental-mark>`: how much smaller than a note's own
     * accidental the ornament's is, and how far it clears the ornament.
     *
     * An ornament's accidental is a qualification of the mark, not a
     * sounding accidental on the note, so it is set at two thirds -- small
     * enough to read as subordinate, large enough that a sharp is still a
     * sharp at reading size.
     */
    accidentalScale: 0.67,
    accidentalGap: 0.2,
  },

  /**
   * A fermata is read at a glance from across the page, so it takes the
   * widest gap of the three mark kinds. The same number is used over a
   * REST, so a fermata sits the same distance from a notehead as it does
   * from a quarter rest.
   */
  fermata: {
    inkGap: 1.5,
  },

  /**
   * Above- and below-staff marks, and the bands they stack in.
   *
   * §9.21 specifies which SIDE a dynamic or tempo mark goes on, not how
   * far from the staff, so these are house numbers. They are gathered
   * here rather than left at their call sites so the band order
   * (chord symbol, then words, then rehearsal mark, then tempo) is stated
   * once instead of implied by four separate constants.
   */
  marks: {
    /** Clear space between a dynamic (or hairpin) and the staff's near line. */
    dynamicGap: 2.5,
    /** Between a dynamic and the point of a hairpin starting or stopping beside it. */
    dynamicToHairpinGap: 0.5,
    /** Clearance above whatever is already stacked at a tempo mark's x. */
    tempoGap: 1.5,
    /** The tallest `metNote*` glyph's own ascent, rounded up. */
    tempoHeight: 2.8,
    /** Between a tempo note glyph (and its dot) and the "= 120" that follows. */
    tempoNoteToEqualsGap: 0.75,
    /** A bar number's clearance above whatever its measure reaches. */
    barNumberGap: 1.0,
    /** Between one above-staff text item and the next stacked at the same x. */
    textMarkGap: 1.2,
    /** Between a chord symbol's ascenders and the next thing stacked above it. */
    chordSymbolStackClearance: 0.4,
    /** How far a volta's end hooks drop toward the staff. */
    voltaHookDepth: 1.0,
    /** Between a volta bracket's line and the bar-number band beneath it. */
    voltaBarNumberClearance: 0.4,
  },

  /**
   * Spans -- the marks that reach from one note to another.
   *
   * §9.16 and §9.17 specify the SIDE and the SHAPE, not a distance, so
   * these are house numbers like the mark gaps above.
   */
  spans: {
    /** How far a slur's endpoints sit from the noteheads they span. */
    slurGap: 1.2,
    /** How far a tuplet bracket sits from the ink it has to clear. */
    tupletGap: 1.8,
    /** The extra clearance between a tuplet's bracket line and its own digit. */
    tupletNumberBracketGap: 0.25,
    /** Between an arpeggio mark and the chord's own leftmost ink. */
    arpeggioGap: 0.6,
    /** How far an arpeggio's hooks reach past the chord's outer heads. */
    arpeggioMargin: 0.5,
    /** Between two grace notes of one run. */
    graceNoteGap: 0.4,
  },

  /**
   * The octave-shift bracket ("8va" / "15mb").
   *
   * §9.21 gives the bracket's shape and its side, not its offsets, so
   * these are house numbers -- kept together because the bracket is drawn
   * from all five at once and a lone edited one puts the label off the
   * line it belongs to.
   */
  octaveShift: {
    /** Above the top staff line, clear of stems and beams on the staff. */
    gapAboveStaff: 3.2,
    /** How far the end hooks turn toward the staff. */
    hook: 0.7,
    /** How far the "8"/"15" sits in from the bracket's left end. */
    labelInset: 0.2,
    /** How far it sits above the bracket's line. */
    labelLift: 0.15,
    /** The label's own type size, in staff spaces. */
    labelSize: 1.2,
  },

  /**
   * The sustain-pedal line and its Ped/star glyphs (§9.21's `<pedal>`).
   *
   * The line's thickness is SMuFL's `pedalLineThickness`; these two are
   * the placement offsets the font says nothing about.
   */
  pedal: {
    /** The line sits this much nearer the staff than the dynamic band. */
    lineLift: 0.35,
    /** How far in from the Ped glyph the line starts. */
    startInset: 1.2,
  },

  /**
   * Line thicknesses, in staff spaces.
   *
   * Every one of these is a FALLBACK: `lineWidth()` asks the file's own
   * `<line-width>` first, then the font's `engravingDefaults`, and only
   * then reaches for the number here. They are gathered in one place so a
   * new stroke cannot invent a seventh decimal value for "thin" -- and
   * each is named after the SMuFL key it stands in for.
   */
  stroke: {
    /** `smufl` — staffLineThickness. */
    staff: STAFF_LINE_WIDTH,
    /** `smufl` — stemThickness. */
    stem: STEM_WIDTH,
    /** `smufl` — beamThickness. */
    beam: BEAM_WIDTH,
    /** `smufl` — legerLineThickness. */
    leger: LEDGER_THICKNESS,
    /** `smufl` — thinBarlineThickness. */
    thinBarline: THIN_BARLINE_WIDTH,
    /** `smufl` — thickBarlineThickness. */
    thickBarline: THICK_BARLINE_WIDTH,
    /** `smufl` — barlineSeparation. A gap, not a stroke, but it is the same table's business. */
    barlineSeparation: BARLINE_SEPARATION,
    /** `smufl` — repeatBarlineDotSeparation, used here as the dot's own diameter. */
    repeatDot: REPEAT_DOT_DIAMETER,
    /** `smufl` — dashedBarlineDashLength / dashedBarlineGapLength. */
    dashLength: 0.5,
    gapLength: 0.25,
    /** `smufl` — slurMidpointThickness. */
    slurMiddle: SLUR_MID_THICKNESS,
    /** `smufl` — tieMidpointThickness. */
    tieMiddle: SLUR_MID_THICKNESS,
    /** `smufl` — tupletBracketThickness. */
    tupletBracket: TUPLET_BRACKET_THICKNESS,
    /** `smufl` — hairpinThickness. */
    hairpin: HAIRPIN_THICKNESS,
    /** `smufl` — repeatEndingLineThickness. */
    ending: ENDING_LINE_THICKNESS,
    /** `smufl` — bracketThickness. The octave-shift bracket, and any other square bracket. */
    bracket: BRACKET_THICKNESS,
    /** `smufl` — octaveLineThickness. */
    octaveLine: OCTAVE_LINE_THICKNESS,
    /** `smufl` — pedalLineThickness. */
    pedalLine: PEDAL_LINE_THICKNESS,
    /** `smufl` — lyricLineThickness. */
    lyricLine: LYRIC_LINE_THICKNESS,
    /** `smufl` — hBarThickness. A multi-measure rest's bar. */
    hBar: H_BAR_THICKNESS,
    /** `house` — a guitar slide's own line. */
    slide: SLIDE_THICKNESS,
  },

  rest: {
    /**
     * Where a rest sits with no other voice in the way, as a count of
     * whole staff spaces DOWN from the top line: `lines % 2 ? floor(lines
     * / 2) : ceil(lines / 2)`, which on a five-line staff is 2 — the
     * middle line.
     */
    naturalLineForFiveLineStaff: 2,
    /** A whole rest moves one space UP from that. */
    wholeRestLineOffset: -1,
    /**
     * How far a rest moves out of the way when the staff has more than
     * one voice: up for voices 1 and 3, down for 2 and 4, by this many
     * whole spaces.
     */
    multiVoiceOffset: 1,
    multiVoiceTwoSpaceOffset: false,
  },
} as const;
