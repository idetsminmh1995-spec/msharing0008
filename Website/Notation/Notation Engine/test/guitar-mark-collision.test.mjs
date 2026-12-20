import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";
import { GUITAR_TEXT_SIZE, guitarTextWidth } from "../dist/layout/guitar-marks.js";

const quarter = makeWrittenDuration(4);

function tabScore(techniques, { string = 1, placement } = {}) {
  const event = makeNote({
    id: "both", position: fraction(0, 4), writtenDuration: quarter,
    pitch: makePitch("E", 0, 4), string, fret: 3,
    guitarTechniques: techniques.map((technique) => ({ ...technique, ...(placement === undefined ? {} : { placement }) })),
  });
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(1, 1),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [event] })],
  });
  return makeScore({
    id: "guitar-mark-collision",
    parts: [makePart({
      id: "p1", name: "Guitar",
      stringSetup: { count: 6, tuning: ["E2", "A2", "D3", "G3", "B3", "E4"].map((value) => makePitch(value[0], 0, Number(value.slice(1)))), capo: 2 },
      staves: [makeStaff({ id: "s1", number: 1, lines: 6, display: "tab", measures: [measure] })],
    })],
  });
}

function textBox(mark) {
  if (mark.shape !== undefined) {
    const width = guitarTextWidth(mark.value);
    const left = mark.labelX ?? mark.x2 + 0.25;
    const baseline = mark.labelY ?? mark.y2 + 0.35;
    return { left, right: left + width, top: baseline - GUITAR_TEXT_SIZE, bottom: baseline + GUITAR_TEXT_SIZE * 0.25, what: `bend label ${mark.value}` };
  }
  const width = guitarTextWidth(mark.value);
  return { left: mark.x, right: mark.x + width, top: mark.y - GUITAR_TEXT_SIZE, bottom: mark.y + GUITAR_TEXT_SIZE * 0.25, what: `${mark.kind} ${mark.value}` };
}

function assertNoMarkOverlap(label, layout) {
  const boxes = layout.marks.filter((mark) => mark.kind === "technique" || mark.kind === "fingering").map(textBox);
  for (let left = 0; left < boxes.length; left += 1) {
    for (let right = left + 1; right < boxes.length; right += 1) {
      const a = boxes[left];
      const b = boxes[right];
      const overlaps = a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01;
      assert.ok(!overlaps, `${label}: ${a.what} overlaps ${b.what}`);
    }
  }
}

test("a bend label and a harmonic label on one note never overlap (above)", () => {
  assertNoMarkOverlap("above", layoutScore(tabScore([{ kind: "bend", alter: 3 }, { kind: "harmonic", text: "natural" }])));
});

test("a bend label and a harmonic label on one note never overlap (below)", () => {
  assertNoMarkOverlap("below", layoutScore(tabScore([{ kind: "bend", alter: 2 }, { kind: "harmonic", text: "natural" }], { string: 6, placement: "below" })));
});

test("two text techniques on one note never overlap", () => {
  assertNoMarkOverlap("two text marks", layoutScore(tabScore([{ kind: "rasgueado" }, { kind: "harmonic", text: "natural" }])));
});
