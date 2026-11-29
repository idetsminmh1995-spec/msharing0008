import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

// A flat beam from x=0 to x=10 at y=5: the shape a real group of one pitch
// makes, stated directly so the test is about the WIDTH and nothing else.
const SHAPE = { direction: 'up', style: 'straight', startX: 0, startY: 5, endX: 10, endY: 5 };

const draw = (segments, stemXs, extra = {}) =>
  NE.renderBeam(
    { ...SHAPE },
    {
      segments,
      stemXs,
      thickness: 0.5,
      spacing: 0.25,
      color: '#000',
      ...extra,
    },
  );

/** Every drawn line's x extent, in the order the renderer emitted them. */
const extents = (svg) =>
  [...svg.matchAll(/<line x1="(-?[\d.]+)"[^>]*x2="(-?[\d.]+)"/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);

describe('a short beam is drawn wide when `beam.useWideBeams` says so (PLAN L.14)', () => {
  const PAIR = [{ level: 1, fromIndex: 0, toIndex: 1 }];
  const CLOSE = [4, 4.6];

  test('the convention is off in the house table, and off by default', () => {
    assert.equal(NE.NotationDefaults.ENGRAVING_STYLE.beam.useWideBeams, false);
    assert.equal(NE.NotationDefaults.ENGRAVING_STYLE.beam.wideDistance, 1);
    assert.deepEqual(extents(draw(PAIR, CLOSE)), extents(draw(PAIR, CLOSE, { wideBeams: false })));
  });

  test('off, the beam is exactly its stems: 4 to 4.6', () => {
    assert.deepEqual(extents(draw(PAIR, CLOSE)), [[4, 4.6]]);
  });

  test('on, it reaches `wideDistance`, grown evenly at both ends', () => {
    // 4..4.6 is 0.6 long; wideDistance is 1, so each end gives up 0.2.
    assert.deepEqual(extents(draw(PAIR, CLOSE, { wideBeams: true })), [[3.8, 4.8]]);
  });

  test('a beam already wider than `wideDistance` is left alone', () => {
    const wide = [4, 8];
    assert.deepEqual(extents(draw(PAIR, wide, { wideBeams: true })), [[4, 8]]);
  });

  test('a hook grows outward, away from its own stem, not past it', () => {
    const backward = [{ level: 2, fromIndex: 0, toIndex: 0, hook: 'backward' }];
    const forward = [{ level: 2, fromIndex: 0, toIndex: 0, hook: 'forward' }];
    // The hook's own length (beam.minLength, 1.1) already exceeds wideDistance,
    // so ask for a wider one to see the rule bite.
    const opts = { wideBeams: true, wideDistance: 2 };
    assert.deepEqual(extents(draw(backward, [4], opts)), [[2, 4]]);
    assert.deepEqual(extents(draw(forward, [4], opts)), [[4, 6]]);
  });

  test('the two numbers are the table’s, and the renderer reads them', () => {
    const style = NE.resolveStyle({ beam: { useWideBeams: true, wideDistance: 3 } }).style;
    assert.equal(style.beam.useWideBeams, true);
    assert.equal(style.beam.wideDistance, 3);
  });
});
