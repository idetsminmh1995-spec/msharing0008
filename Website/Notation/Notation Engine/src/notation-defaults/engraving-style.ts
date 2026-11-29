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
 * written down ONCE.
 *
 * Each of these is the value of exactly one key. There is no second name
 * for the same ink anywhere in this table: a staff line's thickness is
 * `staff.lineWidth`, full stop, and the renderer reads that key rather
 * than a `stroke.staff` echo of it.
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
const TUPLET_BRACKET_THICKNESS = 0.16;
const HAIRPIN_THICKNESS = 0.16;
const ENDING_LINE_THICKNESS = 0.16;
const OCTAVE_LINE_THICKNESS = 0.16;
const PEDAL_LINE_THICKNESS = 0.16;
const LYRIC_LINE_THICKNESS = 0.16;
const SLIDE_THICKNESS = 0.13;
const SLUR_END_THICKNESS = 0.1;
const H_BAR_THICKNESS = 1.0;
const BRACKET_THICKNESS = 0.16;

export const ENGRAVING_STYLE = {
  /**
   * One staff space, in millimetres, at the default page scale.
   *
   * The one value here the renderer does not read: the engine draws in
   * staff spaces and never converts to physical units, so this exists
   * for a host that has to place the drawing on paper. It is a mirror of
   * the exported `SPATIUM_MM` rather than a second number.
   */
  spatiumMm: SPATIUM_MM,

  staff: {
    /** `smufl` — staffLineThickness. */
    lineWidth: STAFF_LINE_WIDTH,
    /** `house` — the clearance between two staves, and the floor between two systems. */
    staffDistance: 6.5,
    minSystemDistance: 8.5,
    /**
     * `house` — between two PARTS of one system, measured between their
     * bottom lines. Wider than `staffDistance` because two parts carry
     * their own dynamics, lyrics and chord symbols in that band.
     */
    partDistance: 12,
    braceDistance: 6.5,
    bracketDistance: 1.6,
    bracketHook: 0.6,
    bracketNestGap: 0.9,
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
    /**
     * `smufl` — accidentalNoteDistance is not a font number; this is the
     * gap the engine draws: from the notehead's own left edge to the
     * accidental's ink. 0.16, the same figure a barline keeps from the
     * note after it, because both are the same optical gap.
     */
    accidentalNoteDistance: 0.16,
    /**
     * `house` — how far apart two accidentals in one chord must sit
     * vertically before they can share a column. A second's worth of
     * vertical ink, so a stacked pair always splits into two columns.
     */
    accidentalColumnClearance: 2.5,
    /**
     * `house` — a cue note, as a multiplier on full size.
     *
     * A cue is the conductor's reminder of another part's music, drawn
     * small and light so no one mistakes it for the part being played.
     * 0.75 is the drawn value; grace notes are not scaled at all, since
     * Bravura ships pre-sized grace glyphs for every notehead shape.
     */
    cueNoteMag: 0.75,
    dotMag: 1.0,
    accidentalDistance: 0.25,
    smallNoteMag: 0.7,
    graceNoteMag: 0.7,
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
    /** The shortest a beam may be. */
    minLength: 1.1,
    /**
     * `house` — how far a curved-style beam bows away from its own straight
     * line, at the midpoint, in staff spaces. A rendering choice rather than
     * an engraving convention: §9.13 says a beam is straight, and this is the
     * small exception for a style that asks for the other reading.
     */
    curveBow: 0.3,
    wideDistance: 1.0,
    useWideBeams: false,
  },

  barline: {
    /** `smufl` — thinBarlineThickness / barlineThickness. */
    width: THIN_BARLINE_WIDTH,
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
    /**
     * `house` — where a repeat barline's two dots sit, measured UP from the
     * staff's bottom line: the second and third spaces. A pair of dots in
     * those two spaces is what every repeat sign has looked like since
     * movable type, and the two numbers are here together so they cannot
     * drift apart into an uneven pair.
     */
    repeatDotUpperY: -1.5,
    repeatDotLowerY: -2.5,
    doubleWidth: THIN_BARLINE_WIDTH,
    endDistance: BARLINE_SEPARATION,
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
    /**
     * `house` — air after a measure's last event, so nothing sits flush
     * against the closing barline. Part of the measure's own minimum
     * width, not of the note spacing law.
     */
    trailingMargin: 2.0,
  },

  /**
   * The head of a system, and the same head repeated mid-system.
   *
   * Five numbers, and they are the WHOLE of it: an item's advance is its
   * own slot (ink plus the gap after it), so there is no separate "left
   * margin" or "right margin" to fall out of step with the advance. That
   * is deliberate. A table with both a clef's advance and a clef's left
   * margin invites the layout to read one and the drawing to read the
   * other, and the symptom is a first note printed under a clef.
   *
   * `layout/header.ts` states the sum once; the mid-system clef/key/time
   * change in the renderer reads the same four advances, so a system's
   * first clef and a clef change halfway through a bar cannot drift apart.
   */
  header: {
    /**
     * A clef's slot: its ink plus the air before the key signature.
     */
    clefAdvance: 3.0,
    /**
     * One key-signature accidental's slot. A seven-sharp key is seven of
     * these; the renderer spaces its accidentals by exactly this, so the
     * room reserved and the ink drawn are the same number.
     */
    keySignatureAdvance: 1.0,
    /** The air after a key signature, before the time signature. */
    keySignatureRightMargin: 0.5,
    /** A time signature's slot: the two stacked digits plus their air. */
    timeSignatureAdvance: 2.5,
    /**
     * The air between a mid-system clef/key/time change and the note it
     * precedes. Reserved before the change and used as its drawing
     * offset, for the same reason the advances above are shared.
     */
    midSystemPad: 0.5,
    clefLeftMargin: 0.75,
    keysigLeftMargin: 0.5,
    timesigLeftMargin: 0.63,
    clefKeyDistance: 0.75,
    clefKeyRightMargin: 0.8,
    midClefKeyRightMargin: 1.0,
    clefTimesigDistance: 1.0,
    keyTimesigDistance: 1.0,
    clefBarlineDistance: 0.5,
    keyBarlineDistance: 1.0,
    timesigBarlineDistance: 0.5,
    systemHeaderDistance: 2.5,
    systemHeaderTimeSigDistance: 2.0,
    systemHeaderMinStartOfSystemDistance: 1.25,
    systemTrailerRightMargin: 0.5,
    keysigAccidentalDistance: 0.3,
    keysigNaturalDistance: 0.4,
  },

  /**
   * A time signature's own two baselines, measured from the staff's bottom
   * line.
   *
   * The digits are placed by their BASELINE, not by their box, so each of
   * these is "the line the digit sits on": the numerator on the top line's
   * space and the denominator on the bottom line's, half a staff above and
   * below the middle. A `common`/`cut` symbol is one tall glyph and is
   * centred on the middle line instead, which is the third number.
   */
  timeSignature: {
    numeratorBaseline: -3,
    denominatorBaseline: -1,
    symbolBaseline: -2,
  },

  /**
   * How close a barline and the music after it may come.
   *
   * One number, because a barline only ever meets music on one side in
   * this engine: the note before a barline is placed by the spacing law,
   * which already prices its own duration's trailing room, and the note
   * after it starts from this clearance.
   *
   * It is also the pad at the head of a system, because a clef stands
   * exactly where that first note would. `layout/header.ts` reads it for
   * both, so the two cannot disagree -- they used to (a documented 1.25
   * against a drawn 0.5 on every measure of every system).
   */
  barlineSpacing: {
    /** The clear space AFTER a barline, before whatever comes next. */
    barNoteDistance: 0.5,
    noteBarDistance: 1.5,
    barAccidentalDistance: 0.65,
    beginRepeatLeftMargin: 1.0,
  },

  slur: {
    /**
     * `smufl` — slurMidpointThickness / tieMidpointThickness, which the
     * font gives the same value.
     *
     * A slur and a tie are drawn as the same tapered lens, so they are
     * the same thickness at the peak. There is no separate endpoint
     * thickness here: `renderSlur`/`renderTie` taper the lens to a POINT
     * rather than to the font's 0.1 -- under half a pixel at the sizes
     * this engine draws, and the difference is not visible on the page.
     */
    midWidth: SLUR_MID_THICKNESS,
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
    endWidth: SLUR_END_THICKNESS,
    tieEndWidth: SLUR_END_THICKNESS,
    tieMidWidth: SLUR_MID_THICKNESS,
    minTieLength: 1.0,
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
    /** The ONE ink clearance every articulation keeps, whatever the mark. */
    distanceFromHead: 0.5,
    minDistance: 0.5,
    distanceFromStem: 0.5,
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
    wavyAmplitude: 0.35,
    wavyWavelength: 1.0,
    wavyLineWidth: 0.12,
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
    /** A rehearsal mark's frame: the air inside it, and its own stroke. */
    rehearsalFramePadding: 0.45,
    rehearsalFrameThickness: 0.16,
    /** Between a volta bracket's line and the bar-number band beneath it. */
    voltaBarNumberClearance: 0.4,
  },

  /**
   * A volta's own number label ("1.", "1, 2.").
   *
   * The bracket's shape is `bracketLines`; where the number sits on it is
   * the volta's own business and nothing else reads these two.
   */
  voltaLabel: {
    /** How far in from the bracket's left end the number starts. */
    inset: 0.45,
    /** How far below the bracket's line it sits -- inside the bracket, as a songbook prints it. */
    drop: 1.15,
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
    /** `smufl` — repeatBarlineDotSeparation, used here as the dot's own diameter. */
    repeatDot: REPEAT_DOT_DIAMETER,
    /** `smufl` — dashedBarlineDashLength / dashedBarlineGapLength. */
    dashLength: 0.5,
    gapLength: 0.25,
    /** `smufl` — tupletBracketThickness. */
    tupletBracket: TUPLET_BRACKET_THICKNESS,
    /** `smufl` — hairpinThickness. */
    hairpin: HAIRPIN_THICKNESS,
    /** `smufl` — repeatEndingLineThickness. */
    ending: ENDING_LINE_THICKNESS,
    /** `smufl` — octaveLineThickness. */
    octaveLine: OCTAVE_LINE_THICKNESS,
    /** `smufl` — pedalLineThickness. */
    pedalLine: PEDAL_LINE_THICKNESS,
    /** `smufl` — lyricLineThickness. */
    lyricLine: LYRIC_LINE_THICKNESS,
    /** `house` — a guitar slide's own line. */
    slide: SLIDE_THICKNESS,
    staff: STAFF_LINE_WIDTH,
    stem: STEM_WIDTH,
    beam: BEAM_WIDTH,
    leger: LEDGER_THICKNESS,
    thinBarline: THIN_BARLINE_WIDTH,
    thickBarline: THICK_BARLINE_WIDTH,
    barlineSeparation: BARLINE_SEPARATION,
    slurMiddle: SLUR_MID_THICKNESS,
    tieMiddle: SLUR_MID_THICKNESS,
    bracket: BRACKET_THICKNESS,
    hBar: H_BAR_THICKNESS,
  },

  /**
   * The rolled-chord squiggle (§9.25).
   *
   * A wave's amplitude and its density are one decision: too few waves
   * and a tall chord's roll reads as a zigzag rather than a ripple, too
   * many and a two-note chord is a scribble. Both live here so the pair
   * can be read together.
   */
  arpeggio: {
    /** How far the squiggle swings either side of its centre line. */
    amplitude: 0.28,
    /** The lean, as a fraction of the amplitude, so the roll's direction reads without the mark drifting into the chord. */
    leanPerAmplitude: 0.6,
    /** One full zigzag per this many staff spaces, so the wave density stays constant as a chord grows. */
    spacesPerWave: 0.62,
    /** At least this many waves, however short the chord -- a two-note chord still has to read as a squiggle. */
    minWaves: 5,
  },

  /** A hairpin's wide end: the half-height it opens to. */
  hairpin: {
    spread: 1.0,
  },

  /**
   * A tuplet bracket's own hook, and its digit's place on the line.
   *
   * §9.17 gives the bracket's side and when it is needed, not its
   * proportions -- so these are house numbers, the same kind as the
   * spans above.
   */
  tuplet: {
    /** How far each end turns back toward the notes. */
    hookLength: 0.5,
  },

  /**
   * What happens when two voices share a tick (§9.14).
   *
   * A notehead's own width is about 1.2 spaces, so a threshold below that
   * puts two voices' heads on top of each other; the rule fires when the
   * heads overlap, which is what this distance measures.
   */
  voice: {
    noteheadCollisionThreshold: 1.0,
  },

  /** A metronome mark's own pieces (§9.21's `<metronome>`). */
  metronome: {
    /**
     * Between the note glyph and its augmentation dot.
     *
     * The house `dotNoteDistance` is measured from a NOTEHEAD, and a
     * `metNote` glyph carries its stem inside the same glyph, so the dot
     * is already past the notehead by the time the glyph ends. This is
     * just enough space to keep it off the stem.
     */
    dotGap: 0.25,
  },

  /** A lyric row's own offsets (§9.22). */
  lyric: {
    /**
     * How far above the text baseline a hyphen is raised, as a fraction
     * of the text size. Bravura's `lyricsHyphenBaseline` straddles the
     * baseline (+0.14 to -0.136), so drawn as-is it reads as an
     * underscore; roughly half an x-height puts it where a songbook does.
     */
    hyphenRise: 0.32,
    /** How far below the baseline the melisma extender line sits, as a fraction of the text size. */
    extenderDrop: 0.15,
  },

  /**
   * A guitar slide's own numbers (§ the `<slide>`/`<glissando>` marks).
   *
   * A slide is a straight line. A GLISSANDO is the same line with a shallow
   * wave on it, and the three numbers below decide that wave: how many
   * staff spaces of span one wave covers, how far it swings either side,
   * and the span below which it stops shrinking (or the wave would be
   * invisible on a short slide).
   */
  slide: {
    /** One full wave per this many staff spaces of span. */
    spacesPerWave: 4,
    /** The wave's swing either side of the line, at its widest. */
    maxAmplitude: 0.28,
    /** The floor, so a short glissando still reads as a wave and not as a line. */
    minAmplitude: 0.12,
    /** The span at which the amplitude is at its mid-point between floor and ceiling. */
    amplitudeSpanDivisor: 24,
    /** One staff space of wave is drawn with at least this many segments, so the curve stays smooth on a short glissando. */
    minSteps: 4,
    /** ...and one segment per this many staff spaces of span, so a long one is not drawn as a staircase. */
    staffSpacesPerStep: 1.5,
  },

  /**
   * The title block in a page's top margin: how far above the margin's
   * floor each line's baseline sits.
   *
   * The layout reserves the margin; these two decide where in it the two
   * lines are SET. A title sits high in the margin and the composer low,
   * which is what makes them read as two ranks of one heading rather
   * than as two unrelated strings.
   */
  titleBlock: {
    /** How far above `top + marginTop` the title's baseline sits. */
    titleLift: 2.5,
    /** And the composer's. */
    composerLift: 0.5,
  },

  /** A tablature digit's mask, which hides the string line behind it. */
  tab: {
    /** Half the mask's height -- enough to clear the digits without eating the neighbouring lines. */
    maskHalfHeight: 0.42,
    /** Padding either side of the digits, so the line stops slightly clear of them. */
    maskPadding: 0.12,
  },

  rest: {
    /**
     * A whole rest hangs from the line ABOVE the middle one: its glyph's
     * ink sits almost entirely below its own baseline, so one space up is
     * what puts the block on the line a reader expects.
     *
     * Every other rest sits on the middle line, which is derived from the
     * staff's own line count by `middleLineY` — there is no per-staff-size
     * constant to keep in step.
     */
    wholeRestLineOffset: -1,
    /**
     * `house` — the least vertical gap two voices' rests keep, and the
     * floor for a whole or half rest against a chord: those two are tall
     * glyphs and read as a block, so they take the wider gap.
     */
    toRestClearance: 0.55,
    /** `house` — the same floor for a shorter rest against a chord. */
    toChordClearance: 0.35,
    /**
     * How far a rest moves out of the way when the staff has more than
     * one voice: up for voices 1 and 3, down for 2 and 4, by this many
     * whole spaces.
     */
    multiVoiceOffset: 1,
    multiVoiceTwoSpaceOffset: false,
    naturalLineForFiveLineStaff: 2,
  },

  /**
   * The debug overlays (§18.3): a box and a skyline are drawn thin on
   * purpose, since an overlay that obscures what it measures is useless.
   * A skyline gets twice the box's weight because two skylines often lie
   * on top of each other, and the pair still has to separate.
   */
  debugOverlay: {
    thickness: 0.04,
    /** How much heavier a skyline is than a box. */
    skylineWeight: 2,
  },
} as const;
