import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

/** Every `<line>` element in an SVG fragment, as its own attribute map. */
function linesOf(svg) {
  return [...svg.matchAll(/<line ([^/]*)\/>/g)].map((m) =>
    Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])),
  );
}

const STROKE = { stroke: '#000000', 'stroke-width': '0.16' };

/**
 * A tuplet bracket, a volta ending and an "8va" line are three marks on
 * the page and one figure on the paper. They are drawn by `bracketLines`,
 * so given the same rectangle and the same hook depth they have to come
 * out as the same lines -- which is the whole reason the primitive exists.
 */
describe('bracket: one shape for tuplets, voltas and octave lines', () => {
  const hook = 0.5;
  const rect = { x: 4, y: 10, width: 12 };

  test('a tuplet bracket is the shared figure', () => {
    const shape = {
      startX: rect.x,
      endX: rect.x + rect.width,
      y: rect.y,
      side: 'above',
      hookLength: hook,
    };
    const lines = linesOf(NE.renderTupletBracket(shape, { thickness: 0.16, color: '#000000' }));
    assert.equal(lines.length, 3);
    assert.deepEqual(lines[1], { x1: '4', y1: '10', x2: '4', y2: '10.5', ...STROKE });
    assert.deepEqual(lines[2], { x1: '16', y1: '10', x2: '16', y2: '10.5', ...STROKE });
  });

  test('a below-side tuplet bracket hooks upward, and only the hooks flip', () => {
    const shape = {
      startX: rect.x,
      endX: rect.x + rect.width,
      y: rect.y,
      side: 'below',
      hookLength: hook,
    };
    const lines = linesOf(NE.renderTupletBracket(shape, { thickness: 0.16, color: '#000000' }));
    assert.deepEqual(lines[0], { x1: '4', y1: '10', x2: '16', y2: '10', ...STROKE });
    assert.equal(lines[1].y2, '9.5');
    assert.equal(lines[2].y2, '9.5');
  });

  test('a volta bracket with both hooks is the same three lines', () => {
    const svg = NE.renderVolta(
      { width: 12, startHookDepth: hook, endHookDepth: hook, thickness: 0.16 },
      { x: 4, y: 10, label: '', color: '#000000', fontFamily: 'serif', fontSize: 2 },
    );
    assert.deepEqual(linesOf(svg), [
      { x1: '4', y1: '10', x2: '16', y2: '10', ...STROKE },
      { x1: '4', y1: '10', x2: '4', y2: '10.5', ...STROKE },
      { x1: '16', y1: '10', x2: '16', y2: '10.5', ...STROKE },
    ]);
  });

  test('an octave line with the same hook is the same three lines again', () => {
    const svg = NE.renderOctaveShift(
      { width: 12, hook, side: 'above', label: '' },
      {
        x: 4,
        y: 10,
        thickness: 0.16,
        color: '#000000',
        fontFamily: 'serif',
        fontSize: 2,
        labelInset: 0.2,
        labelLift: 0.15,
      },
    );
    assert.deepEqual(
      linesOf(svg),
      linesOf(
        NE.renderVolta(
          { width: 12, startHookDepth: hook, endHookDepth: hook, thickness: 0.16 },
          { x: 4, y: 10, label: '', color: '#000000', fontFamily: 'serif', fontSize: 2 },
        ),
      ),
    );
  });

  test('a hook depth of 0 draws no hook, which a continuation volta relies on', () => {
    const svg = NE.renderVolta(
      { width: 12, startHookDepth: 0, endHookDepth: hook, thickness: 0.16 },
      { x: 4, y: 10, label: '', color: '#000000', fontFamily: 'serif', fontSize: 2 },
    );
    const lines = linesOf(svg);
    assert.equal(lines.length, 2);
    assert.ok(!lines.some((line) => line.x1 === '4' && line.x2 === '4'));
    assert.deepEqual(lines[1], { x1: '16', y1: '10', x2: '16', y2: '10.5', ...STROKE });
  });

  test('a number gap breaks the line into two pieces around the digit', () => {
    const gap = { startX: 9, endX: 11 };
    const shape = {
      startX: rect.x,
      endX: rect.x + rect.width,
      y: rect.y,
      side: 'above',
      hookLength: hook,
      numberGap: gap,
    };
    const lines = linesOf(NE.renderTupletBracket(shape, { thickness: 0.16, color: '#000000' }));
    assert.equal(lines.length, 4);
    assert.deepEqual(lines[0], { x1: '4', y1: '10', x2: '9', y2: '10', ...STROKE });
    assert.deepEqual(lines[1], { x1: '11', y1: '10', x2: '16', y2: '10', ...STROKE });
  });
});
