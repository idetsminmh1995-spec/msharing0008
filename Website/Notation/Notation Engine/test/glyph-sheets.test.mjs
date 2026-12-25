import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary } from "../dist/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const report = JSON.parse(readFileSync(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url), "utf8"));
const bravura = JSON.parse(readFileSync(new URL("../third_party/bravura/Bravura.json", import.meta.url), "utf8"));
const library = createGlyphLibrary(readFileSync(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));

const FAMILIES = [
  "clefs", "time-signatures", "key-signatures", "rests", "noteheads", "accidentals",
  "flags", "stems-and-dots", "articulations", "ornaments", "fermatas-breaths", "dynamics",
  "repeats-navigation", "ottava-lines", "arpeggio-pedal", "tuplets", "ties-and-slurs",
  "beams", "hairpins", "lyrics", "chord-symbols", "percussion", "tab-techniques", "guitar-techniques",
];

function close(actual, expected, label) {
  assert.ok(Number.isFinite(actual), `${label}: ${actual} is not finite`);
  assert.ok(Math.abs(actual - expected) <= 1e-6, `${label}: ${actual} != ${expected}`);
}

test("every declared glyph family has a human-reviewable sheet", () => {
  const ids = report.families.map((family) => family.id);
  for (const id of FAMILIES) assert.ok(ids.includes(id), `missing glyph sheet for ${id}`);
  assert.equal(report.families.length, FAMILIES.length);
  for (const family of report.families) {
    const svg = readFileSync(new URL(`./fixtures/glyph-sheets/${family.id}.svg`, import.meta.url), "utf8");
    assert.match(svg, /^<svg[^>]+viewBox="0 0 [0-9.]+ [0-9.]+"/, `${family.id} has no viewBox`);
    assert.ok(family.entries.length > 0, `${family.id} has no glyph entries`);
  }
});

test("every sheet entry names a real glyph and the library metadata matches Bravura.json", () => {
  for (const family of report.families) {
    for (const entry of family.entries) {
      const referenceName = entry.borrowedFrom ?? entry.glyph;
      const bBox = bravura.glyphBBoxes[referenceName];
      const advanceWidth = bravura.glyphAdvanceWidths[entry.glyph];
      assert.ok(bBox !== undefined, `${family.id}: ${entry.glyph} has no Bravura bBox`);
      assert.ok(advanceWidth !== undefined, `${family.id}: ${entry.glyph} has no Bravura advance width`);
      assert.ok(Number.isFinite(entry.x) && Number.isFinite(entry.y), `${family.id}: ${entry.glyph} has no x/y`);
      assert.ok(entry.scale > 0, `${family.id}: ${entry.glyph} has a non-positive scale`);
      if (entry.zeroInk !== true) {
        const glyph = library.glyph(entry.glyph);
        assert.deepEqual(glyph.bBox, bBox, `${family.id}: ${entry.glyph} bBox differs from Bravura.json`);
        assert.equal(glyph.advanceWidth, advanceWidth, `${family.id}: ${entry.glyph} advance differs from Bravura.json`);
        assert.deepEqual(glyph.anchors, bravura.glyphsWithAnchors[entry.glyph] ?? {}, `${family.id}: ${entry.glyph} anchors differ from Bravura.json`);
      }
    }
  }
});

test("direct sheets carry glyph name, x, y and scale as data, not pixels", () => {
  for (const family of report.families.filter((candidate) => candidate.kind === "direct")) {
    const svg = readFileSync(new URL(`./fixtures/glyph-sheets/${family.id}.svg`, import.meta.url), "utf8");
    for (const entry of family.entries) {
      const pattern = new RegExp(`<g data-glyph="${entry.glyph.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}" data-x="([0-9.]+)" data-y="([0-9.]+)" data-scale="([0-9.]+)"`, "g");
      const matches = [...svg.matchAll(pattern)];
      assert.ok(matches.length > 0, `${family.id}: ${entry.glyph} is not annotated in the SVG`);
      const match = matches.find((candidate) => Math.abs(Number(candidate[1]) - entry.x) <= 1e-6 && Math.abs(Number(candidate[2]) - entry.y) <= 1e-6 && Math.abs(Number(candidate[3]) - entry.scale) <= 1e-6);
      assert.ok(match, `${family.id}: ${entry.glyph} at ${entry.x},${entry.y} scale ${entry.scale} is not annotated in the SVG`);
      close(Number(match[1]), entry.x, `${family.id}: ${entry.glyph} x`);
      close(Number(match[2]), entry.y, `${family.id}: ${entry.glyph} y`);
      close(Number(match[3]), entry.scale, `${family.id}: ${entry.glyph} scale`);
    }
  }
});

test("each score sheet contains the feature it exists to review", () => {
  const expected = {
    "ties-and-slurs": { ties: 1, slurs: 1 },
    beams: { beams: 1 },
    hairpins: { hairpins: 1 },
    lyrics: { lyrics: 1 },
    "chord-symbols": { chordSymbols: 1 },
    percussion: { events: 1 },
    "tab-techniques": { events: 1 },
  };
  for (const [id, minimums] of Object.entries(expected)) {
    const family = report.families.find((candidate) => candidate.id === id);
    assert.ok(family?.features, `${id} has no feature counts`);
    for (const [feature, minimum] of Object.entries(minimums)) assert.ok(family.features[feature] >= minimum, `${id}: ${feature} is ${family.features[feature]}, expected at least ${minimum}`);
  }
});

test("score sheets actually contain every glyph path they report", () => {
  for (const family of report.families.filter((candidate) => candidate.kind === "score")) {
    const svg = readFileSync(new URL(`./fixtures/glyph-sheets/${family.id}.svg`, import.meta.url), "utf8");
    const page = family.page ?? 0;
    for (const entry of new Map(family.entries.filter((candidate) => candidate.pageIndex === page).map((candidate) => [candidate.glyph, candidate])).values()) {
      if (!library.hasGlyphOutline(entry.glyph)) continue;
      assert.ok(svg.includes(library.glyph(entry.glyph).path), `${family.id}: ${entry.glyph} path is missing from the SVG`);
    }
  }
});

test("stem anchors, cut-outs and dot metrics match the Bravura reference", () => {
  for (const name of ["noteheadBlack", "noteheadHalf"]) {
    const anchors = bravura.glyphsWithAnchors[name];
    assert.ok(anchors.stemUpSE !== undefined, `${name} has no stemUpSE anchor`);
    assert.ok(anchors.stemDownNW !== undefined, `${name} has no stemDownNW anchor`);
    assert.deepEqual(library.glyph(name).anchors, anchors, `${name} anchors differ from Bravura.json`);
  }
  for (const name of ["noteheadBlack", "noteheadHalf", "noteheadWhole", "accidentalSharp"]) {
    const anchors = bravura.glyphsWithAnchors[name];
    assert.ok(Object.keys(anchors).some((key) => key.startsWith("cutOut")), `${name} has no cutOut anchor`);
  }
  const dot = bravura.glyphBBoxes.augmentationDot;
  assert.deepEqual(dot, { bBoxNE: [0.4, 0.2], bBoxSW: [0, -0.2] });
  assert.equal(bravura.glyphAdvanceWidths.augmentationDot, 0.4);
  assert.deepEqual(library.glyph("augmentationDot").bBox, dot);
});
