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

const quarter = makeWrittenDuration(4);
const note = (id) => makeNote({ id, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) });
const measure = (id, attributes) => makeMeasure({ id, number: id, length: fraction(4, 4), attributes, voices: [makeVoice({ id: `${id}-v`, number: 1, events: [note(`${id}-n`)] })] });

function layoutFor(lines, clef) {
  const score = makeScore({ id: "signature", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines, measures: [measure("m1", makeAttributes({ clef, key: makeKey(2), time: makeTime(4, 4) }))] })] })] });
  return layoutScore(score);
}

test("a clef sits on the staff line it names, clamped to the staff's own lines", () => {
  for (const lines of [1, 2, 3, 4, 5]) {
    const layout = layoutFor(lines, makeClef("G", 2));
    const staff = layout.staves[0];
    const clef = layout.symbols.find((symbol) => symbol.kind === "clef");
    const line = Math.min(2, lines);
    assert.equal(clef.y, staff.y + (lines - line) * staff.lineSpacing, `G2 on a ${lines}-line staff`);
  }
});

test("key and time signatures follow the clef without overlapping it", () => {
  const layout = layoutFor(5, makeClef("G", 2));
  const clef = layout.symbols.find((symbol) => symbol.kind === "clef");
  const keys = layout.symbols.filter((symbol) => symbol.kind === "key");
  const times = layout.symbols.filter((symbol) => symbol.kind === "time");
  assert.equal(keys.length, 2);
  assert.equal(times.length, 2);
  for (const key of keys) assert.ok(key.x > clef.x, "key signature starts after the clef");
  for (const time of times) assert.ok(time.x > Math.max(...keys.map((key) => key.x)), "time signature starts after the key signature");
});

test("a key change draws its cancellation naturals before the new accidentals", () => {
  const score = makeScore({
    id: "cancel",
    parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [
      measure("m1", makeAttributes({ clef: makeClef("G", 2), key: makeKey(1), time: makeTime(4, 4) })),
      measure("m2", makeAttributes({ clef: makeClef("G", 2), key: makeKey(-1), time: makeTime(4, 4) })),
    ] })] })],
  });
  const layout = layoutScore(score);
  const secondMeasureKeys = layout.symbols.filter((symbol) => symbol.kind === "key" && symbol.measureIndex === 1);
  assert.deepEqual(secondMeasureKeys.map((symbol) => symbol.glyphName), ["accidentalNatural", "accidentalFlat"]);
  assert.ok(secondMeasureKeys[0].x < secondMeasureKeys[1].x);
});
