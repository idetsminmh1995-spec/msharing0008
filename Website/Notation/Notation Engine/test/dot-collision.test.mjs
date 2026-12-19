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
const dotted = makeWrittenDuration(4, { dots: 1 });
const box = (dot) => ({ x1: dot.x, x2: dot.x + 0.4, y1: dot.y - 0.2, y2: dot.y + 0.2 });
const overlap = (left, right) => left.x1 < right.x2 - 1e-6 && right.x1 < left.x2 - 1e-6 && left.y1 < right.y2 - 1e-6 && right.y1 < left.y2 - 1e-6;

function scoreWith(voices) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: voices.map((events, index) => makeVoice({ id: `v${index + 1}`, number: index + 1, events })),
  });
  return makeScore({ id: "dots", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

test("two voices at one pitch do not put their augmentation dots on top of each other", () => {
  const layout = layoutScore(scoreWith([
    [makeNote({ id: "a", position: fraction(0, 1), writtenDuration: dotted, pitch: makePitch("C", 0, 5) })],
    [makeNote({ id: "b", position: fraction(0, 1), writtenDuration: dotted, pitch: makePitch("C", 0, 5) })],
  ]));
  const dots = layout.events.flatMap((event) => event.dots).map(box);
  assert.equal(dots.length, 2);
  assert.equal(overlap(dots[0], dots[1]), false, "two augmentation dots overlap");
});

test("an augmentation dot clears its stem and its accidental", () => {
  const layout = layoutScore(scoreWith([[
    makeNote({ id: "a", position: fraction(0, 1), writtenDuration: dotted, pitch: makePitch("C", 1, 5) }),
  ]]));
  const event = layout.events[0];
  const dot = box(event.dots[0]);
  assert.ok(event.stem);
  const stem = { x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) };
  assert.equal(overlap(dot, stem), false, "dot overlaps its stem");
  const accidental = event.accidentals?.[0];
  assert.ok(accidental);
  const accidentalBox = { x1: accidental.x + bravura.glyphBBoxes[accidental.glyphName].bBoxSW[0], x2: accidental.x + bravura.glyphBBoxes[accidental.glyphName].bBoxNE[0], y1: accidental.y - bravura.glyphBBoxes[accidental.glyphName].bBoxNE[1], y2: accidental.y - bravura.glyphBBoxes[accidental.glyphName].bBoxSW[1] };
  assert.equal(overlap(dot, accidentalBox), false, "dot overlaps its accidental");
});
