import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary, fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const EPSILON = 1e-6;
const DIGIT_HEIGHT_TOLERANCE = 0.05;
const MIN_GAP = 0.15;

function tabScore(lines, numerator, denominator) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(numerator, denominator),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(numerator, denominator) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 4), string: 1, fret: 0 })] })],
  });
  return makeScore({ id: `tab-${lines}-${numerator}-${denominator}`, parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines, display: "tab", measures: [measure] })] })] });
}

function visualBox(symbol) {
  const b = bravura.glyphBBoxes[symbol.glyphName];
  const scale = symbol.scale ?? 1;
  return { left: symbol.x + b.bBoxSW[0] * scale, right: symbol.x + b.bBoxNE[0] * scale, top: symbol.y - b.bBoxNE[1] * scale, bottom: symbol.y - b.bBoxSW[1] * scale };
}

for (const lines of [4, 5, 6, 7]) {
  for (const [numerator, denominator] of [[4, 4], [12, 8], [3, 4]]) {
    test(`TAB ${lines}-string ${numerator}/${denominator} time digits are two spaces high, centred and separated`, () => {
      const layout = layoutScore(tabScore(lines, numerator, denominator));
      const staff = layout.staves[0];
      const center = staff.y + ((staff.lines - 1) * staff.lineSpacing) / 2;
      const times = layout.symbols.filter((symbol) => symbol.kind === "time");
      assert.ok(times.length >= 2, `only ${times.length} time glyphs`);
      const boxes = times.map(visualBox);
      const expectedDigitHeight = (staff.lines - 1) * staff.lineSpacing / 2 - MIN_GAP * staff.lineSpacing / 2;
      for (const box of boxes) {
        const height = box.bottom - box.top;
        assert.ok(Math.abs(height - expectedDigitHeight) <= DIGIT_HEIGHT_TOLERANCE, `digit height ${height} is not ${expectedDigitHeight} ± ${DIGIT_HEIGHT_TOLERANCE}`);
      }
      const rows = [...new Set(boxes.map((box) => Math.round((box.top + box.bottom) / 2 * 1e6) / 1e6))].sort((a, b) => a - b);
      assert.ok(rows.length >= 2, "time signature has no separate numerator/denominator rows");
      const topRow = boxes.filter((box) => Math.abs((box.top + box.bottom) / 2 - rows[0]) <= EPSILON);
      const bottomRow = boxes.filter((box) => Math.abs((box.top + box.bottom) / 2 - rows[rows.length - 1]) <= EPSILON);
      const topBottom = Math.max(...topRow.map((box) => box.bottom));
      const bottomTop = Math.min(...bottomRow.map((box) => box.top));
      assert.ok(bottomTop - topBottom >= MIN_GAP - EPSILON, `row gap ${bottomTop - topBottom} is below ${MIN_GAP}`);
      const pairTop = Math.min(...boxes.map((box) => box.top));
      const pairBottom = Math.max(...boxes.map((box) => box.bottom));
      assert.ok(Math.abs((pairTop + pairBottom) / 2 - center) <= EPSILON, `time pair is not centred on the staff (${(pairTop + pairBottom) / 2} vs ${center})`);
      if ([4, 5, 6].includes(lines)) {
        const staffTop = staff.y;
        const staffBottom = staff.y + (staff.lines - 1) * staff.lineSpacing;
        assert.ok(Math.abs(pairTop - staffTop) <= DIGIT_HEIGHT_TOLERANCE, `top digit does not start at the TAB top line (${pairTop} vs ${staffTop})`);
        assert.ok(Math.abs(pairBottom - staffBottom) <= DIGIT_HEIGHT_TOLERANCE, `bottom digit does not end at the TAB bottom line (${pairBottom} vs ${staffBottom})`);
      }
    });
  }
}
