import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { engineSources, makeStyleReader } from '../helpers/style-reads.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

const NE = loadEngine();
const STYLE = NE.NotationDefaults.ENGRAVING_STYLE;

/** Every `group.key` and bare `key` the table declares. */
function leavesOf(table) {
  const out = [];
  for (const [name, value] of Object.entries(table)) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      for (const key of Object.keys(value)) out.push(`${name}.${key}`);
    } else {
      out.push(name);
    }
  }
  return out;
}

/**
 * The keys that are deliberately not read by the renderer.
 *
 * One entry, and it has to earn its place: `spatiumMm` is a physical
 * measure the engine never converts to or from. It exists so a host that
 * places the drawing on paper has the scale to hand -- documenting a
 * number is not the same as a renderer failing to use one.
 */
const NOT_FOR_THE_RENDERER = new Set(['spatiumMm']);

/**
 * Keys the engine does not read, each with a stated reason.
 *
 * `style-coverage.test.js` owns this list: it fails if an entry stops being
 * unread or if an unread key is missing from it. Deferring to it here keeps
 * this test about "the numbers that ARE read come from the table" instead of
 * restating the same list twice.
 */
const DECLARED_UNREAD = new Set(Object.keys(NE.UNWIRED_STYLE_PATHS));

/**
 * The style table's own promise, enforced.
 *
 * Its header says each number is written down once and read by the
 * renderer. A key nothing reads is the opposite: a published value that
 * looks authoritative and decides nothing, which is worse than absent
 * because a reader tunes it and the page does not move. This test is what
 * keeps that from creeping back -- it caught sixteen such keys.
 */
describe('engraving style: one source of truth', () => {
  const groups = [
    ...new Set(
      leavesOf(STYLE)
        .filter((leaf) => leaf.includes('.'))
        .map((leaf) => leaf.split('.')[0]),
    ),
  ];
  // Aliases count as reads of the path they set: `note.stemWidth` moves the
  // page because it sets `stroke.stem`, and nothing names the old spelling.
  const isRead = makeStyleReader(engineSources(root), groups, NE.ALIAS_STYLE_PATHS);

  test('every key in the table is read somewhere in src', () => {
    const unread = leavesOf(STYLE).filter(
      (leaf) => !NOT_FOR_THE_RENDERER.has(leaf) && !DECLARED_UNREAD.has(leaf) && !isRead(leaf),
    );
    assert.deepEqual(unread, [], `unread style keys: ${unread.join(', ')}`);
  });

  test('a slur and a tie are drawn by one shared lens', () => {
    const shape = { startX: 0, endX: 6, y: 0, side: 'above', bulgeHeight: 1 };
    const options = { color: '#000000', midpointThickness: STYLE.slur.midWidth };
    assert.equal(NE.renderSlur(shape, options), NE.renderTie(shape, options));
  });

  test('the tie peak thickness is the slur peak thickness', () => {
    assert.equal(STYLE.slur.midWidth, NE.getEngravingDefault('tieMidpointThickness'));
  });
});
