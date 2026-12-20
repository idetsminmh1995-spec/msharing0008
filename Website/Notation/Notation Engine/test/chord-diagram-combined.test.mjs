import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart, makePitch,
  makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);
const at = (numerator) => fraction(numerator, 4);

function score(display) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef: makeClef("G", 2), time: makeTime(4, 4) }),
    chordSymbols: [{ id: "h1", position: at(0), value: "Cmaj7", frame: { strings: 6, frets: 5, notes: [{ string: 1, fret: 3 }, { string: 2, fret: 2 }] } }],
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: at(0), writtenDuration: quarter, pitch: makePitch("C", 0, 4), string: 1, fret: 3 }),
      makeNote({ id: "n2", position: at(1), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 2, fret: 2 }),
    ] })],
  });
  return makeScore({ id: "diagram-combined", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, display, measures: [measure] })] })] });
}

for (const display of ["standard", "both"]) {
  test(`a chord diagram keeps its own band above a ${display} staff and clear of TAB`, () => {
    const layout = layoutScore(score(display));
    const chord = layout.chordSymbols[0];
    const staff = layout.staves[0];
    assert.ok(chord?.frame !== undefined, "the frame was dropped");
    const frameBottom = chord.y;
    const frameTop = chord.y - chord.frame.frets * 0.9;
    assert.ok(frameTop >= 4 - 1e-9, `frame top ${frameTop} leaves the top margin`);
    assert.ok(frameBottom < staff.y, `frame bottom ${frameBottom} is not above the staff top ${staff.y}`);
    const standardTop = Math.min(...layout.events.flatMap((event) => event.noteheads.map((head) => head.y)));
    assert.ok(frameBottom < standardTop, "the frame is not above the standard noteheads");
    if (display === "both") {
      const tabTop = Math.min(...layout.events.flatMap((event) => event.fretTexts.map((fret) => fret.y)));
      assert.ok(frameBottom < tabTop, "the frame is not above the TAB band");
    }
  });
}
