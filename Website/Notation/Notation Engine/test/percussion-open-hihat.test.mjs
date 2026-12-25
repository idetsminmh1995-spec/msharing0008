import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction, layoutScore, makeAttributes, makeChord, makeClef, makeInstrument, makeMeasure,
  makeNote, makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";

const DURATIONS = [
  [1, "noteheadXWhole"],
  [2, "noteheadXHalf"],
  [4, "noteheadXBlack"],
  [8, "noteheadXBlack"],
  [16, "noteheadXBlack"],
  [32, "noteheadXBlack"],
];

function percussionScore(events) {
  return makeScore({
    id: "open-hihat",
    title: "Open hi-hat",
    instruments: [makeInstrument({ id: "kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "part", name: "Drum Kit", instrumentId: "kit",
      staves: [makeStaff({
        id: "staff", number: 1,
        measures: [makeMeasure({
          id: "measure", number: "1",
          attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
          voices: [makeVoice({ id: "voice", number: 1, events })],
        })],
      })],
    })],
  });
}

function openNote(base, beam) {
  return makeNote({
    id: `note-${base}`, position: fraction(0, 4), writtenDuration: makeWrittenDuration(base),
    pitch: makePitch("G", 0, 5), notehead: "x-open", stem: "up",
    ...(beam === undefined ? {} : { beam }),
  });
}

function openChord(base, beam) {
  return makeChord({
    id: `chord-${base}`, position: fraction(0, 4), writtenDuration: makeWrittenDuration(base),
    pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
    toneNoteheads: ["x-open", "normal"], stem: "up",
    ...(beam === undefined ? {} : { beam }),
  });
}

test("A1: x-open chooses its glyph by duration, as a note and as a chord tone", () => {
  for (const [base, glyph] of DURATIONS) {
    for (const beam of [undefined, "1:begin"]) {
      const note = layoutScore(percussionScore([openNote(base, beam)])).events[0];
      assert.equal(note?.noteheads[0]?.glyphName, glyph, `x-open note base ${base}, beam ${beam ?? "none"}`);
      const chord = layoutScore(percussionScore([openChord(base, beam)])).events[0];
      assert.equal(chord?.noteheads[0]?.glyphName, glyph, `x-open chord base ${base}, beam ${beam ?? "none"}`);
    }
  }
});
