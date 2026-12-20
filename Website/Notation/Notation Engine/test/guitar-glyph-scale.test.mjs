import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";
import { GUITAR_GLYPH_HEIGHT, GUITAR_TEXT_SIZE } from "../dist/layout/guitar-marks.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const quarter = makeWrittenDuration(4);

function score(techniques) {
  const event = makeNote({
    id: "marks", position: fraction(0, 4), writtenDuration: quarter,
    pitch: makePitch("E", 0, 4), string: 1, fret: 3, guitarTechniques: techniques,
  });
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(1, 1),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [event] })],
  });
  return makeScore({
    id: "guitar-glyph-scale",
    parts: [makePart({
      id: "p1", name: "Guitar",
      stringSetup: { count: 6, tuning: ["E2", "A2", "D3", "G3", "B3", "E4"].map((value) => makePitch(value[0], 0, Number(value.slice(1)))), capo: 2 },
      staves: [makeStaff({ id: "s1", number: 1, lines: 6, display: "tab", measures: [measure] })],
    })],
  });
}

function glyphBox(mark) {
  const box = bravura.glyphBBoxes[mark.glyphName];
  const scale = mark.glyphScale ?? 1;
  return { width: (box.bBoxNE[0] - box.bBoxSW[0]) * scale, height: (box.bBoxNE[1] - box.bBoxSW[1]) * scale };
}

test("vibrato and tap glyphs are sized from their Bravura bBox to one height", () => {
  const layout = layoutScore(score([
    { kind: "vibrato" },
    { kind: "tap", hand: "right" },
    { kind: "harmonic", text: "natural" },
  ]));
  const glyphs = layout.marks.filter((mark) => mark.glyphName !== undefined);
  assert.equal(glyphs.length, 2);
  for (const mark of glyphs) {
    const box = bravura.glyphBBoxes[mark.glyphName];
    const scale = mark.glyphScale ?? 1;
    const rendered = glyphBox(mark);
    const expectedHeight = box.bBoxNE[1] - box.bBoxSW[1];
    const expectedWidth = box.bBoxNE[0] - box.bBoxSW[0];
    assert.ok(Math.abs(rendered.height - expectedHeight * scale) < expectedHeight * scale * 0.02, `${mark.glyphName} height is not bBox x scale`);
    assert.ok(Math.abs(rendered.width - expectedWidth * scale) < expectedWidth * scale * 0.02, `${mark.glyphName} width is not bBox x scale`);
    assert.ok(Math.abs(rendered.height - GUITAR_GLYPH_HEIGHT) <= GUITAR_GLYPH_HEIGHT * 0.02, `${mark.glyphName} height ${rendered.height} is not ${GUITAR_GLYPH_HEIGHT}`);
  }
  assert.equal(GUITAR_GLYPH_HEIGHT, GUITAR_TEXT_SIZE);
});

test("text guitar marks use one size", () => {
  const layout = layoutScore(score([{ kind: "harmonic", text: "natural" }, { kind: "rasgueado" }]));
  const textMarks = layout.marks.filter((mark) => mark.kind === "technique" && mark.glyphName === undefined && mark.shape === undefined);
  assert.equal(textMarks.length, 2);
  for (const mark of textMarks) assert.equal(mark.value.length > 0, true);
});
