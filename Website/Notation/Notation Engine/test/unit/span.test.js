import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

/**
 * The engine is loaded in its own vm realm, so its arrays and objects have
 * that realm's prototypes and `deepEqual` refuses to compare them against
 * this file's literals. Copying each field into a plain object here keeps
 * the assertion about VALUES, which is what these tests are about.
 */
const plain = (segments) => Array.from(segments, (s) => ({ ...s }));

describe('one span, one set of questions (geometry/span.ts)', () => {
  test('spanWidth measures left to right, and is negative for a backwards span', () => {
    assert.equal(NE.spanWidth({ startX: 2, endX: 9 }), 7);
    assert.equal(NE.spanWidth({ startX: 9, endX: 2 }), -7);
    assert.equal(NE.spanWidth({ startX: 4, endX: 4 }), 0);
  });

  test('spanHasWidth: only a forward span has ink', () => {
    assert.equal(NE.spanHasWidth({ startX: 2, endX: 9 }), true);
    assert.equal(NE.spanHasWidth({ startX: 4, endX: 4 }), false, 'a zero-width span draws nothing');
    assert.equal(NE.spanHasWidth({ startX: 9, endX: 2 }), false, 'a backwards span draws nothing');
  });

  test('every span shape answers the same two questions', () => {
    const spans = {
      tie: NE.computeTieShape(1, 5, -3, 'above'),
      slur: NE.computeSlurShape(1, 5, -3, 'above'),
      hairpin: NE.computeHairpinShape(1, 5, -3, 'crescendo'),
      tuplet: NE.computeTupletBracketShape(1, 5, -3, 'above'),
      pedal: NE.computePedalLineShape(1, 5, -3, NE.pedalMetrics({ startInset: 0 })),
      extender: NE.computeExtenderLine(1, 5, -3),
    };
    for (const [name, shape] of Object.entries(spans)) {
      assert.equal(NE.spanWidth(shape), 4, `${name} reports its width through the shared function`);
      assert.equal(NE.spanHasWidth(shape), true, `${name} reports ink through the shared predicate`);
    }
  });

  test('a slide answers spanWidth too, though it runs between two different y', () => {
    const slide = NE.computeSlideShape(1, 0, 6, -2, 'slide');
    assert.equal(NE.spanWidth(slide), 5);
    assert.equal(NE.spanHasWidth(slide), true);
  });
});

describe('splitting a span at a system break (geometry/span.ts)', () => {
  const edges = new Map([
    [0, { left: 0, right: 40 }],
    [1, { left: 0, right: 40 }],
    [2, { left: 0, right: 40 }],
  ]);
  const edgesOf = (s) => edges.get(s);
  const yFor = (s) => 100 * s;

  test('a span on one system is one piece, unchanged', () => {
    const pieces = NE.splitSpanAcrossSystems(1, 1, 5, 25, yFor, edgesOf);
    assert.deepEqual(plain(pieces), [
      { fromX: 5, fromY: 100, toX: 25, toY: 100, systemIndex: 1 },
    ]);
  });

  test('a span across two systems is an outgoing piece and an incoming one', () => {
    const pieces = NE.splitSpanAcrossSystems(0, 1, 10, 30, yFor, edgesOf);
    assert.deepEqual(plain(pieces), [
      { fromX: 10, fromY: 0, toX: 40, toY: 0, systemIndex: 0 },
      { fromX: 0, fromY: 100, toX: 30, toY: 100, systemIndex: 1 },
    ]);
  });

  test('a span across three systems fills the middle system edge to edge', () => {
    const pieces = NE.splitSpanAcrossSystems(0, 2, 10, 30, yFor, edgesOf);
    assert.deepEqual(plain(pieces), [
      { fromX: 10, fromY: 0, toX: 40, toY: 0, systemIndex: 0 },
      { fromX: 0, fromY: 100, toX: 40, toY: 100, systemIndex: 1 },
      { fromX: 0, fromY: 200, toX: 30, toY: 200, systemIndex: 2 },
    ]);
  });

  test('an unknown system yields no pieces rather than a guess', () => {
    assert.equal(NE.splitSpanAcrossSystems(0, 7, 10, 30, yFor, edgesOf).length, 0);
    assert.equal(NE.splitSpanAcrossSystems(7, 7, 10, 30, yFor, edgesOf).length, 0);
  });

  test('drawSpanAcrossSystems drops pieces that drew nothing', () => {
    // The outgoing piece starts exactly at the right edge, so it has no width.
    const parts = NE.drawSpanAcrossSystems(
      0,
      1,
      40,
      30,
      yFor,
      edgesOf,
      (segment) => (NE.spanHasWidth({ startX: segment.fromX, endX: segment.toX }) ? 'ink' : ''),
    );
    assert.equal(parts.length, 1, 'only the incoming piece has ink');
    assert.equal(parts[0], 'ink');
  });

  test('a tie, a slur, a hairpin, a pedal line and a slide split the same way', () => {
    // One measurement, whoever asks: this is the assertion that keeps a
    // future marking from growing its own copy of the split.
    const pieces = NE.splitSpanAcrossSystems(0, 1, 10, 30, yFor, edgesOf);
    const shapes = [
      NE.computeTieShape(10, 30, 0, 'above'),
      NE.computeSlurShape(10, 30, 0, 'above'),
      NE.computeHairpinShape(10, 30, 0, 'crescendo'),
      NE.computePedalLineShape(10, 30, 0, NE.pedalMetrics({ startInset: 0 })),
      NE.computeSlideShape(10, 0, 30, 0, 'slide'),
    ];
    for (const shape of shapes) {
      assert.equal(shape.startX, pieces[0].fromX);
      assert.equal(shape.endX, pieces[pieces.length - 1].toX);
    }
  });
});
