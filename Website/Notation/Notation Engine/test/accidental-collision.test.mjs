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
const accidentalBox = (accidental) => {
  const b = bravura.glyphBBoxes[accidental.glyphName];
  return { x1: accidental.x + b.bBoxSW[0], x2: accidental.x + b.bBoxNE[0], y1: accidental.y - b.bBoxNE[1], y2: accidental.y - b.bBoxSW[1] };
};
const overlap = (left, right) => left.x1 < right.x2 - 1e-6 && right.x1 < left.x2 - 1e-6 && left.y1 < right.y2 - 1e-6 && right.y1 < left.y2 - 1e-6;

function layoutFor(alter, base = 4) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(base), pitch: makePitch("C", alter, 5) })] })],
  });
  return layoutScore(makeScore({ id: "accidental", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
}

for (const alter of [-2, -1, 1, 2]) {
  test(`an accidental of alteration ${alter} clears its notehead and stem`, () => {
    const event = layoutFor(alter).events[0];
    const accidental = event.accidentals?.[0];
    assert.ok(accidental);
    const box = accidentalBox(accidental);
    const head = event.noteheads[0];
    const headBox = { x1: head.x + head.bBox.bBoxSW[0], x2: head.x + head.bBox.bBoxNE[0], y1: head.y - head.bBox.bBoxNE[1], y2: head.y - head.bBox.bBoxSW[1] };
    assert.equal(overlap(box, headBox), false, `${accidental.glyphName} overlaps its notehead`);
    if (event.stem !== undefined) {
      const stemBox = { x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) };
      assert.equal(overlap(box, stemBox), false, `${accidental.glyphName} overlaps its stem`);
    }
  });
}

test("a tie stop never repeats the accidental of the note it continues", () => {
  const keyed = makeAttributes({ clef: makeClef("G", 2), key: makeKey(2), time: makeTime(4, 4) });
  const first = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes: keyed,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(1), pitch: makePitch("C", 2, 4), tie: { start: true } })] })],
  });
  const second = makeMeasure({
    id: "m2", number: "2", length: fraction(4, 4),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 1), writtenDuration: makeWrittenDuration(1), pitch: makePitch("C", 2, 4), tie: { stop: true } })] })],
  });
  const layout = layoutScore(makeScore({ id: "tie-accidental", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [first, second] })] })] }));
  assert.ok(layout.events.find((event) => event.sourceId === "n1").accidentals?.length > 0, "the tie origin keeps its accidental");
  assert.equal(layout.events.find((event) => event.sourceId === "n2").accidentals?.length ?? 0, 0, "the tie stop must not repeat the accidental");
});

test("a dense run of double flats has no accidental overlap", () => {
  const events = Array.from({ length: 16 }, (_, index) => makeNote({ id: `n${index}`, position: fraction(index, 16), writtenDuration: makeWrittenDuration(16), pitch: makePitch("C", -2, 4 + Math.floor(index / 7)) }));
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  const layout = layoutScore(makeScore({ id: "accidental", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
  const boxes = [];
  for (const event of layout.events) {
    for (const accidental of event.accidentals ?? []) boxes.push({ kind: "accidental", id: event.sourceId, ...accidentalBox(accidental) });
    for (const head of event.noteheads) boxes.push({ kind: "head", id: event.sourceId, x1: head.x + head.bBox.bBoxSW[0], x2: head.x + head.bBox.bBoxNE[0], y1: head.y - head.bBox.bBoxNE[1], y2: head.y - head.bBox.bBoxSW[1] });
    if (event.stem !== undefined) boxes.push({ kind: "stem", id: event.sourceId, x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) });
  }
  for (const accidental of boxes.filter((box) => box.kind === "accidental")) {
    for (const other of boxes) {
      if (other === accidental) continue;
      assert.equal(overlap(accidental, other), false, `${accidental.id} accidental overlaps ${other.kind} ${other.id}`);
    }
  }
});
