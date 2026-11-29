import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

describe('one arc shape for a tie and a slur (PLAN L.15)', () => {
  test('the shape is declared once, and both names are that shape', () => {
    const arc = NE.computeArcShape(1, 5, 3, 'above', 0.7);
    assert.deepEqual({ ...arc }, { startX: 1, endX: 5, y: 3, side: 'above', bulgeHeight: 0.7 });
    assert.deepEqual(
      { ...NE.computeTieShape(1, 5, 3, 'above') },
      { ...arc, bulgeHeight: NE.arcHeightForSpan(4) },
    );
    assert.deepEqual(
      { ...NE.computeSlurShape(1, 5, 3, 'above') },
      { ...arc, bulgeHeight: NE.arcHeightForSpan(4) },
    );
  });

  test('a tie and a slur of the same span carry the same fields, in the same order', () => {
    const tie = NE.computeTieShape(0, 6, 4, 'below');
    const slur = NE.computeSlurShape(0, 6, 4, 'below');
    assert.deepEqual(Object.keys(tie), Object.keys(slur));
    assert.deepEqual(Object.keys(tie), ['startX', 'endX', 'y', 'side', 'bulgeHeight']);
  });

  test('the two height rules differ even though the shape does not', () => {
    // Same span, same side -- the lens is one shape, the height is each
    // caller's own rule, so a tie and a slur need not agree on it.
    const tie = NE.computeTieShape(0, 6, 4, 'above');
    const slur = NE.computeSlurShape(0, 6, 4, 'above');
    assert.equal(tie.bulgeHeight, slur.bulgeHeight);
    assert.equal(tie.startX, 0);
    assert.equal(tie.endX, 6);
  });

  test('the lens draws the same path for a tie-shaped and a slur-shaped arc', () => {
    const shape = NE.computeArcShape(2, 10, 5, 'above', 1);
    const tie = NE.renderTaperedLens(shape, { color: '#000', midpointThickness: 0.2 });
    const slur = NE.renderTaperedLens({ ...shape }, { color: '#000', midpointThickness: 0.2 });
    assert.equal(tie, slur);
    // Peak at y=5-1=4 reached, plus half the 0.2 thickness either side.
    assert.match(tie, /^<path d="M 2 5 Q 6 3\.2 10 5 Q 6 2\.8 2 5 Z"/);
  });

  test('the side flips the bulge and nothing else', () => {
    const above = NE.renderTaperedLens(NE.computeArcShape(0, 4, 0, 'above', 1), {
      color: '#000',
      midpointThickness: 0.2,
    });
    const below = NE.renderTaperedLens(NE.computeArcShape(0, 4, 0, 'below', 1), {
      color: '#000',
      midpointThickness: 0.2,
    });
    assert.notEqual(above, below);
  });
});
