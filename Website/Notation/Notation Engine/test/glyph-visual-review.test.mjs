import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const report = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url)), "utf8"));
const glyphReview = readFileSync(fileURLToPath(new URL("../../Notation Doc/GLYPH_VISUAL_REVIEW.md", import.meta.url)), "utf8");
const layoutReview = readFileSync(fileURLToPath(new URL("../../Notation Doc/LAYOUT_VISUAL_REVIEW.md", import.meta.url)), "utf8");

test("every glyph family is named in the visual review", () => {
  for (const family of report.families) {
    assert.ok(glyphReview.includes(`\`${family.id}.svg\``), `${family.id} has no row in GLYPH_VISUAL_REVIEW.md`);
  }
});

test("every layout family is named in the layout review", () => {
  for (const family of ["Staff and ledger", "Stems", "Beams", "Clefs", "Accidentals", "Dynamics", "Ties and slurs", "Hairpins", "Lyrics", "Chord symbols", "Percussion", "TAB techniques"]) {
    assert.ok(layoutReview.includes(`| ${family} |`), `${family} has no row in LAYOUT_VISUAL_REVIEW.md`);
  }
});
