import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const report = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url)), "utf8"));
const glyphReview = readFileSync(fileURLToPath(new URL("../../Notation Doc/GLYPH_VISUAL_REVIEW.md", import.meta.url)), "utf8");
const layoutReview = readFileSync(fileURLToPath(new URL("../../Notation Doc/LAYOUT_VISUAL_REVIEW.md", import.meta.url)), "utf8");
const oracleFindings = readFileSync(fileURLToPath(new URL("../../Notation Doc/ORACLE_FINDINGS.md", import.meta.url)), "utf8");

test("every glyph family has a reviewed row with a verdict", () => {
  for (const family of report.families) {
    assert.ok(glyphReview.includes(`\`${family.id}.svg\``), `${family.id} has no row in GLYPH_VISUAL_REVIEW.md`);
    const row = glyphReview.split("\n").find((line) => line.startsWith(`| ${family.id} |`));
    assert.ok(row !== undefined, `${family.id} has no table row`);
    assert.match(row, /\| (pass|fixed|cannot verify)[^|]*\|$/, `${family.id} row has no verdict`);
  }
});

test("the oracle visual section states the corrected fix date", () => {
  assert.ok(oracleFindings.includes("Both fixes landed on 2026-12-23"));
  assert.ok(oracleFindings.includes("only the fix date was missing"));
});

test("every layout family is named in the layout review", () => {
  for (const family of ["Staff and ledger", "Stems", "Beams", "Clefs", "Accidentals", "Dynamics", "Ties and slurs", "Hairpins", "Lyrics", "Chord symbols", "Percussion", "TAB techniques"]) {
    assert.ok(layoutReview.includes(`| ${family} |`), `${family} has no row in LAYOUT_VISUAL_REVIEW.md`);
  }
});
