import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction, layoutScore, makeAttributes, makeChord, makeClef, makeMeasure, makeNote, makePart, makePitch,
  makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";

const attributes = makeAttributes({ clef: makeClef("G", 2), time: makeTime(4, 4) });
const quarter = makeWrittenDuration(4);

function score(events, { display = "both", chordSymbols = [] } = {}) {
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events })], chordSymbols });
  return makeScore({ id: "guitar-display", parts: [makePart({
    id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, display, measures: [measure] })],
  })] });
}

test("both display keeps standard notation and TAB in separate vertical bands", () => {
  const layout = layoutScore(score([makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("E", 0, 4), makePitch("B", 0, 3)], toneStrings: [1, 2], toneFrets: [0, 0],
  })]));
  const staff = layout.staves[0];
  const event = layout.events[0];
  assert.equal(staff.display, "both");
  assert.equal(event.noteheads.length, 2);
  assert.equal(event.fretTexts.length, 2);
  const staffBottom = staff.y + (staff.lines - 1) * staff.lineSpacing;
  const lowestStandard = Math.max(...event.noteheads.map((head) => head.y));
  assert.ok(event.fretTexts.every((fret) => fret.y > lowestStandard + 0.5), "TAB text starts below the lowest standard notehead");
  assert.ok(event.fretTexts[0].y > staffBottom + staff.lineSpacing, "TAB text sits below the staff");
  assert.ok(event.fretTexts[1].y - event.fretTexts[0].y >= 1.35 * staff.lineSpacing - 1e-9, "TAB strings keep their spacing");
});

test("both display moves TAB down when a standard note needs ledger room", () => {
  const layout = layoutScore(score([makeNote({
    id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("B", 0, 3), string: 2, fret: 4,
  })]));
  const event = layout.events[0];
  const staff = layout.staves[0];
  assert.ok(event.ledgerLines.length > 0, "the low note needs a ledger line");
  assert.ok(event.fretTexts[0].y > Math.max(...event.noteheads.map((head) => head.y)) + 0.5);
  assert.ok(event.fretTexts[0].y > staff.y + (staff.lines - 1) * staff.lineSpacing);
});

test("a chord diagram reserves its own band above the staff", () => {
  const layout = layoutScore(score([
    makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
  ], { chordSymbols: [{ id: "h1", position: fraction(0, 4), value: "C", frame: { strings: 6, frets: 4, notes: [{ string: 1, fret: 3 }] } }] }));
  const chord = layout.chordSymbols[0];
  const note = layout.events[0].noteheads[0];
  assert.ok(chord?.frame !== undefined);
  assert.ok(chord.y - chord.frame.frets * 0.9 >= 4 - 1e-9, "diagram stays inside the top margin");
  assert.ok(chord.y < note.y - 1, "diagram stays above the standard notehead");
});
