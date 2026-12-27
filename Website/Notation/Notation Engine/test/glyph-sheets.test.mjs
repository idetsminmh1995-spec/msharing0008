import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary } from "../dist/index.js";
import { buildGlyphSheets } from "../scripts/glyph-sheets.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const report = JSON.parse(readFileSync(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url), "utf8"));
const bravura = JSON.parse(readFileSync(new URL("../third_party/bravura/Bravura.json", import.meta.url), "utf8"));
const library = createGlyphLibrary(readFileSync(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));

const FAMILIES = [
  "clefs", "time-signatures", "key-signatures", "rests", "noteheads", "accidentals",
  "flags", "stems-and-dots", "articulations", "ornaments", "fermatas-breaths", "dynamics",
  "repeats-navigation", "ottava-lines", "arpeggio-pedal", "tuplets", "ties-and-slurs",
  "beams", "hairpins", "lyrics", "chord-symbols", "percussion", "tab-techniques", "guitar-techniques",
  "guitar-technique-marks", "guitar-chord-diagrams",
];

function close(actual, expected, label) {
  assert.ok(Number.isFinite(actual), `${label}: ${actual} is not finite`);
  assert.ok(Math.abs(actual - expected) <= 1e-6, `${label}: ${actual} != ${expected}`);
}

test("the fixture directory holds exactly 26 sheets and one report", () => {
  const files = readdirSync(new URL("./fixtures/glyph-sheets/", import.meta.url));
  assert.equal(FAMILIES.length, 26);
  assert.equal(files.filter((file) => file.endsWith(".svg")).length, 26);
  assert.ok(files.includes("glyph-sheets.json"));
  assert.equal(buildGlyphSheets({ write: false }).sheets.size, 26);
});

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
      if (entry.reference?.source === "none") {
        assert.ok(typeof entry.diagnostic === "string" && entry.diagnostic.length > 0, `${family.id}: ${entry.glyph} falls back without a diagnostic`);
        continue;
      }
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

const TAB_SHEETS = new Set(["clefs", "beams", "tab-techniques", "guitar-techniques", "guitar-technique-marks"]);

test("every sheet regenerates in memory and byte-matches its committed fixture", () => {
  const { sheets, json } = buildGlyphSheets({ write: false });
  assert.equal(sheets.size, FAMILIES.length);
  for (const family of report.families) {
    const expected = sheets.get(family.id);
    assert.ok(expected !== undefined, `${family.id} has no generated sheet`);
    assert.equal(readFileSync(new URL(`./fixtures/glyph-sheets/${family.id}.svg`, import.meta.url), "utf8"), expected, `${family.id}.svg is stale; run npm run glyph:sheets`);
  }
  assert.equal(readFileSync(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url), "utf8"), json, "glyph-sheets.json is stale; run npm run glyph:sheets");
});

test("every sheet item sits on a five-line staff or a six-line TAB staff and has a measured caption", () => {
  for (const family of report.families) {
    const svg = readFileSync(new URL(`./fixtures/glyph-sheets/${family.id}.svg`, import.meta.url), "utf8");
    const seen = new Set();
    for (const entry of family.entries) {
      const key = `${entry.glyph}|${entry.x.toFixed(3)}|${entry.y.toFixed(3)}|${entry.scale.toFixed(3)}`;
      const unique = !seen.has(key);
      seen.add(key);
      assert.ok(entry.staffBox !== undefined, `${family.id}: ${entry.glyph} has no staff box`);
      const lines = Math.round(entry.staffBox.height) + 1;
      assert.ok(lines === 5 || (TAB_SHEETS.has(family.id) && lines === 6), `${family.id}: ${entry.glyph} sits on ${lines} staff lines`);
      assert.ok(Number.isFinite(entry.expectedOffset) && Number.isFinite(entry.observedOffset), `${family.id}: ${entry.glyph} has no expected/observed offset`);
      assert.ok(Math.abs(entry.observedOffset - entry.expectedOffset) <= 1e-6, `${family.id}: ${entry.glyph} observed ${entry.observedOffset} != expected ${entry.expectedOffset}`);
      const onSheet = family.page === undefined || entry.pageIndex === family.page || (family.pages?.length ?? 1) > 1;
      if (unique && onSheet) assert.ok(entry.captionBox !== undefined, `${family.id}: ${entry.glyph} has no caption`);
    }
    for (const caption of family.captions) {
      const id = caption.captionId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const group = svg.match(new RegExp(`<g data-caption="${id}"[\\s\\S]*?</g>`));
      assert.ok(group !== null, `${family.id}: ${caption.glyph} caption ${caption.captionId} is missing`);
      assert.match(group[0], /SMuFL:/, `${family.id}: ${caption.glyph} caption has no SMuFL name`);
      assert.match(group[0], /expected:/, `${family.id}: ${caption.glyph} caption has no expected position`);
      assert.match(group[0], /offset: expected [-0-9.]+; observed [-0-9.]+/, `${family.id}: ${caption.glyph} caption has no measured offset`);
    }
  }
});

test("the guitar review sheets cover every requested technique and chord diagram", () => {
  const marks = report.families.find((family) => family.id === "guitar-technique-marks");
  const chords = report.families.find((family) => family.id === "guitar-chord-diagrams");
  assert.ok(marks !== undefined && chords !== undefined);
  const techniques = new Set(marks.entries.map((entry) => entry.technique));
  for (const kind of ["bend", "slide", "hammer-on", "pull-off", "harmonic", "palm-mute", "vibrato", "let-ring"]) {
    assert.ok(techniques.has(kind), `guitar technique sheet is missing ${kind}`);
  }
  for (const entry of marks.entries) {
    if (entry.reference.source === "none") {
      assert.ok(typeof entry.diagnostic === "string" && entry.diagnostic.length > 0, `${entry.technique} falls back without a diagnostic`);
      continue;
    }
    const referenceName = entry.borrowedFrom ?? entry.glyph;
    assert.deepEqual(entry.reference.bBoxNE, bravura.glyphBBoxes[referenceName].bBoxNE, `${entry.glyph} bBox NE differs from Bravura.json`);
    assert.deepEqual(entry.reference.bBoxSW, bravura.glyphBBoxes[referenceName].bBoxSW, `${entry.glyph} bBox SW differs from Bravura.json`);
    assert.deepEqual(entry.reference.anchors, bravura.glyphsWithAnchors[referenceName] ?? {}, `${entry.glyph} anchors differ from Bravura.json`);
    assert.equal(entry.reference.advanceWidth, bravura.glyphAdvanceWidths[referenceName], `${entry.glyph} advance differs from Bravura.json`);
  }
  assert.deepEqual(new Set(chords.entries.map((entry) => entry.value)), new Set(["C", "G", "D", "F", "Bm"]));
  for (const entry of chords.entries) {
    assert.equal(entry.reference.source, "none", `${entry.value} claims a Bravura glyph it does not have`);
    assert.equal(entry.diagnostic, "CHORD_DIAGRAM_CUSTOM_GRID", `${entry.value} has no custom-grid diagnostic`);
  }
  assert.ok(!marks.diagnostics.some((diagnostic) => diagnostic.code === "MISSING_GLYPH"), "a guitar review glyph fell back to the missing-glyph box");
  assert.ok(marks.diagnostics.some((diagnostic) => diagnostic.code === "GUITAR_TECHNIQUE_CUSTOM_PATH"));
  assert.ok(marks.diagnostics.some((diagnostic) => diagnostic.code === "GUITAR_TECHNIQUE_CUSTOM_SPAN"));
  assert.ok(chords.diagnostics.some((diagnostic) => diagnostic.code === "CHORD_DIAGRAM_CUSTOM_GRID"));
});
