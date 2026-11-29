import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

describe("staff extent: one place for a staff's own vertical numbers", () => {
  test('a staff is numLines - 1 tall, whatever the line count', () => {
    for (const numLines of [1, 2, 3, 4, 5, 6, 8]) {
      assert.equal(NE.staffHeight(numLines), numLines - 1);
    }
  });

  test('the top line is the most negative line, and the middle is halfway', () => {
    assert.equal(NE.staffTopLineY(5), -4);
    assert.equal(NE.middleLineY(5), -2);
    assert.equal(NE.staffTopLineY(1), 0);
    assert.equal(NE.middleLineY(1), 0);
    assert.equal(NE.middleLineY(6), -2.5);
  });

  test('a one-line staff reports +0, never the -0 that breaks deep equality', () => {
    // Object.is distinguishes 0 from -0, so this is the assertion that
    // would have caught every copy of the old `-(numLines - 1)`.
    assert.ok(Object.is(NE.negate(0), 0), 'negate(0) must be +0');
    assert.ok(Object.is(NE.middleLineY(1), 0), 'middleLineY(1) must be +0');
    assert.ok(Object.is(NE.staffTopLineY(1), 0), 'staffTopLineY(1) must be +0');
  });

  test('the extent agrees with the geometry it describes', () => {
    for (const numLines of [1, 3, 5, 6]) {
      const g = NE.computeStaffGeometry(numLines);
      assert.equal(g.height, NE.staffHeight(numLines));
      assert.equal(g.lineYPositions[numLines - 1], NE.staffTopLineY(numLines));
    }
    const tab = NE.computeStaffGeometry(6, 1.5);
    assert.equal(tab.height, NE.staffHeight(6) * 1.5);
    assert.equal(tab.lineYPositions[5], NE.staffTopLineY(6) * 1.5);
  });

  test('a staff line count falls back to the standard staff, most authoritative first', () => {
    const file = { 1: 5, 2: 6 };
    const { STANDARD_STAFF_LINES, staffLinesFor } = NE.NotationDefaults;
    assert.equal(STANDARD_STAFF_LINES, 5);
    assert.equal(staffLinesFor(2, file), 6);
    // A staff the record never mentions is the standard staff, not 0 or NaN.
    assert.equal(staffLinesFor(3, file), 5);
    // No records at all is still the standard staff.
    assert.equal(staffLinesFor(1), 5);
    assert.equal(staffLinesFor(1, undefined, undefined), 5);
    // The first record that has the staff wins, which is what makes the
    // mid-score <staff-lines> change read as the current one.
    assert.equal(staffLinesFor(1, { 1: 1 }, { 1: 6 }), 1);
    assert.equal(staffLinesFor(1, { 2: 6 }, { 1: 1 }), 1);
    // An explicit 1 is a real answer, not a missing one.
    assert.equal(staffLinesFor(1, { 1: 1 }), 1);
  });

  test('every count that must be a whole number says so the same way', () => {
    for (const bad of [0, -3, 2.5, Number.NaN]) {
      assert.throws(() => NE.computeStaffGeometry(bad), /numLines must be a positive integer/);
      assert.throws(() => NE.computeLedgerLines(1, bad), /numLines must be a positive integer/);
    }
    assert.throws(
      () => NE.timeSignature(0, 4),
      /Time signature numerator must be a positive integer/,
    );
    assert.equal(NE.requirePositiveInteger(3, 'numLines'), 3);
  });
});
