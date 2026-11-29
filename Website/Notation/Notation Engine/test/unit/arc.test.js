import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

describe('the tapered lens: one curve shape for a tie and a slur', () => {
  test('a tie and a slur are built as the same five-field shape', () => {
    const tie = NE.computeTieShape(0, 4, -2, 'above');
    const slur = NE.computeSlurShape(0, 4, -2, 'above');
    assert.deepEqual(
      Object.keys(tie).sort(),
      ['bulgeHeight', 'endX', 'side', 'startX', 'y'],
      'a tie carries exactly the shared arc fields',
    );
    assert.deepEqual(
      Object.keys(slur).sort(),
      Object.keys(tie).sort(),
      'a slur carries exactly the same fields as a tie',
    );
  });

  test('computeArcShape is the constructor both go through', () => {
    const arc = NE.computeArcShape(1, 5, -3, 'below', 0.25);
    assert.deepEqual(
      {
        startX: arc.startX,
        endX: arc.endX,
        y: arc.y,
        side: arc.side,
        bulgeHeight: arc.bulgeHeight,
      },
      { startX: 1, endX: 5, y: -3, side: 'below', bulgeHeight: 0.25 },
    );
  });

  test('the shapes agree, the height RULES still differ', () => {
    // Same span, same side: a tie and a slur share the shape but each
    // asks its own rule for the height. They happen to agree here only
    // because both currently derive from arcHeightForSpan; the point is
    // that neither reads the other's field.
    const tie = NE.computeTieShape(0, 6, 0, 'above');
    const slur = NE.computeSlurShape(0, 6, 0, 'above');
    assert.equal(tie.bulgeHeight, slur.bulgeHeight);
    assert.equal(NE.spanWidth(tie), 6);
    assert.equal(NE.spanWidth(slur), 6);
  });

  test('an arc is a horizontal span, so the span helpers apply to it', () => {
    const arc = NE.computeArcShape(2, 2, 0, 'above', 0.3);
    assert.equal(NE.spanHasWidth(arc), false, 'a zero-width arc has no ink');
    assert.equal(NE.spanHasWidth(NE.computeArcShape(2, 3, 0, 'above', 0.3)), true);
  });
});
