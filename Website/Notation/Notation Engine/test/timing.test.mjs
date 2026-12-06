import assert from "node:assert/strict";
import test from "node:test";
import {
  addFractions,
  fraction,
  makeNote,
  makePitch,
  makeWrittenDuration,
  writtenDurationToFraction,
} from "../dist/index.js";

test("written durations include dots and tuplets exactly", () => {
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(1)), fraction(1, 1));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(4)), fraction(1, 4));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(4, { dots: 1 })), fraction(3, 8));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(4, { dots: 2 })), fraction(7, 16));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(4, { tuplet: { actual: 3, normal: 2 } })), fraction(1, 6));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(2, { tuplet: { actual: 3, normal: 2 } })), fraction(1, 3));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(4, { dots: 1, tuplet: { actual: 3, normal: 2 } })), fraction(1, 4));
});

test("triplet positions and tied durations use non-binary fractions", () => {
  const triplet = makeWrittenDuration(4, { tuplet: { actual: 3, normal: 2 } });
  const first = makeNote({ id: "t1", position: fraction(0, 1), writtenDuration: triplet, pitch: makePitch("C", 0, 5) });
  const second = makeNote({ id: "t2", position: fraction(1, 6), writtenDuration: triplet, pitch: makePitch("D", 0, 5) });
  const third = makeNote({ id: "t3", position: fraction(1, 3), writtenDuration: triplet, pitch: makePitch("E", 0, 5) });
  assert.deepEqual(first.duration, fraction(1, 6));
  assert.deepEqual(second.duration, fraction(1, 6));
  assert.deepEqual(third.duration, fraction(1, 6));
  assert.deepEqual(addFractions(first.duration, second.duration), fraction(1, 3));
  assert.deepEqual(addFractions(addFractions(first.duration, second.duration), third.duration), fraction(1, 2));

  const tiedHead = makeNote({ id: "tie-1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(2, { tuplet: { actual: 3, normal: 2 } }), pitch: makePitch("C", 0, 4), tie: { start: true } });
  const tiedTail = makeNote({ id: "tie-2", position: fraction(1, 3), writtenDuration: makeWrittenDuration(4, { tuplet: { actual: 3, normal: 2 } }), pitch: makePitch("C", 0, 4), tie: { stop: true } });
  assert.deepEqual(tiedHead.duration, fraction(1, 3));
  assert.deepEqual(tiedTail.duration, fraction(1, 6));
  assert.deepEqual(addFractions(tiedHead.duration, tiedTail.duration), fraction(1, 2));
});
