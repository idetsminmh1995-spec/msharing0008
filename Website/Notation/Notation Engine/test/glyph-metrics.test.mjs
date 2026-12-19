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
  makeRest,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  renderScore,
} from "../dist/index.js";

const font = readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = createGlyphLibrary(font);
const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const TOLERANCE = 0.05;

function pathBox(d) {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+/g) ?? [];
  let index = 0;
  let command = "";
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (px, py) => { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); };
  const number = () => Number(tokens[index++]);
  while (index < tokens.length) {
    if (/[MLCZ]/.test(tokens[index])) command = tokens[index++];
    if (command === "M") {
      x = number(); y = number(); startX = x; startY = y; add(x, y); command = "L";
    } else if (command === "L") {
      x = number(); y = number(); add(x, y);
    } else if (command === "C") {
      const x1 = number(); const y1 = number(); const x2 = number(); const y2 = number(); const x3 = number(); const y3 = number();
      for (let step = 0; step <= 64; step += 1) {
        const t = step / 64;
        const u = 1 - t;
        add(u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
      }
      x = x3; y = y3;
    } else if (command === "Z") {
      x = startX; y = startY;
    } else {
      index += 1;
    }
  }
  return { minX, minY, maxX, maxY };
}

function renderedGlyph(svg, glyphName) {
  const path = glyphs.glyph(glyphName).path;
  const match = svg.match(new RegExp(`<path d="${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}" transform="translate\\(([-\\d.]+) ([-\\d.]+)\\) scale\\(([-\\d.]+) ([-\\d.]+)\\)"`));
  assert.ok(match, `${glyphName} was not rendered`);
  const [, x, y, sx, sy] = match.map(Number);
  const box = pathBox(path);
  return {
    x: x + box.minX * sx,
    y: y + box.maxY * sy,
    width: (box.maxX - box.minX) * sx,
    height: (box.maxY - box.minY) * Math.abs(sy),
  };
}

function scoreWith(event, clef = makeClef("G", 2), time = makeTime(4, 4), lines = 5) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef, key: makeKey(0), time }),
    voices: [makeVoice({ id: "v1", number: 1, events: [event] })],
  });
  return makeScore({ id: "glyphs", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines, measures: [measure] })] })] });
}

function assertGlyph(name, svg, origin, scale = 1) {
  const rendered = renderedGlyph(svg, name);
  const b = bravura.glyphBBoxes[name];
  const expected = {
    x: origin.x + b.bBoxSW[0] * scale,
    y: origin.y - b.bBoxNE[1] * scale,
    width: (b.bBoxNE[0] - b.bBoxSW[0]) * scale,
    height: (b.bBoxNE[1] - b.bBoxSW[1]) * scale,
  };
  for (const key of ["x", "y", "width", "height"]) {
    assert.ok(Math.abs(rendered[key] - expected[key]) <= TOLERANCE, `${name} ${key} ${rendered[key]} is not ${expected[key]}`);
  }
}

test("notehead, clef, rest, accidental, dot and time digit render at their SMuFL bbox", () => {
  const note = scoreWith(makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 4) }));
  const noteLayout = layoutScore(note);
  assertGlyph("noteheadBlack", renderScore(note, { glyphs }).svg, noteLayout.events[0].noteheads[0], noteLayout.events[0].noteheads[0].scale ?? 1);
  assertGlyph("gClef", renderScore(note, { glyphs }).svg, noteLayout.symbols.find((symbol) => symbol.kind === "clef"));

  const rest = scoreWith(makeRest({ id: "r1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4) }));
  const restLayout = layoutScore(rest);
  assertGlyph("restQuarter", renderScore(rest, { glyphs }).svg, { x: restLayout.events[0].x, y: restLayout.events[0].y });

  const accidental = scoreWith(makeNote({ id: "a1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 1, 5) }));
  const accidentalLayout = layoutScore(accidental);
  assertGlyph("accidentalSharp", renderScore(accidental, { glyphs }).svg, accidentalLayout.events[0].accidentals[0]);

  const dotted = scoreWith(makeNote({ id: "d1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4, { dots: 1 }), pitch: makePitch("C", 0, 5) }));
  const dottedLayout = layoutScore(dotted);
  assertGlyph("augmentationDot", renderScore(dotted, { glyphs }).svg, dottedLayout.events[0].dots[0]);

  const twelveEight = scoreWith(makeNote({ id: "t1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 4) }), makeClef("G", 2), makeTime(12, 8));
  const timeLayout = layoutScore(twelveEight);
  const eight = timeLayout.symbols.find((symbol) => symbol.glyphName === "timeSig8");
  assert.ok(eight);
  assertGlyph("timeSig8", renderScore(twelveEight, { glyphs }).svg, eight, eight.scale ?? 1);
});
