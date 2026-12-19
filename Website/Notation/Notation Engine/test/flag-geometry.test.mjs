import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../dist/index.js";

const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });
const NAMES = { 8: "flag8th", 16: "flag16th", 32: "flag32nd", 64: "flag64th", 128: "flag128th" };

function layoutFor(base, pitch, beam) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(base), pitch, ...(beam === undefined ? {} : { beam }) })] })],
  });
  return layoutScore(makeScore({ id: "flag", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
}

for (const base of [8, 16, 32, 64, 128]) {
  test(`a ${base}th note draws one ${NAMES[base]} flag at its stem end`, () => {
    for (const [pitch, direction] of [[makePitch("C", 0, 5), "Down"], [makePitch("C", 0, 4), "Up"]]) {
      const event = layoutFor(base, pitch).events[0];
      assert.equal(event.flags.length, 1);
      assert.equal(event.flags[0].glyphName, `${NAMES[base]}${direction}`);
      assert.equal(event.flags[0].x, event.stem.x);
      assert.equal(event.flags[0].y, direction === "Up" ? event.stem.y1 : event.stem.y2);
    }
  });
}

test("a beamed note draws no flag", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "a", position: fraction(0, 8), writtenDuration: makeWrittenDuration(8), pitch: makePitch("C", 0, 5), beam: "1:begin" }),
      makeNote({ id: "b", position: fraction(1, 8), writtenDuration: makeWrittenDuration(8), pitch: makePitch("D", 0, 5), beam: "1:end" }),
    ] })],
  });
  const layout = layoutScore(makeScore({ id: "flag", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
  assert.ok(layout.beams.length > 0);
  for (const event of layout.events) assert.deepEqual(event.flags, []);
});
