import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  renderSvg,
} from "../dist/index.js";

test("SVG exposes a labelled image, a description, and a stable reading order", () => {
  const quarter = makeWrittenDuration(4);
  const measure = makeMeasure({
    id: "m1",
    number: "1",
    attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) }),
    voices: [makeVoice({
      id: "v1",
      number: 1,
      events: [
        makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: quarter, pitch: makePitch("C", 0, 4), lyrics: [{ verse: "1", text: "la" }] }),
        makeRest({ id: "r1", position: fraction(1, 4), writtenDuration: quarter }),
        makeNote({ id: "n2", position: fraction(1, 2), writtenDuration: makeWrittenDuration(2), pitch: makePitch("E", 0, 4) }),
      ],
    })],
  });
  const score = makeScore({
    id: "a11y",
    title: "Accessible score",
    instruments: [{ id: "i1", name: "Piano" }],
    parts: [makePart({ id: "p1", name: "Piano", instrumentId: "i1", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })],
  });
  const svg = renderSvg(score).svg;
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="Accessible score"/);
  assert.match(svg, /focusable="false"/);
  assert.match(svg, /<title>Accessible score<\/title>/);
  assert.match(svg, /<desc>Notation score with 1 page\(s\) and 1 system\(s\)\.<\/desc>/);
  assert.match(svg, /aria-label="Note n1"/);
  assert.match(svg, /aria-label="Rest r1"/);
  assert.match(svg, /data-text-fallback="true"/);
  const order = [...svg.matchAll(/data-reading-order="(\d+)"/g)].map((match) => Number(match[1]));
  assert.deepEqual(order, [1, 2, 3]);
});
