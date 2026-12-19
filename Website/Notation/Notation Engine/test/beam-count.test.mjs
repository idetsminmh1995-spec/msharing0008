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

function beamScore(base, count) {
  const duration = makeWrittenDuration(base);
  const events = Array.from({ length: count }, (_, index) => makeNote({
    id: `n${index}`,
    position: fraction(index, base),
    writtenDuration: duration,
    pitch: makePitch("C", 0, 5),
    beam: `1:${index === 0 ? "begin" : index === count - 1 ? "end" : "continue"}`,
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({ id: "beam-count", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

for (const [base, expected] of [[8, 1], [16, 2], [32, 3], [64, 4], [128, 5]]) {
  test(`a group of ${base}th notes carries ${expected} beam line${expected === 1 ? "" : "s"}`, () => {
    const layout = layoutScore(beamScore(base, 4));
    const beam = layout.beams[0];
    assert.ok(beam, "no beam was produced");
    if (expected === 1) {
      assert.equal(beam.beamCount, undefined);
      assert.equal(beam.segments, undefined);
    } else {
      assert.equal(beam.beamCount, expected);
      assert.deepEqual(beam.segments?.map((segment) => segment.level).sort((left, right) => left - right), Array.from({ length: expected }, (_, level) => level));
    }
  });
}
