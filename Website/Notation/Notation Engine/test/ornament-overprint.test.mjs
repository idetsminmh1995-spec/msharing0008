import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary,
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

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));

function trillScore() {
  const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });
  const measure = makeMeasure({
    id: "m1",
    number: "1",
    attributes,
    voices: [makeVoice({
      id: "v1",
      number: 1,
      events: [
        makeNote({
          id: "n1",
          position: fraction(0, 1),
          writtenDuration: makeWrittenDuration(4),
          pitch: makePitch("C", 0, 5),
          ornaments: ["trill"],
          wavyLines: [{ type: "start", number: 1 }],
        }),
        makeNote({
          id: "n2",
          position: fraction(1, 4),
          writtenDuration: makeWrittenDuration(4),
          pitch: makePitch("C", 0, 5),
          wavyLines: [{ type: "stop", number: 1 }],
        }),
      ],
    })],
  });
  return makeScore({ id: "trill-wavy", parts: [makePart({ id: "p1", name: "Trill", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

test("a trill's wavy line starts after the trill glyph, not inside it", () => {
  const layout = layoutScore(trillScore());
  const mark = layout.marks.find((candidate) => candidate.kind === "ornament" && candidate.value === "trill");
  const span = layout.spans.find((candidate) => candidate.kind === "wavy");
  assert.ok(mark, "the trill mark is missing");
  assert.ok(span, "the wavy line is missing");
  const width = glyphs.glyph("ornamentTrill").bBox.bBoxNE[0];
  assert.ok(span.x1 >= mark.x + width - 0.01, `wavy line starts at ${span.x1}, inside the trill (${mark.x} + ${width})`);
});
