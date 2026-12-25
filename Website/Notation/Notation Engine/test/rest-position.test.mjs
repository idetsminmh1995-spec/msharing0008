import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makePart,
  makeRest,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../dist/index.js";

const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function layoutFor(base, lines) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeRest({ id: "r1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(base) })] })],
  });
  return layoutScore(makeScore({ id: "rest", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines, measures: [measure] })] })] }));
}

for (const lines of [1, 2, 3, 4, 5]) {
  test(`every rest sits on its expected line on a ${lines}-line staff`, () => {
    for (const base of [1, 2, 4, 8, 16, 32]) {
      const layout = layoutFor(base, lines);
      const staff = layout.staves[0];
      const rest = layout.events[0];
      const middle = staff.y + (lines - 1) / 2 * staff.lineSpacing;
      const expected = base === 1 && lines >= 4 ? staff.y + Math.max(0, lines - 4) * staff.lineSpacing : middle;
      assert.ok(Math.abs(rest.y - expected) <= 1e-6, `${base} rest sits at ${rest.y}, expected ${expected}`);
      assert.ok(rest.x >= staff.x && rest.x <= staff.x + staff.width, "rest is outside its staff");
    }
  });
}
