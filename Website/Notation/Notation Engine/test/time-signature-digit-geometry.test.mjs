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
const EPSILON = 1e-6;

function visualBox(symbol) {
  const b = bravura.glyphBBoxes[symbol.glyphName];
  const scale = symbol.scale ?? 1;
  return { x1: symbol.x + b.bBoxSW[0] * scale, x2: symbol.x + b.bBoxNE[0] * scale, y1: symbol.y - b.bBoxNE[1] * scale, y2: symbol.y - b.bBoxSW[1] * scale };
}

function rowsOf(symbols) {
  const rows = [];
  for (const symbol of [...symbols].sort((left, right) => left.y - right.y)) {
    const row = rows.find((candidate) => Math.abs(candidate[0].y - symbol.y) < 0.5);
    if (row === undefined) rows.push([symbol]);
    else row.push(symbol);
  }
  return rows;
}

function scoreFor(time, lines, display, clef) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef, key: makeKey(0), time }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(1), pitch: makePitch("C", 0, 4) })] })],
  });
  return makeScore({ id: "time-digits", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines, ...(display === undefined ? {} : { display }), measures: [measure] })] })] });
}

const staves = [
  ["5-line", 5, undefined, makeClef("G", 2)],
  ["percussion", 5, undefined, makeClef("percussion")],
  ["TAB", 6, "tab", makeClef("TAB")],
];

for (const [staffName, lines, display, clef] of staves) {
  for (const [label, time, topDigits, bottomDigits] of [
    ["2/4", makeTime(2, 4), 1, 1],
    ["12/8", makeTime(12, 8), 2, 1],
  ]) {
    test(`${label} digits keep a non-negative gap and two staff spaces on a ${staffName} staff`, () => {
      const layout = layoutScore(scoreFor(time, lines, display, clef));
      const symbols = layout.symbols.filter((symbol) => symbol.kind === "time");
      const rows = rowsOf(symbols);
      assert.equal(rows.length, 2, `${label} should have two rows`);
      assert.equal(rows[0].length, topDigits, `${label} top row digit count`);
      assert.equal(rows[1].length, bottomDigits, `${label} bottom row digit count`);
      const staff = layout.staves[0];
      const expectedHeight = display === "tab" ? (staff.height - 0.15 * staff.lineSpacing) / 2 : 2;
      for (const symbol of symbols) {
        const box = visualBox(symbol);
        assert.ok(Math.abs((box.y2 - box.y1) - expectedHeight) <= 0.05, `${label} ${symbol.glyphName} height ${box.y2 - box.y1}`);
        assert.ok(box.x2 > box.x1, `${label} ${symbol.glyphName} has no width`);
      }
      const topBottom = Math.max(...rows[0].map((symbol) => visualBox(symbol).y2));
      const bottomTop = Math.min(...rows[1].map((symbol) => visualBox(symbol).y1));
      assert.ok(topBottom <= bottomTop + EPSILON, `${label} rows overlap by ${topBottom - bottomTop}`);
    });
  }
}
