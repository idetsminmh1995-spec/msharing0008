import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const report = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url)), "utf8"));
const TOLERANCE = 0.02;
const STAFF_MARGIN = 12;

function overlap(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

test("every sheet item has a finite box inside its viewBox, staff box and caption clearance", () => {
  const counts = [];
  for (const family of report.families) {
    const svg = readFileSync(fileURLToPath(new URL(`./fixtures/glyph-sheets/${family.id}.svg`, import.meta.url)), "utf8");
    const match = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
    assert.ok(match, `${family.id} has no viewBox`);
    const width = Number(match[1]);
    const height = Number(match[2]);
    const entries = family.entries.filter((entry) => family.pages === undefined || family.pages.includes(entry.pageIndex ?? 0));
    assert.ok(entries.length > 0, `${family.id} has no rendered entries`);
    let offsetChecks = 0;
    for (const entry of entries) {
      const box = entry.glyphBox;
      assert.ok(box !== undefined, `${family.id} ${entry.glyph} has no glyph box`);
      for (const [name, value] of Object.entries(box)) assert.ok(Number.isFinite(value), `${family.id} ${entry.glyph} ${name} is not finite`);
      assert.ok(box.left >= -TOLERANCE && box.right <= width + TOLERANCE && box.top >= -TOLERANCE && box.bottom <= height + TOLERANCE, `${family.id} ${entry.glyph} bbox ${JSON.stringify(box)} leaves the ${width}x${height} viewBox`);
      if (entry.staffBox !== undefined) {
        const staff = entry.staffBox;
        assert.ok(box.left >= staff.x - STAFF_MARGIN && box.right <= staff.x + staff.width + STAFF_MARGIN, `${family.id} ${entry.glyph} is outside its staff horizontally`);
        assert.ok(box.top >= staff.top - STAFF_MARGIN && box.bottom <= staff.top + staff.height + STAFF_MARGIN, `${family.id} ${entry.glyph} is outside its staff vertically`);
      }
      if (entry.captionBox !== undefined) assert.ok(!overlap(box, entry.captionBox), `${family.id} ${entry.glyph} overlaps its caption`);
      if (entry.expectedOffset !== undefined) {
        assert.ok(Number.isFinite(entry.observedOffset), `${family.id} ${entry.glyph} has no observed offset`);
        assert.ok(Math.abs(entry.observedOffset - entry.expectedOffset) <= TOLERANCE, `${family.id} ${entry.glyph}: observed ${entry.observedOffset} vs expected ${entry.expectedOffset}`);
        offsetChecks += 1;
      }
    }
    counts.push({ id: family.id, items: entries.length, offsetChecks });
  }
  assert.equal(counts.length, report.families.length);
  assert.ok(counts.some((count) => count.offsetChecks > 0), "no sheet has a numeric offset check");
});
