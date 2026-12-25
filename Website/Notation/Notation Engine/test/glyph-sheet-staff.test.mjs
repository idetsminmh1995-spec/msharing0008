import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const report = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url)), "utf8"));

test("every direct-sheet item is drawn on a staff that spans its cell, with the caption below the ink", () => {
  for (const family of report.families.filter((candidate) => candidate.kind === "direct")) {
    for (const entry of family.entries) {
      assert.ok(entry.staffBox !== undefined, `${family.id} ${entry.glyph} has no staff`);
      assert.ok(entry.staffBox.width >= 20, `${family.id} ${entry.glyph} staff is only ${entry.staffBox.width} wide`);
      assert.ok(entry.glyphBox.left >= entry.staffBox.x - 0.01 && entry.glyphBox.right <= entry.staffBox.x + entry.staffBox.width + 0.01, `${family.id} ${entry.glyph} is not on its staff`);
      assert.ok(entry.captionBox !== undefined, `${family.id} ${entry.glyph} has no caption box`);
      assert.ok(entry.captionBox.top >= entry.glyphBox.bottom - 0.01, `${family.id} ${entry.glyph} caption overlaps the glyph`);
    }
  }
});
