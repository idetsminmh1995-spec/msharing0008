import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeChord,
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

const EPSILON = 1e-6;
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });
const dottedQuarter = makeWrittenDuration(4, { dots: 1 });

function scoreWith(event) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [event] })],
  });
  return makeScore({ id: "dots", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

function expectedDotY(head, staff) {
  const offset = (head.y - staff.y) / staff.lineSpacing;
  return Math.abs(offset - Math.round(offset)) <= 0.01 ? head.y - 0.5 * staff.lineSpacing : head.y;
}

for (const octave of [4, 5]) {
  for (const step of ["C", "D", "E", "F", "G", "A", "B"]) {
    test(`a dotted ${step}${octave} puts its dot in the adjacent space, not on the line`, () => {
      const layout = layoutScore(scoreWith(makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: dottedQuarter, pitch: makePitch(step, 0, octave) })));
      const staff = layout.staves[0];
      const event = layout.events[0];
      const head = event.noteheads[0];
      assert.equal(event.dots.length, 1);
      const dot = event.dots[0];
      assert.ok(Math.abs(dot.y - expectedDotY(head, staff)) <= EPSILON, `dot y ${dot.y} is not ${expectedDotY(head, staff)}`);
      const right = head.x + head.bBox.bBoxNE[0] * (head.scale ?? 1);
      assert.ok(Math.abs(dot.x - right - 0.4 * staff.lineSpacing) <= EPSILON, `dot x ${dot.x} is not 0.4 spaces right of the notehead`);
    });
  }
}

test("a dotted chord gives every notehead its own space-column dot", () => {
  const layout = layoutScore(scoreWith(makeChord({ id: "c1", position: fraction(0, 1), writtenDuration: dottedQuarter, pitches: [makePitch("C", 0, 4), makePitch("C", 0, 6)] })));
  const staff = layout.staves[0];
  const event = layout.events[0];
  assert.equal(event.dots.length, event.noteheads.length, "one dot per chord notehead");
  for (const head of event.noteheads) {
    const dot = event.dots.find((candidate) => Math.abs(candidate.y - expectedDotY(head, staff)) <= EPSILON);
    assert.ok(dot, `no dot in the space column of the notehead at ${head.y}`);
  }
});

test("a double-dotted note keeps both dots in the same space column", () => {
  const layout = layoutScore(scoreWith(makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4, { dots: 2 }), pitch: makePitch("C", 0, 5) })));
  const staff = layout.staves[0];
  const head = layout.events[0].noteheads[0];
  const dots = layout.events[0].dots;
  assert.equal(dots.length, 2);
  assert.ok(dots.every((dot) => Math.abs(dot.y - expectedDotY(head, staff)) <= EPSILON));
  assert.ok(Math.abs(dots[1].x - dots[0].x - 0.5 * staff.lineSpacing) <= EPSILON);
});
