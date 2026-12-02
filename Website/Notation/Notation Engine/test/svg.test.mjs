import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  GLYPH_CATALOG_VERSION,
  engraveScore,
  glyphCatalog,
  glyphDefinition,
  renderScoreSvg,
  validateScore,
} from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);

async function fixture() {
  return JSON.parse(await readFile(fixturePath, "utf8"));
}

test("catalogs every Phase 5 fixture glyph with owned provenance and positive metrics", () => {
  assert.equal(GLYPH_CATALOG_VERSION, "phase-5-v1");
  const catalog = glyphCatalog();
  const expected = [
    "notehead-filled", "notehead-open", "notehead-whole", "rest-quarter",
    "accidental-sharp", "dot", "flag", "beam", "stem", "tie", "slur",
    "staff-line", "text-fallback",
  ];
  for (const id of expected) {
    const glyph = glyphDefinition(id);
    assert.equal(glyph.provenance, "m-sharing-original");
    assert.ok(glyph.metrics.width > 0);
    assert.ok(glyph.metrics.height > 0);
    assert.ok(glyph.metrics.advance > 0);
    assert.ok(catalog.some((item) => item.id === id));
  }
});

test("renders the owned geometry fixture as deterministic, source-linked SVG", async () => {
  const document = await fixture();
  assert.deepEqual(validateScore(document), []);
  const geometryResult = engraveScore(document);
  assert.deepEqual(geometryResult.diagnostics, []);
  const first = renderScoreSvg(geometryResult.geometry, { title: document.title, description: "Phase 5 owned SVG fixture" });
  const second = renderScoreSvg(geometryResult.geometry, { title: document.title, description: "Phase 5 owned SVG fixture" });
  assert.deepEqual(first, second);
  assert.deepEqual(first.diagnostics, []);
  assert.match(first.svg, /^<svg /);
  assert.match(first.svg, /data-renderer="m-sharing-notation-svg"/);
  assert.match(first.svg, /data-glyph-catalog="phase-5-v1"/);
  assert.match(first.svg, /id="msharing-notehead-filled-note-1-pitch-0"/);
  assert.match(first.svg, /data-source-id="note-1"/);
  assert.match(first.svg, /data-event-id="note-1"/);
  assert.match(first.svg, /data-kind="direction"/);
  assert.match(first.svg, /data-kind="lyric"/);
  assert.match(first.svg, /data-kind="articulation"[^>]+aria-label="staccato"/);
  assert.match(first.svg, /data-glyph-id="tie"/);
  assert.match(first.svg, /aria-label="Measure measure-1"/);
  assert.doesNotMatch(first.svg, /undefined|null/);
});

test("uses an explicit fallback diagnostic for an accidental without an owned glyph", () => {
  const item = {
    kind: "score-geometry",
    bounds: { x: 0, y: 0, width: 20, height: 20 },
    staves: [{
      staffId: "staff-1",
      bounds: { x: 0, y: 0, width: 20, height: 20 },
      measures: [{
        kind: "measure",
        sourceId: "measure-1",
        bounds: { x: 0, y: 0, width: 20, height: 20 },
        staff: { kind: "staff", sourceId: "measure-1", bounds: { x: 0, y: 0, width: 20, height: 20 }, lineY: [0, 5, 10, 15, 20], top: 0, bottom: 20 },
        voices: [{ voiceId: "voice-1", anchors: [], noteheads: [], stems: [], rests: [], accidentals: [{ kind: "accidental", sourceId: "note-1", eventId: "note-1", pitchIndex: 0, alter: 3, center: { x: 5, y: 10 }, bounds: { x: 0, y: 5, width: 4, height: 10 } }], dots: [], flags: [], beams: [] }],
        ties: [],
        slurs: [],
        marks: [],
      }],
    }],
  };
  const result = renderScoreSvg(item);
  assert.deepEqual(result.diagnostics.map(({ code }) => code), ["SVG_MISSING_GLYPH"]);
  assert.match(result.svg, /data-glyph-id="text-fallback"/);
  assert.match(result.svg, />\?<\/text>/);
});
