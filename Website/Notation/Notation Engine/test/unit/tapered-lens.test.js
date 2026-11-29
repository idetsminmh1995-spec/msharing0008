import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

/** A shape and its font thickness, in the engine's own units (staff spaces). */
const SHAPE = { startX: 2, endX: 10, y: 4, bulgeHeight: 1.1 };

const pathOf = (svg) => /d="([^"]+)"/.exec(svg)[1];

/** The Y of the `i`-th control point in the path's two quadratics. */
function controlYs(d) {
  return [...d.matchAll(/Q\s+(-?[\d.]+)\s+(-?[\d.]+)\s+-?[\d.]+\s+-?[\d.]+/g)].map((m) =>
    Number(m[2]),
  );
}

describe('the slur and the tie are one drawn shape (PLAN L.12)', () => {
  test('the same shape and thickness draw the same path, whichever name it came in as', () => {
    const tie = NE.renderTie(
      { ...SHAPE, side: 'above' },
      { color: '#000', midpointThickness: 0.21 },
    );
    const slur = NE.renderSlur(
      { ...SHAPE, side: 'above' },
      { color: '#000', midpointThickness: 0.21 },
    );
    assert.equal(pathOf(tie), pathOf(slur));
  });

  test('both bulge the way their side says, and neither uses the other’s side', () => {
    const above = pathOf(
      NE.renderTaperedLens({ ...SHAPE, side: 'above' }, { color: '#000', midpointThickness: 0.2 }),
    );
    const below = pathOf(
      NE.renderTaperedLens({ ...SHAPE, side: 'below' }, { color: '#000', midpointThickness: 0.2 }),
    );
    for (const y of controlYs(above)) assert.ok(y < SHAPE.y, `above should rise, got ${y}`);
    for (const y of controlYs(below)) assert.ok(y > SHAPE.y, `below should sink, got ${y}`);
  });

  test('the curve REACHES the stated height: a quadratic peaks at half its control offset', () => {
    const thickness = 0.2;
    const d = pathOf(
      NE.renderTaperedLens(
        { ...SHAPE, side: 'below' },
        { color: '#000', midpointThickness: thickness },
      ),
    );
    const [inner, outer] = controlYs(d);
    // B(0.5) = (P0 + 2*P1 + P2)/4, so with both endpoints on y a control point
    // at y + 2h draws a peak at y + h. The inner curve must peak squarely on
    // bulgeHeight - half, the outer on bulgeHeight + half: the lens' two walls.
    assert.equal(inner, SHAPE.y + 2 * (SHAPE.bulgeHeight - thickness / 2));
    assert.equal(outer, SHAPE.y + 2 * (SHAPE.bulgeHeight + thickness / 2));
  });

  test('a thicker lens is a wider lens, and its peak does not move', () => {
    const thin = controlYs(
      pathOf(
        NE.renderTaperedLens(
          { ...SHAPE, side: 'below' },
          { color: '#000', midpointThickness: 0.1 },
        ),
      ),
    );
    const thick = controlYs(
      pathOf(
        NE.renderTaperedLens(
          { ...SHAPE, side: 'below' },
          { color: '#000', midpointThickness: 0.4 },
        ),
      ),
    );
    assert.ok(thick[1] - thick[0] > thin[1] - thin[0], 'thickness should open the lens');
    assert.equal((thin[0] + thin[1]) / 2, (thick[0] + thick[1]) / 2);
  });
});
