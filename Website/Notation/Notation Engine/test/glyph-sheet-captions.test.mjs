import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const report = JSON.parse(readFileSync(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url), "utf8"));
const bravura = JSON.parse(readFileSync(new URL("../third_party/bravura/Bravura.json", import.meta.url), "utf8"));
const TOLERANCE = 0.02;

const CAPTION = /<g data-caption="([^"]*)" data-glyph="([^"]*)" data-x="([^"]*)" data-y="([^"]*)" data-scale="([^"]*)" data-internal="([^"]*)" data-position="([^"]*)" data-reference-advance="([^"]*)" data-reference-bbox-ne="([^"]*)" data-reference-bbox-sw="([^"]*)"[^>]*>/g;

function close(actual, expected, label) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= TOLERANCE, `${label}: ${actual} != ${expected} (±${TOLERANCE})`);
}

function referenceName(entry) {
  return entry.borrowedFrom ?? entry.glyph;
}

function sameEntry(entry, caption) {
  return entry.glyph === caption.glyph
    && Math.abs(entry.x - caption.x) <= TOLERANCE
    && Math.abs(entry.y - caption.y) <= TOLERANCE
    && Math.abs(entry.scale - caption.scale) <= TOLERANCE;
}

test("every sheet caption names its glyph, position and Bravura reference", () => {
  for (const family of report.families) {
    const svg = readFileSync(new URL(`./fixtures/glyph-sheets/${family.id}.svg`, import.meta.url), "utf8");
    const captions = [...svg.matchAll(CAPTION)].map((match) => ({
      id: match[1],
      glyph: match[2],
      x: Number(match[3]),
      y: Number(match[4]),
      scale: Number(match[5]),
      internal: match[6],
      position: match[7],
      advance: Number(match[8]),
      bBoxNE: match[9].split(",").map(Number),
      bBoxSW: match[10].split(",").map(Number),
    }));
    assert.ok(captions.length > 0, `${family.id} has no captions`);
    assert.equal(captions.length, family.captions.length, `${family.id} caption count differs from the report`);
    for (const caption of captions) {
      const stored = family.captions.find((candidate) => candidate.captionId === caption.id);
      assert.ok(stored, `${family.id} caption ${caption.id} is not in the report`);
      assert.equal(caption.glyph, stored.glyph, `${family.id} ${caption.id} glyph`);
      assert.equal(caption.internal, stored.internal, `${family.id} ${caption.id} internal name`);
      assert.equal(caption.position, stored.position, `${family.id} ${caption.id} expected position`);
      close(caption.x, stored.x, `${family.id} ${caption.id} x`);
      close(caption.y, stored.y, `${family.id} ${caption.id} y`);
      close(caption.scale, stored.scale, `${family.id} ${caption.id} scale`);
      if (stored.reference?.source === "none") {
        assert.ok(typeof stored.diagnostic === "string" && stored.diagnostic.length > 0, `${family.id} ${caption.id} falls back without a diagnostic`);
        close(caption.advance, 0, `${family.id} ${caption.id} advance`);
        close(caption.bBoxNE[0], 0, `${family.id} ${caption.id} bBoxNE[0]`);
        close(caption.bBoxNE[1], 0, `${family.id} ${caption.id} bBoxNE[1]`);
        close(caption.bBoxSW[0], 0, `${family.id} ${caption.id} bBoxSW[0]`);
        close(caption.bBoxSW[1], 0, `${family.id} ${caption.id} bBoxSW[1]`);
        continue;
      }
      const name = referenceName(stored);
      const bBox = bravura.glyphBBoxes[name];
      const advance = bravura.glyphAdvanceWidths[name];
      assert.ok(bBox !== undefined && advance !== undefined, `${family.id} ${caption.id} has no Bravura reference`);
      close(caption.advance, advance, `${family.id} ${caption.id} advance`);
      close(caption.bBoxNE[0], bBox.bBoxNE[0], `${family.id} ${caption.id} bBoxNE[0]`);
      close(caption.bBoxNE[1], bBox.bBoxNE[1], `${family.id} ${caption.id} bBoxNE[1]`);
      close(caption.bBoxSW[0], bBox.bBoxSW[0], `${family.id} ${caption.id} bBoxSW[0]`);
      close(caption.bBoxSW[1], bBox.bBoxSW[1], `${family.id} ${caption.id} bBoxSW[1]`);
    }
  }
});

test("every glyph drawn on a sheet has a matching caption", () => {
  for (const family of report.families) {
    const page = family.page ?? 0;
    const expected = family.kind === "direct" ? family.entries : family.entries.filter((entry) => entry.pageIndex === page);
    for (const entry of expected) {
      assert.ok(family.captions.some((caption) => sameEntry(entry, caption)), `${family.id}: ${entry.glyph} at ${entry.x},${entry.y} has no caption`);
    }
  }
});

test("an ornament is one glyph at one anchor, and a trill's wavy line is not a second glyph", () => {
  const family = report.families.find((candidate) => candidate.id === "ornaments");
  assert.ok(family);
  const svg = readFileSync(new URL("./fixtures/glyph-sheets/ornaments.svg", import.meta.url), "utf8");
  const glyphs = [...svg.matchAll(/<g data-glyph="([^"]*)" data-x="([^"]*)" data-y="([^"]*)" data-scale="([^"]*)"/g)].map((match) => ({ glyph: match[1], x: Number(match[2]), y: Number(match[3]), scale: Number(match[4]) }));
  for (const caption of family.captions) {
    const matches = glyphs.filter((glyph) => glyph.glyph === caption.glyph && Math.abs(glyph.x - caption.x) <= TOLERANCE && Math.abs(glyph.y - caption.y) <= TOLERANCE && Math.abs(glyph.scale - caption.scale) <= TOLERANCE);
    assert.equal(matches.length, 1, `${caption.glyph} at ${caption.x},${caption.y} must have exactly one glyph element, found ${matches.length}`);
  }
  const anchors = new Set();
  for (const caption of family.captions) {
    const key = `${caption.x.toFixed(2)}|${caption.y.toFixed(2)}`;
    assert.ok(!anchors.has(key), `two ornament glyphs share the anchor ${key}`);
    anchors.add(key);
  }
});

test("a rest caption's stated line matches the y it is drawn at", () => {
  const family = report.families.find((candidate) => candidate.id === "rests");
  assert.ok(family);
  const svg = readFileSync(new URL("./fixtures/glyph-sheets/rests.svg", import.meta.url), "utf8");
  const staffLines = [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#000" stroke-width="0.08"\/>/g)]
    .map((match) => ({ x1: Number(match[1]), y1: Number(match[2]), x2: Number(match[3]) }));
  for (const caption of family.captions) {
    const local = staffLines.filter((line) => line.x1 <= caption.x && caption.x <= line.x2);
    const nearest = local.reduce((best, line) => Math.abs(line.y1 - caption.y) < Math.abs(best.y1 - caption.y) ? line : best, local[0]);
    const staff = local.filter((line) => Math.abs(line.y1 - nearest.y1) <= 5);
    assert.ok(staff.length >= 5, `${caption.id} has no five-line staff behind it`);
    const staffTop = Math.min(...staff.map((line) => line.y1));
    const expected = /line 4/.test(caption.position) ? staffTop + Math.max(0, staff.length - 4) : staffTop + 2;
    close(caption.y, expected, `${caption.id} ${caption.position}`);
  }
});
