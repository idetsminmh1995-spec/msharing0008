import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();
const D = NE.NotationDefaults;

/**
 * The two notehead tables, and the eleven shapes they used to share.
 *
 * `geometry/notehead.ts` keyed its glyphs by SHAPE FAMILY (what a
 * `<notehead>` value resolves to); `notation-defaults/noteheads.ts` keys
 * them by GROUP (what a drum kit names). Eleven families existed in both
 * with the same three glyph names written out twice, so renaming a glyph
 * meant two edits and missing one drew a different notehead for the same
 * shape depending on where the note came from.
 *
 * They now read from one table, and this test is what keeps it that way:
 * every family that has a group must still produce exactly that group's
 * glyphs, for every fill.
 */
describe('notehead glyphs: one table behind both keys', () => {
  /** Shape family -> the group holding its glyphs. `x` is `cross`: MusicXML's `cross` is the PLUS. */
  const SHARED = {
    normal: 'normal',
    x: 'cross',
    'circle-x': 'circle-x',
    diamond: 'diamond',
    triangle: 'triangle',
    'inverted-triangle': 'inverted-triangle',
    slash: 'slash',
    slashed: 'slashed',
    'back-slashed': 'back-slashed',
    plus: 'plus',
    circled: 'circled',
  };

  test('every shared family draws exactly its group whole, half and quarter glyphs', () => {
    const byName = new Map(D.NOTEHEAD_GROUPS.map((group) => [group.group, group]));
    for (const [shape, groupName] of Object.entries(SHARED)) {
      const group = byName.get(groupName);
      assert.ok(group, `group ${groupName} is missing from NOTEHEAD_GROUPS`);
      assert.equal(
        NE.shapeGlyphNameOrUndefined(shape, 'whole'),
        group.glyphs.whole,
        `${shape}/whole`,
      );
      assert.equal(NE.shapeGlyphNameOrUndefined(shape, 'half'), group.glyphs.half, `${shape}/half`);
      assert.equal(
        NE.shapeGlyphNameOrUndefined(shape, 'quarter'),
        group.glyphs.quarter,
        `${shape}/quarter`,
      );
    }
  });

  test('every shared family is one a MusicXML <notehead> value can actually reach', () => {
    for (const shape of Object.keys(SHARED)) {
      assert.ok(
        NE.supportedNoteheadShapes().includes(shape),
        `${shape} is in the shared map but not a supported shape`,
      );
    }
  });

  test('a group with an up-stem variant still answers to the plain lookup', () => {
    // `arrow` has an `upStem` block; the down-stem glyphs are what a shape
    // family lookup gets, and that is what `NOTEHEAD_GROUPS` holds.
    assert.equal(NE.shapeGlyphNameOrUndefined('arrow-up', 'quarter'), 'noteheadLargeArrowUpBlack');
    assert.equal(
      NE.shapeGlyphNameOrUndefined('arrow-down', 'quarter'),
      'noteheadLargeArrowDownBlack',
    );
  });

  test('the filled variant of every shared family is a real bundled glyph', () => {
    for (const shape of Object.keys(SHARED)) {
      const glyph = NE.shapeGlyphName(shape, 'quarter');
      assert.equal(typeof glyph, 'string');
      assert.ok(NE.getGlyph(glyph) !== undefined, `${shape} -> ${glyph} is not a bundled glyph`);
    }
  });
});
