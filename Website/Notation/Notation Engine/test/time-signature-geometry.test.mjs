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
const box = (glyphName) => bravura.glyphBBoxes[glyphName];

function visualBox(symbol) {
  const b = box(symbol.glyphName);
  const scale = symbol.scale ?? 1;
  return {
    x1: symbol.x + b.bBoxSW[0] * scale,
    x2: symbol.x + b.bBoxNE[0] * scale,
    y1: symbol.y - b.bBoxNE[1] * scale,
    y2: symbol.y - b.bBoxSW[1] * scale,
  };
}

function timeScore(time, { lines = 5, display, clef = makeClef("G", 2) } = {}) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef, key: makeKey(0), time }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(1), pitch: makePitch("C", 0, 4) })] })],
  });
  return makeScore({ id: "time-score", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines, ...(display === undefined ? {} : { display }), measures: [measure] })] })] });
}

function timeSymbols(time, options) {
  const layout = layoutScore(timeScore(time, options));
  return { layout, symbols: layout.symbols.filter((symbol) => symbol.kind === "time") };
}

function numericRows(symbols) {
  const rows = [];
  for (const symbol of [...symbols].sort((left, right) => left.y - right.y)) {
    const row = rows.find((candidate) => Math.abs(candidate[0].y - symbol.y) < 0.5);
    if (row === undefined) rows.push([symbol]);
    else row.push(symbol);
  }
  return rows;
}

const numericCases = [
  ["2/4", makeTime(2, 4)],
  ["4/4", makeTime(4, 4)],
  ["12/8", makeTime(12, 8)],
  ["3+2/8", makeTime(5, 8, undefined, [3, 2])],
];

for (const lines of [1, 2, 3, 4, 5]) {
  for (const [label, time] of numericCases) {
    test(`numeric time signature ${label} is two non-overlapping staff-space rows on a ${lines}-line staff`, () => {
      const { layout, symbols } = timeSymbols(time, { lines });
      assert.equal(symbols.length >= 2, true, `${label} should draw digits`);
      const rows = numericRows(symbols);
      assert.equal(rows.length, 2, `${label} should have two rows`);
      const staff = layout.staves[0];
      const center = staff.y + ((staff.lines - 1) * staff.lineSpacing) / 2;
      for (const symbol of symbols) {
        const b = visualBox(symbol);
        assert.ok(Math.abs((b.y2 - b.y1) - 2) <= EPSILON, `${label} ${symbol.glyphName} height ${b.y2 - b.y1}`);
      }
      const top = Math.min(...rows[0].map((symbol) => visualBox(symbol).y1));
      const topBottom = Math.max(...rows[0].map((symbol) => visualBox(symbol).y2));
      const bottomTop = Math.min(...rows[1].map((symbol) => visualBox(symbol).y1));
      const bottom = Math.max(...rows[1].map((symbol) => visualBox(symbol).y2));
      assert.ok(topBottom <= bottomTop + EPSILON, `${label} rows overlap by ${topBottom - bottomTop}`);
      assert.ok(Math.abs((top + bottom) / 2 - center) <= EPSILON, `${label} is not centred on the staff`);
      const topCenter = (Math.min(...rows[0].map((symbol) => visualBox(symbol).x1)) + Math.max(...rows[0].map((symbol) => visualBox(symbol).x2))) / 2;
      const bottomCenter = (Math.min(...rows[1].map((symbol) => visualBox(symbol).x1)) + Math.max(...rows[1].map((symbol) => visualBox(symbol).x2))) / 2;
      assert.ok(Math.abs(topCenter - bottomCenter) <= EPSILON, `${label} rows are not centred on the same x`);
    });
  }
}

for (const [label, time, height] of [["common", makeTime(4, 4, "common"), 2], ["cut", makeTime(2, 2, "cut"), 2.88]]) {
  test(`${label} time is one centred glyph on 1-5 line and TAB staves`, () => {
    for (const lines of [1, 2, 3, 4, 5, 6]) {
      const { layout, symbols } = timeSymbols(time, { lines, ...(lines === 6 ? { display: "tab", clef: makeClef("TAB") } : {}) });
      assert.equal(symbols.length, 1);
      const b = visualBox(symbols[0]);
      const staff = layout.staves[0];
      const center = staff.y + ((staff.lines - 1) * staff.lineSpacing) / 2;
      assert.ok(Math.abs((b.y1 + b.y2) / 2 - center) <= EPSILON, `${label} ${lines}-line not centred`);
      assert.ok(Math.abs((b.y2 - b.y1) - height) <= 0.05, `${label} ${lines}-line height ${b.y2 - b.y1}`);
    }
  });
}

test("6-line TAB uses the staff-centre time-signature rule", () => {
  const { layout, symbols } = timeSymbols(makeTime(12, 8), { lines: 6, display: "tab", clef: makeClef("TAB") });
  const staff = layout.staves[0];
  const center = staff.y + ((staff.lines - 1) * staff.lineSpacing) / 2;
  const b = symbols.map(visualBox);
  assert.ok(Math.abs((Math.min(...b.map((box) => box.y1)) + Math.max(...b.map((box) => box.y2))) / 2 - center) <= EPSILON);
  const rows = numericRows(symbols);
  assert.ok(Math.max(...rows[0].map((symbol) => visualBox(symbol).y2)) <= Math.min(...rows[1].map((symbol) => visualBox(symbol).y1)) + EPSILON);
});

test("percussion clef keeps the same time-signature geometry", () => {
  const { layout, symbols } = timeSymbols(makeTime(4, 4), { clef: makeClef("percussion") });
  const staff = layout.staves[0];
  const center = staff.y + ((staff.lines - 1) * staff.lineSpacing) / 2;
  const boxes = symbols.map(visualBox);
  assert.ok(Math.abs((Math.min(...boxes.map((b) => b.y1)) + Math.max(...boxes.map((b) => b.y2))) / 2 - center) <= EPSILON);
});
