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
  readMusicFile,
} from "../dist/index.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const DYNAMIC_GAP = 1.5;
const TOLERANCE = 0.05;

function visualBox(mark) {
  const b = bravura.glyphBBoxes[mark.glyphName];
  const scale = mark.glyphScale ?? 1;
  return {
    x1: mark.x + b.bBoxSW[0] * scale,
    x2: mark.x + b.bBoxNE[0] * scale,
    y1: mark.y - b.bBoxNE[1] * scale,
    y2: mark.y - b.bBoxSW[1] * scale,
  };
}

const beach = readMusicFile(new Uint8Array(readFileSync(fileURLToPath(new URL("./corpus/musicxml/beach-o-mistress-mine.musicxml", import.meta.url)))), { filename: "beach-o-mistress-mine.musicxml" });
const beachLayout = layoutScore(beach.score);

test("Beach bar 2 piano is placed at the standard distance above its staff, not level with the tempo", () => {
  const staff = beachLayout.staves.find((candidate) => candidate.partId === "P1" && candidate.staffNumber === 1 && candidate.systemIndex === 0);
  assert.ok(staff);
  const dynamic = beachLayout.symbols.find((symbol) => symbol.kind === "dynamic" && symbol.partId === "P1" && symbol.measureIndex === 1);
  assert.ok(dynamic, "Beach bar 2 has no piano dynamic");
  assert.equal(dynamic.glyphName, "dynamicPiano");
  const dynamicBox = visualBox(dynamic);
  const gap = staff.y - dynamicBox.y2;
  assert.ok(Math.abs(gap - DYNAMIC_GAP) <= TOLERANCE, `piano gap ${gap} is not ${DYNAMIC_GAP}`);
  const tempo = beachLayout.symbols.find((symbol) => symbol.kind === "tempo" && symbol.partId === "P1" && symbol.measureIndex === 0);
  assert.ok(tempo, "Beach has no tempo mark");
  const tempoBox = visualBox(tempo);
  assert.ok(dynamicBox.y1 >= tempoBox.y2 - TOLERANCE, `piano top ${dynamicBox.y1} overlaps the tempo bottom ${tempoBox.y2}`);
});

function dynamicScore(dynamics) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({
      id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 5), dynamics,
    })] })],
  });
  return makeScore({ id: "dynamics", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

test("two dynamics at one note stack outward without overlapping", () => {
  const layout = layoutScore(dynamicScore([{ value: "p", placement: "above" }, { value: "pp", placement: "above" }]));
  const staff = layout.staves[0];
  const marks = layout.marks.filter((mark) => mark.kind === "dynamic");
  assert.equal(marks.length, 2);
  const boxes = marks.map(visualBox).sort((left, right) => left.y1 - right.y1);
  assert.ok(boxes[0].y2 <= boxes[1].y1 + 1e-6, "the two dynamics overlap");
  const firstGap = staff.y - boxes[1].y2;
  const secondGap = staff.y - boxes[0].y2;
  assert.ok(Math.abs(firstGap - DYNAMIC_GAP) <= TOLERANCE, `first dynamic gap ${firstGap}`);
  assert.ok(secondGap > firstGap, "the second dynamic did not move outward");
});

test("a dynamic that cannot fit within the maximum displacement emits a diagnostic", () => {
  const dynamics = Array.from({ length: 10 }, () => ({ value: "p", placement: "above" }));
  const layout = layoutScore(dynamicScore(dynamics));
  assert.ok(layout.diagnostics.some((diagnostic) => diagnostic.code === "DYNAMIC_PLACEMENT_DISPLACED"), "no DYNAMIC_PLACEMENT_DISPLACED warning");
});
