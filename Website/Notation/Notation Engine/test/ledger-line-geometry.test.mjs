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
const at = (numerator, denominator = 1) => fraction(numerator, denominator);
const pitch = (step, octave) => makePitch(step, 0, octave);
const duration = makeWrittenDuration(4);
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function scoreWith(event, lines) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [event] })],
  });
  return makeScore({ id: "ledger", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines, measures: [measure] })] })] });
}

function note(id, notePitch) {
  return makeNote({ id, position: at(0), writtenDuration: duration, pitch: notePitch });
}

function checkSingleLedger(notePitch, lines, direction) {
  const layout = layoutScore(scoreWith(note("n1", notePitch), lines));
  const staff = layout.staves[0];
  const head = layout.events[0].noteheads[0];
  const ledger = layout.events[0].ledgerLines;
  assert.ok(ledger.length > 0, `${notePitch.step}${notePitch.octave} on ${lines} lines has no ledger line`);
  const width = (head.bBox.bBoxNE[0] - head.bBox.bBoxSW[0]) * (head.scale ?? 1) + 0.8;
  const center = head.x + ((head.bBox.bBoxNE[0] + head.bBox.bBoxSW[0]) / 2) * (head.scale ?? 1);
  for (const line of ledger) {
    assert.ok(Math.abs(line.x2 - line.x1 - width) <= EPSILON, `ledger width ${line.x2 - line.x1} is not ${width}`);
    assert.ok(Math.abs((line.x1 + line.x2) / 2 - center) <= EPSILON, `ledger centre ${(line.x1 + line.x2) / 2} is not ${center}`);
    const offset = (line.y - staff.y) / staff.lineSpacing;
    assert.ok(Math.abs(offset - Math.round(offset)) <= EPSILON, `ledger y ${line.y} is not on the staff grid`);
    assert.ok(direction === "above" ? offset < -0.01 : offset > staff.lines - 1 + 0.01, `ledger y ${line.y} is not ${direction} the staff`);
  }
  const ys = ledger.map((line) => line.y);
  assert.equal(new Set(ys).size, ys.length, "duplicate ledger line");
  if (Math.abs(head.y - staff.y) > 0.01 && Math.abs((head.y - staff.y) / staff.lineSpacing - Math.round((head.y - staff.y) / staff.lineSpacing)) > 0.01) {
    assert.ok(!ys.some((y) => Math.abs(y - head.y) <= EPSILON), "a ledger line was drawn through a space notehead");
  }
}

for (const lines of [1, 2, 3, 4, 5]) {
  test(`ledger lines above a ${lines}-line staff use the notehead width plus 0.8 spaces`, () => {
    checkSingleLedger(pitch("C", 6), lines, "above");
  });
  test(`ledger lines below a ${lines}-line staff use the notehead width plus 0.8 spaces`, () => {
    checkSingleLedger(pitch("C", 2), lines, "below");
  });
}

test("a chord merges ledger lines at one y and covers every notehead on that line", () => {
  const layout = layoutScore(scoreWith(makeChord({ id: "c1", position: at(0), writtenDuration: duration, pitches: [pitch("C", 4), pitch("C", 6)] }), 5));
  const event = layout.events[0];
  const ledger = event.ledgerLines;
  assert.equal(new Set(ledger.map((line) => line.y)).size, ledger.length, "duplicate ledger line in a chord");
  const upper = ledger.filter((line) => line.y < layout.staves[0].y);
  assert.ok(upper.length > 0);
  const heads = event.noteheads;
  for (const line of upper) {
    assert.ok(line.x1 <= Math.min(...heads.map((head) => head.x + head.bBox.bBoxSW[0])) + EPSILON);
    assert.ok(line.x2 >= Math.max(...heads.map((head) => head.x + head.bBox.bBoxNE[0])) - EPSILON);
  }
});
