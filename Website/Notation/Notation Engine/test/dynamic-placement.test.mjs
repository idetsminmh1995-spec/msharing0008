import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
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

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });
const box = (x, y, bbox) => ({ x1: x + bbox.bBoxSW[0], x2: x + bbox.bBoxNE[0], y1: y - bbox.bBoxNE[1], y2: y - bbox.bBoxSW[1] });
const overlap = (left, right) => left.x1 < right.x2 - 1e-6 && right.x1 < left.x2 - 1e-6 && left.y1 < right.y2 - 1e-6 && right.y1 < left.y2 - 1e-6;

function layoutFor(events) {
  const measure = makeMeasure({ id: "m1", number: "1", length: fraction(4, 4), attributes, voices: [makeVoice({ id: "v1", number: 1, events })] });
  return layoutScore(makeScore({ id: "dynamic", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
}

test("every dynamic level sits below the staff by default", () => {
  for (const value of ["p", "pp", "ppp", "f", "ff", "fff", "mp", "mf", "sfz", "fp"]) {
    const layout = layoutFor([makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 5), dynamics: [{ value }] })]);
    const staff = layout.staves[0];
    const dynamic = layout.marks.find((mark) => mark.kind === "dynamic");
    assert.ok(dynamic?.glyphName, `${value} has no glyph`);
    const dynamicBox = box(dynamic.x, dynamic.y, bravura.glyphBBoxes[dynamic.glyphName]);
    assert.ok(dynamicBox.y1 >= staff.y + staff.height - 1e-6, `${value} is not below the staff`);
  }
});

test("a below dynamic clears a lyric on the same note", () => {
  const layout = layoutFor([makeNote({
    id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 5),
    lyrics: [{ text: "la", verse: 1 }, { text: "lo", verse: 2 }],
    dynamics: [{ value: "p", placement: "below" }],
  })]);
  const dynamic = layout.marks.find((mark) => mark.kind === "dynamic");
  const dynamicBox = box(dynamic.x, dynamic.y, bravura.glyphBBoxes[dynamic.glyphName]);
  for (const lyric of layout.lyrics) {
    const lyricBox = { x1: lyric.x, x2: lyric.x + lyric.text.length * 0.58, y1: lyric.y - 1.15, y2: lyric.y + 0.25 };
    assert.equal(overlap(dynamicBox, lyricBox), false, "dynamic overlaps a lyric");
  }
});

test("an above dynamic clears the notehead and stem", () => {
  const layout = layoutFor([makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 5), dynamics: [{ value: "f", placement: "above" }] })]);
  const event = layout.events[0];
  const dynamic = layout.marks.find((mark) => mark.kind === "dynamic");
  const dynamicBox = box(dynamic.x, dynamic.y, bravura.glyphBBoxes[dynamic.glyphName]);
  const head = event.noteheads[0];
  const headBox = box(head.x, head.y, head.bBox);
  assert.ok(dynamicBox.y2 <= headBox.y1 + 1e-6, "above dynamic must clear the notehead");
  const stemBox = { x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) };
  assert.equal(overlap(dynamicBox, stemBox), false, "above dynamic overlaps the stem");
});
