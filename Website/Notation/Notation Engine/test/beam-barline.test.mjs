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
const eighth = makeWrittenDuration(8);
const note = (id, position, pitch, beam) => makeNote({ id, position: fraction(position, 8), writtenDuration: eighth, pitch, beam });

function measure(id, events) {
  return makeMeasure({ id, number: id, length: fraction(4, 4), attributes, voices: [makeVoice({ id: `${id}-v`, number: 1, events })] });
}

function layoutFor(measures) {
  return layoutScore(makeScore({ id: "beam", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures })] })] }));
}

test("a beam starts and ends on its first and last stem", () => {
  const layout = layoutFor([measure("m1", [
    note("a", 0, makePitch("C", 0, 5), "1:begin"),
    note("b", 1, makePitch("D", 0, 5), "1:continue"),
    note("c", 2, makePitch("E", 0, 5), "1:end"),
  ])]);
  assert.equal(layout.beams.length, 1);
  const beam = layout.beams[0];
  const events = layout.events;
  assert.equal(beam.x1, events[0].stem.x);
  assert.equal(beam.x2, events.at(-1).stem.x);
  assert.equal(beam.y1, events[0].stem.y2);
  assert.equal(beam.y2, events.at(-1).stem.y2);
});

test("a beam never crosses a barline", () => {
  const layout = layoutFor([
    measure("m1", [note("a", 0, makePitch("C", 0, 5), "1:begin"), note("b", 1, makePitch("D", 0, 5), "1:continue")]),
    measure("m2", [note("c", 0, makePitch("E", 0, 5), "1:continue"), note("d", 1, makePitch("F", 0, 5), "1:end")]),
  ]);
  assert.equal(layout.beams.length, 2, "the beam is cut at the barline");
  for (const beam of layout.beams) {
    const owner = layout.measures.find((measure) => beam.x1 >= measure.x - 1e-6 && beam.x2 <= measure.x + measure.width + 1e-6);
    assert.ok(owner, `beam ${beam.eventIds.join(",")} crosses a barline`);
  }
});
