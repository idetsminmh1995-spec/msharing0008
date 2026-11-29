import type { ArticulationType, OrnamentType } from '../../core/note.js';

/**
 * `<other-articulation>` and `<other-ornament>` are MusicXML's escape
 * hatch: they carry free TEXT, not a mark name, so a reader that only
 * knows the fixed element names has nothing to look up. Exporters use them
 * anyway, and what they write is usually the name of a fixed mark
 * (`marcato`, `upper-mordent`) or its SMuFL glyph name
 * (`articAccentAbove`, `ornamentTrill`).
 *
 * The policy here is narrow on purpose: a text that names a mark this
 * engine can DRAW is drawn as that mark, and anything else is reported
 * rather than guessed at. Drawing a named accent is a rename; inventing a
 * mark from `harmonic` or `zigzag` would be interpretation, which is what
 * the diagnostic exists to avoid.
 */
export interface OtherNotationPolicyEntry {
  /** Every spelling this entry answers to, compared after normalizing. */
  readonly texts: readonly string[];
  readonly articulation?: ArticulationType;
  readonly ornament?: OrnamentType;
}

/**
 * Lowercase, drop everything that is not a letter or digit, so `Strong
 * Accent`, `strong-accent` and `strong_accent` are one key. SMuFL glyph
 * names collapse the same way (`articAccentAbove` -> `articaccentabove`).
 */
export function normalizeOtherNotationText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const OTHER_ARTICULATION_POLICY: readonly OtherNotationPolicyEntry[] = [
  {
    texts: ['accent', 'articaccent', 'articaccentabove', 'articaccentbelow'],
    articulation: 'accent',
  },
  {
    texts: ['strongaccent', 'marcato', 'articmarcato', 'articmarcatoabove', 'articmarcatobelow'],
    articulation: 'marcato',
  },
  { texts: ['softaccent', 'sforzato', 'sforzando', 'sfz'], articulation: 'sforzato' },
  {
    texts: ['staccato', 'articstaccato', 'articstaccatoabove', 'articstaccatobelow'],
    articulation: 'staccato',
  },
  {
    texts: ['staccatissimo', 'articstaccatissimo', 'articstaccatissimoabove'],
    articulation: 'staccatissimo',
  },
  {
    texts: ['tenuto', 'artictenuto', 'artictenutoabove', 'artictenutobelow'],
    articulation: 'tenuto',
  },
  {
    texts: ['detachedlegato', 'portato', 'artictenutostaccato', 'artictenutostaccatoabove'],
    articulation: 'detachedLegato',
  },
  { texts: ['stress', 'articstress'], articulation: 'stress' },
  { texts: ['unstress', 'articunstress'], articulation: 'unstress' },
  { texts: ['breathmark', 'breath', 'breathmarkcomma'], articulation: 'breathMark' },
  { texts: ['caesura', 'caesuracurved'], articulation: 'caesura' },
  { texts: ['scoop'], articulation: 'scoop' },
  { texts: ['plop'], articulation: 'plop' },
  { texts: ['doit'], articulation: 'doit' },
  { texts: ['falloff'], articulation: 'falloff' },
];

const OTHER_ORNAMENT_POLICY: readonly OtherNotationPolicyEntry[] = [
  { texts: ['trill', 'trillmark', 'ornamenttrill'], ornament: 'trill' },
  { texts: ['mordent', 'lowermordent', 'ornamentmordent'], ornament: 'mordent' },
  {
    texts: ['invertedmordent', 'uppermordent', 'shorttrill', 'ornamentshorttrill'],
    ornament: 'invertedMordent',
  },
  { texts: ['turn', 'ornamentturn'], ornament: 'turn' },
  { texts: ['invertedturn', 'ornamentturninverted'], ornament: 'turnInverted' },
  { texts: ['delayedturn', 'turnslash', 'ornamentturnslashed'], ornament: 'delayedTurn' },
  { texts: ['verticalturn', 'ornamentturnup'], ornament: 'verticalTurn' },
  { texts: ['shake', 'ornamentshake'], ornament: 'shake' },
  { texts: ['schleifer', 'ornamentschleifer'], ornament: 'schleifer' },
  { texts: ['haydn', 'ornamenthaydn'], ornament: 'haydn' },
];

function lookup(
  policy: readonly OtherNotationPolicyEntry[],
  text: string,
): OtherNotationPolicyEntry | undefined {
  const key = normalizeOtherNotationText(text);
  if (key === '') return undefined;
  return policy.find((entry) => entry.texts.includes(key));
}

/** The articulation `<other-articulation>TEXT</other-articulation>` names, if it names one. */
export function articulationFromOtherArticulation(text: string): ArticulationType | undefined {
  return lookup(OTHER_ARTICULATION_POLICY, text)?.articulation;
}

/** The ornament `<other-ornament>TEXT</other-ornament>` names, if it names one. */
export function ornamentFromOtherOrnament(text: string): OrnamentType | undefined {
  return lookup(OTHER_ORNAMENT_POLICY, text)?.ornament;
}

/** Every spelling the articulation policy answers to -- for docs and tests. */
export function otherArticulationPolicyTexts(): readonly string[] {
  return OTHER_ARTICULATION_POLICY.flatMap((entry) => entry.texts);
}

/** Every spelling the ornament policy answers to -- for docs and tests. */
export function otherOrnamentPolicyTexts(): readonly string[] {
  return OTHER_ORNAMENT_POLICY.flatMap((entry) => entry.texts);
}
