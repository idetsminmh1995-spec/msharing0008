import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction, layoutScore, makeAttributes, makeChord, makeClef, makeInstrument, makeKey, makeMeasure,
  makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";
import { STEM_THICKNESS } from "../dist/layout/stem-anchor.js";


function chordScore() {
  const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
    pitches: [makePitch("C", 0, 4), makePitch("D", 0, 4)],
  });
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [chord] })] });
  return makeScore({ id: "seconds", title: "Seconds", instruments: [makeInstrument({ id: "i1", name: "Piano" })], parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

test("a chord second displaces one notehead instead of stacking two heads on one x", () => {
  const layout = layoutScore(chordScore());
  const event = layout.events.find((candidate) => candidate.eventId === "c1");
  assert.ok(event !== undefined);
  assert.equal(event.noteheads.length, 2);
  const [first, second] = [...event.noteheads].sort((left, right) => left.y - right.y);
  assert.ok(Math.abs(first.x - second.x) >= first.bBox.bBoxNE[0] - 1e-6, "second head is displaced by one head width");
  assert.ok(event.stem !== undefined);
  assert.equal(event.stem.x, Math.max(...event.noteheads.map((head) => head.x + head.bBox.bBoxNE[0])) - STEM_THICKNESS / 2, "stem centre sits half a stroke inside the rightmost head edge");
});
