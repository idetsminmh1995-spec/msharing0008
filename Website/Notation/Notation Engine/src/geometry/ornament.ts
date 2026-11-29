import type { OrnamentType } from '../core/note.js';
import { getGlyph } from '../glyphs/glyph-table.js';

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

/**
 * The SMuFL ranges a mark that hangs off a note can come from.
 *
 * `<other-articulation>` and `<other-ornament>` name their mark with a bare
 * SMuFL glyph, so "is this a mark at all?" has to be answered from the
 * glyph itself. These are SMuFL 1.4's own range boundaries (the published
 * `ranges.json`), narrowed to the families that are marks attached to a
 * note rather than a clef, a notehead, or an instrument pictogram -- a file
 * that puts `gClef` in `<other-articulation>` is describing something this
 * engine cannot draw as a mark, and drawing a clef above the note would be
 * worse than saying so.
 *
 * `articulationSupplement` is a range of its own because `soft-accent`'s
 * glyph lives there rather than in `articulation`; `holdsAndPauses` is
 * where the breath mark and the caesura live.
 */
const MARK_GLYPH_RANGES: readonly (readonly [number, number])[] = [
  [0xe4a0, 0xe4bf], // articulation
  [0xe4c0, 0xe4df], // holdsAndPauses (breathMarkComma, caesura)
  [0xe560, 0xe56f], // commonOrnaments
  [0xe570, 0xe58f], // otherBaroqueOrnaments
  [0xe590, 0xe5af], // combiningStrokesForTrillsAndMordents
  [0xe5b0, 0xe5cf], // precomposedTrillsAndMordents
  [0xe5d0, 0xe5ef], // brassTechniques
  [0xe5f0, 0xe60f], // windTechniques
  [0xe610, 0xe62f], // stringTechniques
  [0xe630, 0xe63f], // pluckedTechniques
  [0xed40, 0xed4f], // articulationSupplement (soft-accent)
];

/**
 * True when `name` is a glyph this font has AND that glyph is a note-attached
 * mark. This is the predicate `<other-articulation>`/`<other-ornament>`
 * needs: a name that fails it has nothing drawable behind it, so the parser
 * reports it instead of inventing a mark.
 */
export function isDrawableMarkGlyphName(name: string): boolean {
  const glyph = getGlyph(name);
  if (glyph === undefined) return false;
  // `GlyphInfo.codepoint` is the SMuFL string ("U+E4A0"), so the number to
  // range-check is the drawn character's own code point.
  const code = glyph.char.codePointAt(0);
  if (code === undefined) return false;
  return MARK_GLYPH_RANGES.some(([lo, hi]) => code >= lo && code <= hi);
}
