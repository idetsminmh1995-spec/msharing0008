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

function layoutFor(kind, placement) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    directions: [
      { id: "start", position: fraction(0, 4), kind: "hairpin", value: kind, ...(placement === undefined ? {} : { placement }) },
      { id: "stop", position: fraction(3, 4), kind: "hairpin", value: "stop" },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 5) })] })],
  });
  return layoutScore(makeScore({ id: "hairpin", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
}

test("a crescendo opens toward its right end and a diminuendo closes", () => {
  const crescendo = layoutFor("crescendo").hairpins[0];
  const diminuendo = layoutFor("diminuendo").hairpins[0];
  assert.ok(crescendo.x1 < crescendo.x2);
  assert.ok(crescendo.startSpread < crescendo.endSpread);
  assert.ok(diminuendo.startSpread > diminuendo.endSpread);
});

test("a hairpin sits below the staff by default and above it when placed above", () => {
  const below = layoutFor("crescendo").hairpins[0];
  const belowStaff = layoutFor("crescendo").staves[0];
  assert.ok(below.y - Math.max(below.startSpread, below.endSpread) >= belowStaff.y + belowStaff.height - 1e-6, "below hairpin touches the staff");

  const above = layoutFor("crescendo", "above").hairpins[0];
  const aboveStaff = layoutFor("crescendo", "above").staves[0];
  assert.ok(above.y + Math.max(above.startSpread, above.endSpread) <= aboveStaff.y + 1e-6, "above hairpin touches the staff");
});
