import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

const DOTS = [
  { x: 10, position: 0.5 },
  { x: 12, position: -0.5 },
];

const draw = (size) =>
  NE.renderAugmentationDots(DOTS, {
    staffBottomY: 20,
    color: '#000',
    fontFamily: 'Bravura',
    ...(size === undefined ? {} : { size }),
  });

describe('an augmentation dot’s size is `note.dotMag` (PLAN L.13)', () => {
  test('full size draws the font’s dot exactly, with no wrapper to pay for', () => {
    for (const svg of [draw(undefined), draw(1)]) {
      assert.ok(!svg.includes('<g '), 'a size of 1 should not add a group');
      assert.equal(svg.match(/<text /g).length, DOTS.length);
    }
  });

  test('the default is the table’s own value, so an untouched theme draws unchanged', () => {
    assert.equal(NE.NotationDefaults.ENGRAVING_STYLE.note.dotMag, 1);
    assert.equal(draw(undefined), draw(NE.NotationDefaults.ENGRAVING_STYLE.note.dotMag));
  });

  test('a smaller size scales each dot, and scales it about its own ink', () => {
    const svg = draw(0.5);
    const transforms = [
      ...svg.matchAll(/transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/g),
    ];
    assert.equal(transforms.length, DOTS.length);
    const glyph = NE.getGlyph('augmentationDot');
    const [swX, swY] = glyph.bBox.bBoxSW;
    const [neX, neY] = glyph.bBox.bBoxNE;
    const em = 4;
    for (const [i, m] of transforms.entries()) {
      const dot = DOTS[i];
      assert.equal(Number(m[3]), 0.5);
      // The anchor is the dot's ink centre: a shrunken dot must sit where the
      // full-size one did, not slide off by the glyph's own left/top bearing.
      assert.equal(Number(m[1]), dot.x + ((swX + neX) / 2) * em);
      assert.equal(Number(m[2]), 20 + dot.position - ((swY + neY) / 2) * em);
    }
  });

  test('the dots stay in their own places: a size change moves no x', () => {
    const xs = (svg) => [...svg.matchAll(/<text x="([-\d.]+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(xs(draw(0.6)), xs(draw(1)));
  });
});
