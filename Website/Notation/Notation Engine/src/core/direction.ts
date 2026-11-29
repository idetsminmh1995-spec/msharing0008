/**
 * The two words this engine uses to say which way something points.
 *
 * Almost every mark has a side, and there are only two vocabularies for
 * it: `up`/`down` for things that run along a stem, and `above`/`below`
 * for things that sit off a staff. Both were declared four times over --
 * a stem, a beam and an arpeggio each had their own `'up' | 'down'`, and
 * an arc, an articulation, a fermata and an octave bracket each had their
 * own `'above' | 'below'`.
 *
 * The names stay where they are, because "which way a stem points" and
 * "which way an arpeggio rolls" are different questions with the same two
 * answers, and a reader should not have to learn a generic word for each.
 * Only the vocabulary is shared.
 *
 * This lives in `core/` because it is the one layer everything else may
 * import without a cycle: `geometry/` already imports `core/`, and
 * `notation-defaults/` is imported BY `geometry/`, so a drum table that
 * needs to say "stem down" cannot reach into `geometry/stem.ts` for the
 * word.
 */

/** Up or down: a stem, a beam's slope, an arpeggio's roll. */
export type VerticalDirection = 'up' | 'down';

/** Above or below: an arc's bulge, an articulation's place, a fermata, an octave bracket. */
export type VerticalSide = 'above' | 'below';
