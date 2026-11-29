import type { OrnamentType } from '../core/note.js';

// Declared in core/note.ts and re-exported here -- see the identical
// note in geometry/articulation.ts.
export type { OrnamentType };

const GLYPH_NAMES: Readonly<Record<OrnamentType, string>> = {
  trill: 'ornamentTrill',
  mordent: 'ornamentMordent',
  // SMuFL draws the upper mordent (MusicXML's `inverted-mordent`) as
  // `ornamentShortTrill`: the same short wave WITHOUT the vertical stroke
  // that makes `ornamentMordent` the lower one. This is the real glyph the
  // mark needs -- an earlier note in this file claimed the font had none,
  // which was wrong, and left every inverted mordent undrawn.
  invertedMordent: 'ornamentShortTrill',
  turn: 'ornamentTurn',
  turnInverted: 'ornamentTurnInverted',
  // A delayed turn is the same glyph drawn AFTER the note rather than on
  // it; see `ornamentXOffset`.
  delayedTurn: 'ornamentTurn',
  verticalTurn: 'ornamentTurnSlash',
  shake: 'ornamentShake3',
  schleifer: 'ornamentSchleifer',
  haydn: 'ornamentHaydn',
};

/**
 * §9.20's real, pre-drawn SMuFL glyph for an ornament type. Unlike
 * articulations (§9.19), there is deliberately no side/stem parameter
 * here at all -- ornaments are placed above the note unconditionally,
 * a genuinely different placement rule from articulations', not the
 * same rule reused.
 */
export function ornamentGlyphName(type: OrnamentType): string {
  return GLYPH_NAMES[type];
}

/**
 * How far to the RIGHT of the notehead this ornament's ink starts, in
 * staff spaces.
 *
 * Only one ornament is not drawn on the note: MusicXML's `delayed-turn`
 * states that the turn is played late, and an engraver writes it after
 * the notehead so the delay is visible. Every other ornament is 0 -- a
 * property of the TYPE, so it belongs here rather than at the draw site.
 */
export function ornamentXOffset(type: OrnamentType): number {
  return type === 'delayedTurn' ? 1.6 : 0;
}
