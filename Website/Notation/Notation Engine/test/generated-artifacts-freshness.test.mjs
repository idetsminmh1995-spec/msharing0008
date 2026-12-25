import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildGlyphSheets } from "../scripts/glyph-sheets.mjs";
import { buildCoverageSheets } from "../scripts/coverage-sheets.mjs";
import { buildPercussionSnapshot } from "../scripts/percussion-snapshot.mjs";
import { buildGlyphVisualReview } from "../scripts/glyph-visual-review.mjs";
import { buildPercussionReview } from "../scripts/percussion-review.mjs";
import { buildPublicSurface } from "../scripts/public-surface.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { sheets, report, json } = buildGlyphSheets({ write: false });

function committed(relative) {
  return readFileSync(`${root}${relative}`, "utf8");
}

test("every glyph sheet matches the current generator byte for byte", () => {
  for (const family of report.families) {
    const actual = committed(family.file);
    const expected = sheets.get(family.id);
    assert.ok(expected !== undefined, `${family.file} has no generated sheet`);
    assert.equal(actual, expected, `${family.file} is stale; run npm run glyph:sheets`);
  }
  assert.equal(committed("test/fixtures/glyph-sheets/glyph-sheets.json"), json, "glyph-sheets.json is stale; run npm run glyph:sheets");
});

test("every coverage sheet matches the current generator byte for byte", () => {
  for (const [file, expected] of buildCoverageSheets()) {
    assert.equal(committed(`test/fixtures/coverage-sheets/${file}`), expected, `test/fixtures/coverage-sheets/${file} is stale; run npm run coverage:sheets`);
  }
});

test("the percussion snapshot matches the current renderer byte for byte", () => {
  assert.equal(committed("test/fixtures/percussion-gm-35-81-and-groove.svg"), buildPercussionSnapshot(), "test/fixtures/percussion-gm-35-81-and-groove.svg is stale; run npm run percussion:snapshot");
});

test("every generated review document matches its generator", () => {
  assert.equal(committed("../Notation Doc/GLYPH_VISUAL_REVIEW.md"), buildGlyphVisualReview(), "GLYPH_VISUAL_REVIEW.md is stale; run npm run glyph:review");
  assert.equal(committed("../Notation Doc/PERCUSSION_SHEET_REVIEW.md"), buildPercussionReview(), "PERCUSSION_SHEET_REVIEW.md is stale; run npm run percussion:review");
  assert.equal(committed("../Notation Doc/PUBLIC_SURFACE.md"), buildPublicSurface(), "PUBLIC_SURFACE.md is stale; run npm run api:surface");
});
