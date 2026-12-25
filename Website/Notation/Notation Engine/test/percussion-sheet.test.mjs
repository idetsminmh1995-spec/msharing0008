import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore } from "../dist/index.js";
import { percussionReviewScore } from "./percussion-fixture.mjs";

const report = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url)), "utf8"));
const sheet = readFileSync(fileURLToPath(new URL("./fixtures/glyph-sheets/percussion.svg", import.meta.url)), "utf8");

test("the percussion sheet draws the current open hi-hat marker, not the retired full-size one", () => {
  const family = report.families.find((candidate) => candidate.id === "percussion");
  assert.ok(family, "percussion sheet is missing");
  const open = family.entries.filter((entry) => entry.glyph === "pictOpen");
  assert.ok(open.length >= 4, `open hi-hat marker is missing: ${open.length}`);
  for (const entry of open) assert.equal(entry.scale, 0.35, "open hi-hat marker must be the small SMuFL marker");
  assert.ok(!family.entries.some((entry) => entry.glyph === "brassMuteOpen"), "the retired brassMuteOpen marker is still on the sheet");
  assert.ok(sheet.includes('data-glyph="pictOpen"'), "the sheet SVG has no open hi-hat marker");
});

test("the percussion sheet covers GM 35-87 and every x-head duration", () => {
  const score = percussionReviewScore();
  const measures = score.parts[0].staves[0].measures;
  assert.equal(measures.length, 60);
  const keys = measures.slice(0, 53).map((measure) => Number(measure.number));
  assert.deepEqual(keys, Array.from({ length: 53 }, (_, index) => 35 + index));
  const family = report.families.find((candidate) => candidate.id === "percussion");
  for (const glyph of ["noteheadXWhole", "noteheadXHalf", "noteheadXBlack"]) {
    assert.ok(family.entries.some((entry) => entry.glyph === glyph), `${glyph} is missing from the percussion sheet`);
  }
  const layout = layoutScore(score, { layoutMode: "page", maxMeasuresPerSystem: 9, maxSystemsPerPage: 8 });
  const open = layout.marks.filter((mark) => mark.glyphName === "pictOpen");
  assert.ok(open.length >= 4, "no open hi-hat event carries a marker");
  assert.ok(open.every((mark) => mark.glyphScale === 0.35 && mark.placement === "above"), "open hi-hat markers must be small and above the head");
});
