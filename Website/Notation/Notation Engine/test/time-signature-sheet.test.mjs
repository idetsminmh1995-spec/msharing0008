import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration, fraction } from "../dist/index.js";

const report = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url)), "utf8"));
const family = report.families.find((candidate) => candidate.id === "time-signatures");

test("the time-signature sheet carries every digit, common, cut and the stacked examples", () => {
  const names = new Set(family.entries.map((entry) => entry.glyph));
  for (let digit = 0; digit <= 9; digit += 1) assert.ok(names.has(`timeSig${digit}`), `digit ${digit} is missing`);
  for (const name of ["timeSigCommon", "timeSigCutCommon", "timeSig3", "timeSig4", "timeSig6", "timeSig8", "timeSig1", "timeSig2", "timeSig5", "timeSig7"]) assert.ok(names.has(name), `${name} is missing`);
  for (const example of ["3/4", "6/8", "12/8", "5/4", "7/8", "2/2"]) assert.ok(family.entries.some((entry) => entry.position.startsWith(`${example} `)), `${example} is missing`);
});

test("the time-signature sheet puts every digit on line 3 and states the offset as a number", () => {
  for (const entry of family.entries.filter((candidate) => candidate.rowLabel === "Digits" || candidate.rowLabel === "Common")) {
    assert.equal(entry.expectedOffset, 2, `${entry.glyph} expected offset`);
    assert.equal(entry.observedOffset, 2, `${entry.glyph} observed offset`);
    assert.match(entry.position, /line 3/);
  }
});

test("the stacked examples use the layout's numerator/denominator rule", () => {
  const score = makeScore({
    id: "time-sheet", title: "time", instruments: [],
    parts: [makePart({ id: "p", name: "P", staves: [makeStaff({ id: "s", number: 1, measures: [makeMeasure({
      id: "m", number: "1", attributes: makeAttributes({ clef: makeClef("treble"), time: makeTime(3, 4) }),
      voices: [makeVoice({ id: "v", number: 1, events: [makeNote({ id: "n", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 5) })] })],
    })] })] })],
  });
  const layout = layoutScore(score);
  const staffTop = layout.staves[0].y;
  const symbols = layout.symbols.filter((symbol) => symbol.kind === "time").map((symbol) => symbol.y - staffTop);
  assert.equal(symbols.length, 2);
  const sheet = family.entries.filter((entry) => entry.position.startsWith("3/4 "));
  assert.equal(sheet.length, 2);
  assert.ok(Math.abs(sheet[0].observedOffset - symbols[0]) <= 0.02, "3/4 numerator differs from the layout");
  assert.ok(Math.abs(sheet[1].observedOffset - symbols[1]) <= 0.02, "3/4 denominator differs from the layout");
});
