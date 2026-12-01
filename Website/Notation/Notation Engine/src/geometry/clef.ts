import type { PitchStep } from '../core/pitch.js';

/**
 * A linear index across the 7-note diatonic scale (C=0..B=6 within an
 * octave, +7 per octave) -- lets us measure the distance between any two
 * (step, octave) pairs as a single integer, regardless of accidentals
 * (which don't affect staff position at all: C# and C sit on the exact
 * same line/space).
 */
function stepOffset(step: PitchStep): number {
  // A switch (exhaustively covering PitchStep) rather than a Record
  // lookup: under this project's noUncheckedIndexedAccess, indexing a
  // Record always types as `T | undefined` even when every key is
  // covered, which would need a non-null assertion here instead.
  switch (step) {
    case 'C':
      return 0;
    case 'D':
      return 1;
    case 'E':
      return 2;
    case 'F':
      return 3;
    case 'G':
      return 4;
    case 'A':
      return 5;
    case 'B':
      return 6;
  }
}

export function diatonicIndex(step: PitchStep, octave: number): number {
  return octave * 7 + stepOffset(step);
}

/**
 * A clef: a reference (step, octave) pinned to a reference Y position
 * (staff-space units, matching Phase 9's bottom-line-at-y=0 convention),
 * plus an octave shift for 8va/8vb variants. From that one reference
 * point, staffPositionForPitch() below computes the position of ANY
 * pitch -- no per-clef lookup table of "which note sits where" needed.
 */
export interface ClefDefinition {
  readonly name: string;
  /** The SMuFL glyph name used to draw this clef (see Phase 5's getGlyph). */
  readonly glyphName: string;
  /**
   * Whether this clef maps pitches to staff positions at all.
   * `false` for tab clef, where a string number (not a pitch) determines
   * vertical position instead -- tab-specific placement is a later
   * phase's job, not this one's.
   */
  readonly positionsByPitch: boolean;
  /** Diatonic index (see diatonicIndex()) of the reference pitch. Only meaningful when positionsByPitch is true. */
  readonly referenceDiatonicIndex?: number;
  /** Y position (staff-space units) where the reference pitch sits. Only meaningful when positionsByPitch is true. */
  readonly referenceY?: number;
  /**
   * Octaves to ADD to a pitch's actual octave before computing its
   * position -- e.g. +1 for a treble clef marked "8" below (vocal tenor
   * clef: the pitch SOUNDS an octave lower than a plain treble clef would
   * notate it, so to find where it's DRAWN, add an octave first). 0 for a
   * plain clef, -1 for an "8" above (ottava alta) variant.
   */
  readonly octaveShift: number;
  /**
   * Y position (staff-space units) at which to DRAW this clef's glyph --
   * i.e. where the glyph's own SMuFL design origin must land.
   *
   * Deliberately SEPARATE from `referenceY`, which answers a different
   * question (where a given PITCH sits). For most clefs the two coincide,
   * because a clef glyph's origin is by design the very line it names --
   * gClef's origin is the G line, fClef's is the F line. They diverge for
   * the percussion clef, whose `referenceY` borrows treble's line purely
   * to map <unpitched> display positions, while its glyph (a symmetric
   * bar pair, SMuFL bBox -1.0..+1.0) must sit centred on the MIDDLE line
   * instead. Conflating the two is exactly what drew the bass clef three
   * staff spaces too low before Integration A.
   */
  readonly glyphY: number;
  /**
   * Whether a key signature is drawn on this staff.
   *
   * Separate from `positionsByPitch`, and the two genuinely differ: a
   * PERCUSSION clef positions by pitch (it maps `<unpitched>`
   * display-step/octave through treble's own reference line) but has no
   * key -- a drum staff never carries a signature. A TAB staff says
   * which fret, not which pitch, so an accidental in front of it means
   * nothing either.
   *
   * Found in the final end-to-end review: the renderer had no such
   * predicate, and `mapClef` falls back to `keySigClefName: 'treble'`
   * for both clefs so that nothing throws -- which stopped the error and
   * started drawing a treble key signature on a tab staff instead,
   * visible on the user's own guitar file.
   */
  readonly takesKeySignature: boolean;
}

function clef(
  name: string,
  glyphName: string,
  referencePitchStep: PitchStep,
  referenceOctave: number,
  referenceY: number,
  octaveShift = 0,
  glyphYOverride?: number,
): ClefDefinition {
  return {
    name,
    glyphName,
    positionsByPitch: true,
    takesKeySignature: name !== 'percussion',
    referenceDiatonicIndex: diatonicIndex(referencePitchStep, referenceOctave),
    referenceY,
    octaveShift,
    // A pitch clef's glyph origin IS the line it names, so these coincide
    // by default; `glyphYOverride` exists for the clefs where they don't.
    glyphY: glyphYOverride ?? referenceY,
  };
}

// Reference points below were each hand-verified against the standard
// mnemonics for that clef's staff (e.g. treble's lines E-G-B-D-F, bass's
// G-B-D-F-A) before being committed.

/** G4 on the second line from the bottom (index 1, y=-1). */
export const TREBLE_CLEF: ClefDefinition = clef('treble', 'gClef', 'G', 4, -1);

/** F3 on the second line from the top (index 3, y=-3). */
export const BASS_CLEF: ClefDefinition = clef('bass', 'fClef', 'F', 3, -3);

/** C4 on the middle line (index 2, y=-2). */
export const ALTO_CLEF: ClefDefinition = clef('alto', 'cClef', 'C', 4, -2);

/** C4 on the second line from the top (index 3, y=-3). */
export const TENOR_CLEF: ClefDefinition = clef('tenor', 'cClef', 'C', 4, -3);

/** C4 on the bottom line (index 0, y=0). */
export const SOPRANO_CLEF: ClefDefinition = clef('soprano', 'cClef', 'C', 4, 0);

/** C4 on the second line from the bottom (index 1, y=-1). */
export const MEZZO_SOPRANO_CLEF: ClefDefinition = clef('mezzo-soprano', 'cClef', 'C', 4, -1);

/** C4 on the top line (index 4, y=-4). */
export const BARITONE_C_CLEF: ClefDefinition = clef('baritone-c', 'cClef', 'C', 4, -4);

/** Treble clef, sounding one octave lower than written (vocal tenor clef). */
export const TREBLE_8VB_CLEF: ClefDefinition = clef('treble8vb', 'gClef8vb', 'G', 4, -1, 1);

/** Treble clef, sounding one octave higher than written. */
export const TREBLE_8VA_CLEF: ClefDefinition = clef('treble8va', 'gClef8va', 'G', 4, -1, -1);

/**
 * Percussion clef -- deliberately reuses treble's reference line/octave
 * shift. There is no single universal standard for which line an
 * unpitched instrument's displayStep/displayOctave should land on; in
 * practice, MusicXML files calibrate their <unpitched>
 * display-step/display-octave values as if a treble-clef mapping applies,
 * so matching that is what makes real-world percussion files position
 * correctly.
 */
export const PERCUSSION_CLEF: ClefDefinition = clef(
  'percussion',
  'unpitchedPercussionClef1',
  'G',
  4,
  -1,
  0,
  // Glyph placement diverges from referenceY here: SMuFL's own bBox for
  // this glyph is symmetric (-1.0..+1.0), so its origin is its centre and
  // it belongs on the staff's MIDDLE line (-2), not the G line (-1).
  -2,
);

/** Tab clef -- string number (not pitch) determines vertical position; positionsByPitch is false. */
export const TAB_CLEF: ClefDefinition = {
  name: 'tab',
  glyphName: '6stringTabClef',
  positionsByPitch: false,
  takesKeySignature: false,
  octaveShift: 0,
  // SMuFL's 6stringTabClef bBox spans roughly -3..+3, i.e. its origin is
  // its own centre, so it belongs on the centre line of a six-line tab
  // staff: lines at 0..-5, centre -2.5. This is a staff POSITION, and the
  // renderer scales it by the staff's own line distance when drawing (tab
  // spaces its lines 1.5 apart), so it lands on the centre line of a real
  // tab staff whatever its declared <staff-lines>.
  glyphY: -2.5,
};

/**
 * Computes the Y position (staff-space units, Phase 9's convention) of a
 * pitch under a given clef. Each diatonic step is exactly 0.5 staff-space
 * (adjacent line-to-space or space-to-line); Y decreases as pitch rises,
 * matching Phase 9's "higher lines are more negative" convention.
 *
 * Throws if `clef.positionsByPitch` is false (e.g. tab clef) -- callers
 * must check that themselves first, since there's no sensible numeric
 * fallback to return.
 */
export function staffPositionForPitch(
  clefDef: ClefDefinition,
  step: PitchStep,
  octave: number,
): number {
  if (
    !clefDef.positionsByPitch ||
    clefDef.referenceDiatonicIndex === undefined ||
    clefDef.referenceY === undefined
  ) {
    throw new Error(`Clef "${clefDef.name}" does not position notes by pitch (e.g. tab clef).`);
  }
  const shiftedIndex = diatonicIndex(step, octave + clefDef.octaveShift);
  const stepsFromReference = shiftedIndex - clefDef.referenceDiatonicIndex;
  return clefDef.referenceY - stepsFromReference * 0.5;
}
