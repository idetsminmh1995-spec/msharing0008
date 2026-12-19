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

function layoutFor(pitch, articulation, placement) {
  const note = makeNote({
    id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch,
    articulations: [articulation],
    ...(placement === undefined ? {} : { articulationPlacements: { [articulation]: placement } }),
  });
  const measure = makeMeasure({ id: "m1", number: "1", length: fraction(4, 4), attributes, voices: [makeVoice({ id: "v1", number: 1, events: [note] })] });
  return layoutScore(makeScore({ id: "articulation", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
}

const box = (x, y, bbox) => ({ x1: x + bbox.bBoxSW[0], x2: x + bbox.bBoxNE[0], y1: y - bbox.bBoxNE[1], y2: y - bbox.bBoxSW[1] });
const overlap = (left, right) => left.x1 < right.x2 - 1e-6 && right.x1 < left.x2 - 1e-6 && left.y1 < right.y2 - 1e-6 && right.y1 < left.y2 - 1e-6;

test("an above articulation sits above the notehead and clear of the stem", () => {
  const layout = layoutFor(makePitch("C", 0, 5), "accent");
  const event = layout.events[0];
  const mark = layout.marks.find((candidate) => candidate.kind === "articulation");
  assert.ok(mark?.glyphName);
  const markBox = box(mark.x, mark.y, bravura.glyphBBoxes[mark.glyphName]);
  const head = event.noteheads[0];
  const headBox = box(head.x, head.y, head.bBox);
  assert.ok(markBox.y2 <= headBox.y1 + 1e-6, "above articulation must clear the notehead top");
  const stemBox = { x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) };
  assert.equal(overlap(markBox, stemBox), false, "above articulation overlaps the stem");
});

test("a below articulation sits below the notehead and clear of the stem", () => {
  const layout = layoutFor(makePitch("C", 0, 4), "accent");
  const event = layout.events[0];
  const mark = layout.marks.find((candidate) => candidate.kind === "articulation");
  assert.ok(mark?.glyphName);
  const markBox = box(mark.x, mark.y, bravura.glyphBBoxes[mark.glyphName]);
  const head = event.noteheads[0];
  const headBox = box(head.x, head.y, head.bBox);
  assert.ok(markBox.y1 >= headBox.y2 - 1e-6, "below articulation must clear the notehead bottom");
  const stemBox = { x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) };
  assert.equal(overlap(markBox, stemBox), false, "below articulation overlaps the stem");
});

for (const [octave, placement] of [[5, "below"], [4, "above"]]) {
  test(`a ${placement} articulation forced onto the stem side still clears the stem`, () => {
    for (const articulation of ["staccato", "accent", "tenuto", "marcato"]) {
      const layout = layoutFor(makePitch("C", 0, octave), articulation, placement);
      const event = layout.events[0];
      const mark = layout.marks.find((candidate) => candidate.kind === "articulation");
      assert.ok(mark?.glyphName);
      const markBox = box(mark.x, mark.y, bravura.glyphBBoxes[mark.glyphName]);
      const stemBox = { x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) };
      assert.equal(overlap(markBox, stemBox), false, `${articulation} ${placement} overlaps the stem`);
    }
  });
}
