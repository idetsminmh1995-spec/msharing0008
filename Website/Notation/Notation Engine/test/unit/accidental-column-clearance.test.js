import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

// The engine is loaded in a `vm` sandbox, so its arrays carry that realm's
// Array prototype and strict deepEqual rejects them. Rebuild every result in
// this realm before asserting on it.
const placements = (positions, clearance) =>
  Array.from(NE.assignAccidentalColumns(positions, clearance), (p) => ({ ...p }));
const columns = (positions, clearance) => placements(positions, clearance).map((p) => p.column);

describe('a chord’s accidental columns follow `note.accidentalColumnClearance` (PLAN L.13)', () => {
  test('a stacked second splits into two columns at the table’s default', () => {
    // A second is 1sp of vertical ink and the default clearance is 2.5sp, so
    // the two accidentals are inside each other's clearance and must split.
    assert.deepEqual(columns([4, 5]), [0, 1]);
    assert.deepEqual(
      columns([4, 5], NE.NotationDefaults.ENGRAVING_STYLE.note.accidentalColumnClearance),
      [0, 1],
    );
  });

  test('a narrower theme clearance lets that pair share one column', () => {
    assert.deepEqual(columns([4, 5], 2.5), [0, 1]);
    assert.deepEqual(columns([4, 5], 0.5), [0, 0]);
  });

  test('a wider theme clearance splits a pair that used to fit', () => {
    assert.deepEqual(columns([4, 8], 2.5), [0, 0]);
    assert.deepEqual(columns([4, 8], 5), [0, 1]);
  });

  test('the placements come back in the caller’s order, not sorted order', () => {
    const placed = placements([9, 4, 8], 2.5);
    assert.deepEqual(
      placed.map((p) => p.y),
      [9, 4, 8],
    );
    // 4 and 8 are 4sp apart, so they share column 0; 9 is 1sp from 8, so it
    // cannot join them and opens column 1.
    assert.deepEqual(
      placed.map((p) => p.column),
      [1, 0, 0],
    );
  });

  test('the default argument and the table agree, so an untouched theme draws unchanged', () => {
    assert.equal(NE.DEFAULT_ACCIDENTAL_COLUMN_CLEARANCE, 2.5);
    assert.equal(
      NE.DEFAULT_ACCIDENTAL_COLUMN_CLEARANCE,
      NE.NotationDefaults.ENGRAVING_STYLE.note.accidentalColumnClearance,
    );
    assert.deepEqual(columns([4, 8]), columns([4, 8], 2.5));
  });
});
