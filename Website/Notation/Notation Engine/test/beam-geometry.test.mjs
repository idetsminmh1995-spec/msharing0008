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
  makeRest,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../dist/index.js";

const at = (numerator, denominator = 4) => fraction(numerator, denominator);
const note = (id, position, base, beam) => makeNote({ id, position, writtenDuration: makeWrittenDuration(base), pitch: makePitch("C", 0, 5), ...(beam === undefined ? {} : { beam }) });
const rest = (id, position, base, beam) => makeRest({ id, position, writtenDuration: makeWrittenDuration(base), ...(beam === undefined ? {} : { beam }) });

function scoreWith(events, time = makeTime(4, 4), length = fraction(4, 4)) {
  const measure = makeMeasure({
    id: "m1", number: "1", length,
    attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({ id: "beams", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

test("beam count follows the shortest note in the group", () => {
  const layout = layoutScore(scoreWith([
    note("a", at(0, 8), 8, "1:begin"),
    note("b", at(1, 8), 16, "1:continue"),
    note("c", at(3, 16), 32, "1:continue"),
    note("d", at(7, 32), 32, "1:continue"),
    note("e", at(9, 32), 16, "1:end"),
  ]));
  const beam = layout.beams[0];
  assert.ok(beam);
  assert.equal(beam.beamCount, 3);
  assert.deepEqual(beam.segments?.map((segment) => segment.level).sort(), [0, 1, 2]);
});

test("a secondary beam never extends across a note that does not carry that level", () => {
  const layout = layoutScore(scoreWith([
    note("a", at(0, 16), 16, "1:begin"),
    note("b", at(1, 16), 8, "1:continue"),
    note("c", at(3, 16), 16, "1:continue"),
    note("d", at(1, 4), 8, "1:end"),
  ]));
  const beam = layout.beams[0];
  assert.ok(beam);
  const levelOne = (beam.segments ?? []).filter((segment) => segment.level === 1);
  assert.equal(levelOne.length, 2);
  const stems = new Map(layout.events.map((event) => [event.sourceId, event.stem?.x]));
  for (const segment of levelOne) {
    const aX = stems.get("a");
    const cX = stems.get("c");
    const nearA = aX !== undefined && Math.abs(segment.x1 - aX) <= 1e-6 && Math.abs(segment.x2 - (aX + 1)) <= 1e-6;
    const nearC = cX !== undefined && Math.abs(segment.x1 - cX) <= 1e-6 && Math.abs(segment.x2 - (cX + 1)) <= 1e-6;
    assert.ok(nearA || nearC, `secondary beam ${segment.x1}..${segment.x2} reaches past its run`);
  }
});

test("a partial beam stub is at least one staff space long", () => {
  const layout = layoutScore(scoreWith([
    note("a", at(0, 16), 16, "1:begin"),
    note("b", at(1, 16), 8, "1:continue"),
    note("c", at(3, 16), 8, "1:continue"),
    note("d", at(1, 4), 8, "1:end"),
  ]));
  const beam = layout.beams[0];
  assert.ok(beam);
  const stub = (beam.segments ?? []).find((segment) => segment.level === 1);
  assert.ok(stub);
  assert.ok(Math.abs(stub.x2 - stub.x1) >= 1 - 1e-6, `stub is ${stub.x2 - stub.x1}`);
});

test("an explicit beam group is split at a rest and never crosses it", () => {
  const layout = layoutScore(scoreWith([
    note("a", at(0, 8), 8, "1:begin"),
    rest("r", at(1, 8), 8, "1:continue"),
    note("b", at(2, 8), 8, "1:continue"),
    note("c", at(3, 8), 8, "1:end"),
  ]));
  const restX = layout.events.find((event) => event.sourceId === "r")?.x ?? 0;
  for (const beam of layout.beams) {
    assert.ok(!beam.eventIds.includes("r"), "a rest is a member of a beam");
    assert.ok(!(beam.x1 < restX && beam.x2 > restX), `beam ${beam.x1}..${beam.x2} crosses the rest at ${restX}`);
  }
  assert.deepEqual(layout.beams.map((beam) => beam.eventIds), [["b", "c"]]);
});

test("2/8 notes beam together and rests in 2/8 are not beamed", () => {
  const layout = layoutScore(scoreWith([
    note("a", at(0, 8), 8),
    note("b", at(1, 8), 8),
  ], makeTime(2, 8), fraction(2, 8)));
  assert.equal(layout.beams.length, 1);
  assert.deepEqual(layout.beams[0].eventIds, ["a", "b"]);
  const withRest = layoutScore(scoreWith([
    note("a", at(0, 16), 16),
    rest("r", at(1, 16), 16),
    note("b", at(2, 16), 16),
    note("c", at(3, 16), 16),
  ], makeTime(2, 8), fraction(2, 8)));
  assert.ok(withRest.beams.every((beam) => !beam.eventIds.includes("r")), "a 2/8 rest is beamed");
});
