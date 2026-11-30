import type { VerticalDirection, VerticalSide } from './direction.js';
import type { Duration } from './duration.js';
import { assertValidStartTick } from './event-position.js';
import type { Pitch } from './pitch.js';

/**
 * Voice number within a Part -- matches MusicXML's <voice> element. Phase
 * 31/32 build real multi-voice handling (collision avoidance, rest
 * separation) on top of this; here it's just an identifying number.
 */
export type VoiceId = number;

/**
 * Every articulation MusicXML's `<articulations>` can state that this
 * engine draws, in the engine's own vocabulary.
 *
 * Declared HERE, in the layer that owns the `Note` they attach to, and
 * re-exported by `geometry/articulation.ts` -- one declaration, not two
 * that can silently drift apart. (The same non-conflicting re-export
 * situation `geometry/flag.ts` already has with `DurationType`, which is
 * why `export *` from both layers in `index.ts` stays unambiguous: both
 * names resolve to this single declaration.)
 *
 * The set is COMPLETE against MusicXML 4.0's `<articulations>` except
 * `other-articulation` (a free-form escape hatch with no fixed meaning)
 * and `scoop`/`plop`'s grandparents in `<technical>` (`fingering`,
 * `string`, `fret`, ...), which belong to their own model. Each name here
 * has a real SMuFL glyph in the bundled font -- see
 * `geometry/articulation.ts` for the glyph and the placement family.
 */
export type ArticulationType =
  | 'accent'
  | 'staccato'
  | 'tenuto'
  | 'marcato'
  | 'staccatissimo'
  | 'sforzato'
  | 'detachedLegato'
  | 'stress'
  | 'unstress'
  | 'breathMark'
  | 'caesura'
  | 'scoop'
  | 'plop'
  | 'doit'
  | 'falloff';

/**
 * Every ornament type this engine draws, in the engine's own vocabulary --
 * complete against MusicXML 4.0's `<ornaments>` except `other-ornament`
 * (free-form) and the `<wavy-line>`/`<trill-mark>` continuation, which is
 * a SPAN rather than a mark (see PLAN.md's open list).
 *
 * Declared here for the same reason as ArticulationType above.
 */
/**
 * §9.20's `<ornaments><accidental-mark>`: the accidental a trill or a turn
 * is played with, drawn BESIDE the ornament rather than on the note.
 *
 * Kept as a glyph name plus a placement, not as a MusicXML value: the file
 * may state either an accidental value or an explicit SMuFL glyph, and both
 * resolve to one drawable name here, so the renderer has one case.
 */
export interface OrnamentAccidental {
  /** The SMuFL glyph to draw, e.g. `accidentalSharp`. */
  readonly glyphName: string;
  /** Which side of the ornament's own ink the mark sits on. */
  readonly placement: 'above' | 'below';
}

export type OrnamentType =
  | 'trill'
  | 'mordent'
  | 'invertedMordent'
  | 'turn'
  | 'turnInverted'
  | 'delayedTurn'
  | 'verticalTurn'
  | 'shake'
  | 'schleifer'
  | 'haydn';

/**
 * §9.19's `<other-articulation>` / §9.20's `<other-ornament>`: a mark the
 * file names through SMuFL instead of through MusicXML's fixed enumeration.
 *
 * This is the explicit mapping policy PLAN.md N.3 asks for, and it is
 * deliberately NOT "turn every glyph into an articulation". Those two
 * elements exist so a file can state an articulation or ornament MusicXML
 * has no element for, and the schema's own documentation says the `smufl`
 * attribute is how it does that (`other-placement-text` carries `smufl`,
 * `placement`, and print-style). So:
 *
 *   - WITH a `smufl` naming a glyph this font has, the mark is drawn as
 *     that glyph, on the stated `placement` side (above when absent, the
 *     schema's own default). This is the interoperable case the attribute
 *     exists for, and dropping it would ignore a mark the file stated
 *     exactly.
 *   - WITH a `smufl` naming a glyph the font lacks, or with no `smufl` at
 *     all, there is nothing to draw -- the element's text is a free-form
 *     description for a human. That stays a stable diagnostic rather than
 *     a silent drop.
 *
 * Kept apart from `articulations`/`ornaments` because it is not one of
 * MusicXML's fixed marks: it has no engine vocabulary name, no placement
 * family, and its side comes from the file rather than from the stem.
 */
export interface ExtensionMark {
  /** The SMuFL glyph to draw, e.g. `stringsDownBow`. */
  readonly glyphName: string;
  /** Which side of the note it goes on. MusicXML's own default is `above`. */
  readonly placement: VerticalSide;
  /**
   * Which element it was read from. `<other-articulation>` and
   * `<other-ornament>` differ only in the container they live in, and the
   * writer has to put each one back where it came from for the file to
   * round-trip unchanged.
   */
  readonly kind: 'articulation' | 'ornament';
}

/** Orientation of a fermata relative to its note or rest. */
export type FermataPlacement = VerticalSide;

/** MusicXML fermata shapes with an exact bundled Bravura glyph mapping. */
export type FermataShape = 'normal';

/**
 * Phase 56/§9.24: `<tremolo type>`.
 *
 * `single` is one note whose stem carries the strokes -- a drum roll
 * written on a half note, the ordinary case in a drum chart. `start` and
 * `stop` are the two halves of a two-note tremolo, where the strokes
 * belong between the two notes rather than on either one's stem.
 */
export type TremoloType = 'single' | 'start' | 'stop';

/**
 * Phase 56/§9.25: which way a rolled chord is rolled.
 *
 * MusicXML's `<arpeggiate direction="up|down">`; absent means up, which
 * is both MusicXML's own default and the overwhelming convention.
 */
export type ArpeggioDirection = VerticalDirection;
/** MusicXML notation gesture kind, preserved so slide and glissando render distinctly. */
export type SlideKind = 'slide' | 'glissando';

/**
 * One `<beam number="N">` hint exactly as the file wrote it (§10.4).
 * §10.8 names "beams given explicitly via `<beam>` vs. left for the
 * renderer to infer" as a real cross-software divergence: a file that
 * states its own beaming is the authority on it, and this is that
 * statement, carried through unmodified rather than thrown away and
 * re-inferred.
 */
export interface BeamHint {
  /** The beam LEVEL (1 = primary/eighth beam, 2 = sixteenth, ...), from the element's `number` attribute. Defaults to 1 when absent. */
  readonly number: number;
  readonly value: 'begin' | 'continue' | 'end' | 'forward hook' | 'backward hook';
}

/**
 * One `<lyric>` syllable attached to a note (§9.22/§10.4). The syllable
 * TEXT is carried here even though §9.22's renderer cannot draw it yet
 * (Bravura has no Latin letters at all, a documented known limitation):
 * §10.7's "no silent data loss" rule means the parser's job is to
 * preserve it regardless of whether a later stage can currently use it.
 */
export interface LyricSyllable {
  /** Verse number, from the element's `number` attribute. Defaults to 1 when absent. */
  readonly number: number;
  readonly syllabic?: 'single' | 'begin' | 'middle' | 'end';
  readonly text: string;
  /** `<extend/>` -- this syllable continues as a melisma over following notes. */
  readonly extend: boolean;
}

/**
 * A single sounding note -- pitched or unpitched, doesn't matter, both use
 * this same type (see pitch.ts). Multiple Notes at the same tick within the
 * same Voice form a Chord (see chord.ts); a bare Note is always exactly one
 * notehead on its own.
 */
export interface Note {
  readonly kind: 'note';
  readonly pitch: Pitch;
  readonly duration: Duration;
  readonly voice: VoiceId;
  /**
   * Staff number within the Part, for multi-staff instruments like piano
   * (Phase 15's grand staff). Omitted means "the part's only staff."
   *
   * On a CROSS-STAFF note this is the staff the notehead is DRAWN on; see
   * `crossStaffFrom` for where the voice it belongs to lives.
   */
  readonly staff?: number;
  /**
   * MusicXML's cross-staff notation: the staff this note's VOICE belongs to,
   * when `<staff>` puts the notehead on a different one.
   *
   * Absent on the ordinary note, whose voice and notehead share a staff --
   * the case where `staff` alone says everything. Present only when the two
   * differ, which is what a beam has to know: the beam belongs to the staff
   * the voice is written on, and a note borrowed onto the other staff
   * reaches back to it with a longer stem.
   */
  readonly crossStaffFrom?: number;
  /**
   * Where this event starts within its measure, in ticks.
   *
   * Set by the parser from §10.1's own cursor, or directly by a caller
   * constructing a score. The cursor honours `<backup>`
   * and `<forward>`. It is NOT redundant with summing the durations
   * before it: a voice can legitimately have GAPS (a `<forward>` skips
   * time without writing a rest, which is how a kick drum that plays on
   * beats 1 and 3 and nothing in between is written) and can
   * legitimately start partway into the measure. Summing durations
   * silently pulls every event after a gap too early -- on this
   * project's own drum file that put the kick's beamed pair on beat 2
   * instead of beat 3.
   *
   * Optional because a hand-built `Score` (tests, a future editor) may
   * not set it; consumers fall back to the running sum, which is exactly
   * right for a voice with no gaps.
   */
  readonly startTick?: number;
  readonly tieStart?: boolean;
  readonly tieStop?: boolean;
  /**
   * Integration T: true when an UNPITCHED note's `<unpitched>` carried
   * BOTH a `<display-step>` and a `<display-octave>`, i.e. the file
   * stated where on the staff it wants the notehead.
   *
   * It decides which of two sources positions the note. A file that
   * says where a drum goes has already made the decision -- that is
   * what the elements are for -- so the drum table must not move it
   * somewhere else. A file that says nothing leaves the drum table as
   * the only answer there is.
   *
   * Optional, and absent means "not stated": a hand-built `Score` and
   * a file that omits the elements are the same case, and both want
   * the table.
   */
  readonly hasExplicitDisplayPosition?: boolean;
  /** Phase 35/§10.4: the <instrument id="..."> this note references, if any -- how a drum file distinguishes kick from snare from hi-hat, and (Phase 41) the key into a part's own GM note mapping. */
  readonly instrumentId?: string;
  /** Phase 35/§10.4: an explicit <notehead> override from the file (e.g. "x", "diamond") -- Phase 15's selectNoteheadGlyphName's highest-priority tier. */
  readonly explicitNotehead?: string;
  /** The same `<notehead>`'s `smufl` attribute -- MusicXML's `other` value names its shape there instead of in the enumeration. Used as a glyph name directly. */
  readonly explicitNoteheadSmufl?: string;
  /** MusicXML `<notehead filled="yes|no">`; overrides the duration-based fill variant. */
  readonly noteheadFilled?: boolean;
  /** MusicXML `<notehead parentheses="yes">`; rendered with SMuFL left/right wrappers. */
  readonly noteheadParentheses?: boolean;
  /** MusicXML <cue/> note metadata; cue notes use the cue note-size multiplier. */
  readonly isCue?: boolean;
  /** Phase 35/§10.4: true if this note is a <grace/> note. */
  readonly isGrace?: boolean;
  /** Phase 35/§10.4: the grace note's slash attribute -- true for an acciaccatura, false for an appoggiatura. Meaningless unless isGrace is true. */
  readonly graceSlash?: boolean;
  /** Phase 35/§10.4: an explicit <stem> direction from the file -- Phase 16's resolveStemDirection explicitDirection tier. */
  readonly explicitStemDirection?: 'up' | 'down';
  /** Phase 35/§10.4: an explicit <accidental> element's presence -- Phase 19's evaluateAccidental hasExplicitAccidental parameter. */
  readonly hasExplicitAccidental?: boolean;
  /** MusicXML <accidental smufl="..."> glyph, or its exact accidental-value mapping. */
  readonly accidentalGlyphName?: string;
  /** MusicXML `<accidental parentheses="yes">` wrapper request. */
  readonly accidentalParentheses?: boolean;
  /** MusicXML `<accidental bracket="yes">` wrapper request. */
  readonly accidentalBracket?: boolean;
  /** Integration C: which string a tablature note is played on (1 = highest-pitched string, drawn on the TOP line). */
  readonly stringNumber?: number;
  /** Integration C: which fret, 0 meaning an open string. */
  readonly fret?: number;
  /** `<technical><fingering>`: 1 index, 2 middle, 3 ring, 4 little, 0 an open string. The file's own answer, when it gives one. */
  readonly fingering?: number;
  /** `<slide>`/`<glissando>` type="start": this note slides to the next one on its string. */
  readonly slideStart?: boolean;
  /** `<slide>`/`<glissando>` type="stop": this note is where a slide arrives. */
  readonly slideStop?: boolean;
  readonly slideStartKind?: SlideKind;
  readonly slideStopKind?: SlideKind;
  /** Phase 35 Tier 2/§10.4: `<notations><articulations>` -- §9.19's marks, in document order. Absent means none. */
  readonly articulations?: readonly ArticulationType[];
  /** Phase 35 Tier 2/§10.4: `<notations><ornaments>` -- §9.20's marks, in document order. Absent means none. */
  readonly ornaments?: readonly OrnamentType[];
  /**
   * §9.19/§9.20's `<other-articulation>` and `<other-ornament>` that named a
   * drawable SMuFL glyph, in document order. Absent means the note carried
   * none, or carried only ones with nothing to draw (those are diagnostics).
   * See `ExtensionMark` for the mapping policy.
   */
  readonly extensionMarks?: readonly ExtensionMark[];
  /**
   * §9.20's `<accidental-mark>`: the accidental the ornaments above are
   * played with. Absent means every ornament keeps its plain form, which is
   * what keeps a file with no accidental-mark byte-identical.
   */
  readonly ornamentAccidentals?: readonly OrnamentAccidental[];
  /**
   * §9.20's `<wavy-line type="start">`/`type="stop"`: the zigzag extension
   * a trill is played for. A SPAN, not a mark -- so it is two endpoint
   * numbers here rather than a glyph in `ornaments`, exactly the way a
   * slur is `slurStarts`/`slurStops`. A `<wavy-line>` with no `number` is
   * number 1, per MusicXML's own default for every spanned notation.
   */
  readonly wavyLineStarts?: readonly number[];
  readonly wavyLineStops?: readonly number[];
  /** MusicXML `<notations><fermata>` presence. */
  readonly hasFermata?: boolean;
  /** MusicXML's upright/inverted fermata orientation; omitted means upright. */
  readonly fermataPlacement?: FermataPlacement;
  /** MusicXML fermata shape when a matching Bravura glyph exists; omitted means normal. */
  readonly fermataShape?: FermataShape;
  /** Phase 35 Tier 2/§10.4: the `<slur type="start">` numbers beginning at this note (§9.16). */
  readonly slurStarts?: readonly number[];
  /** Phase 35 Tier 2/§10.4: the `<slur type="stop">` numbers ending at this note (§9.16). */
  readonly slurStops?: readonly number[];
  /** Phase 35 Tier 2/§10.4: `<notations><tuplet type="start">` (§9.17). */
  readonly tupletStart?: boolean;
  /** Phase 35 Tier 2/§10.4: `<notations><tuplet type="stop">` (§9.17). */
  readonly tupletStop?: boolean;
  /** Phase 35 Tier 2/§10.4/§10.8: the file's own `<beam>` hints for this note, if it gave any. */
  readonly beams?: readonly BeamHint[];
  /** Phase 35 Tier 2/§10.4: `<lyric>` syllables attached to this note (§9.22). */
  readonly lyrics?: readonly LyricSyllable[];
  /**
   * Phase 56/§9.24: how many strokes `<tremolo>` asks for, clamped to
   * what the font can draw (1-3). Present means "this note has a
   * tremolo"; absent means it does not, so a note from a file with no
   * tremolo produces exactly the object it produced before this phase.
   */
  readonly tremoloStrokes?: number;
  /** Phase 56/§9.24: `<tremolo type>`; absent means `single`. */
  readonly tremoloType?: TremoloType;
  /**
   * Phase 56/§9.26: `<notations><harmonic>` -- the note sounds a harmonic
   * and is drawn with a diamond head: guitar notation's own way of saying
   * "touch the string here, don't stop it".
   */
  readonly isHarmonic?: boolean;
  /** Phase 56/§9.25: `<arpeggiate>` on this note's chord -- roll up or down. */
  readonly arpeggiate?: ArpeggioDirection;
  /** Phase 56/§9.25: `<non-arpeggiate>` -- the bracket that says "do NOT roll this chord". */
  readonly nonArpeggiate?: boolean;
}

export interface NoteInit {
  pitch: Pitch;
  duration: Duration;
  voice: VoiceId;
  staff?: number;
  startTick?: number;
  tieStart?: boolean;
  tieStop?: boolean;
  explicitNotehead?: string;
  explicitNoteheadSmufl?: string;
  noteheadFilled?: boolean;
  noteheadParentheses?: boolean;
  instrumentId?: string;
  isCue?: boolean;
  isGrace?: boolean;
  graceSlash?: boolean;
  explicitStemDirection?: 'up' | 'down';
  hasExplicitAccidental?: boolean;
  accidentalGlyphName?: string;
  accidentalParentheses?: boolean;
  accidentalBracket?: boolean;
  stringNumber?: number;
  fret?: number;
  fingering?: number;
  slideStart?: boolean;
  slideStop?: boolean;
  slideStartKind?: SlideKind;
  slideStopKind?: SlideKind;
  articulations?: readonly ArticulationType[];
  ornaments?: readonly OrnamentType[];
  extensionMarks?: readonly ExtensionMark[];
  hasFermata?: boolean;
  fermataPlacement?: FermataPlacement;
  fermataShape?: FermataShape;
  slurStarts?: readonly number[];
  slurStops?: readonly number[];
  tupletStart?: boolean;
  tupletStop?: boolean;
  beams?: readonly BeamHint[];
  lyrics?: readonly LyricSyllable[];
  tremoloStrokes?: number;
  tremoloType?: TremoloType;
  isHarmonic?: boolean;
  arpeggiate?: ArpeggioDirection;
  nonArpeggiate?: boolean;
}

export function note(init: NoteInit): Note {
  assertValidStartTick(init.startTick);
  return { kind: 'note', ...init };
}
