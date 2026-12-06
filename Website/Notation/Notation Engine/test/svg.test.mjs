import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  BRAVURA_VERSION,
  SMUFL_FONT_NAME,
  accidentalGlyphName,
  articulationGlyphName,
  clefGlyphName,
  engraveScore,
  flagGlyphName,
  hasSmuflGlyph,
  noteheadGlyphName,
  renderScoreSvg,
  restGlyphName,
  smuflGlyphMetrics,
  timeSignatureDigitGlyphName,
  validateScore,
} from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);

async function fixture() {
  return JSON.parse(await readFile(fixturePath, "utf8"));
}

test("resolves every drawn glyph to a pinned SMuFL name and positive Bravura metrics", () => {
  assert.equal(SMUFL_FONT_NAME, "Bravura");
  assert.equal(BRAVURA_VERSION, 1.482);
  const expected = [
    "noteheadBlack", "noteheadHalf", "noteheadWhole", "noteheadXBlack", "noteheadDiamondBlack", "noteheadTriangleUpBlack", "noteheadSquareBlack",
    "graceNoteSlashStemUp", "restWhole", "restHalf", "restQuarter", "rest8th",
    "accidentalSharp", "accidentalFlat", "accidentalNatural", "accidentalDoubleSharp", "accidentalDoubleFlat", "augmentationDot",
    "gClef", "fClef", "cClef", "unpitchedPercussionClef1", "segno", "coda",
    "articStaccatoAbove", "articStaccatissimoAbove", "articAccentAbove", "articMarcatoAbove", "articTenutoAbove",
    "pluckedSnapPizzicatoAbove", "timeSig0", "timeSig4", "timeSig6", "timeSig8",
  ];
  for (const name of expected) {
    assert.ok(hasSmuflGlyph(name), `missing pinned SMuFL glyph: ${name}`);
    const metrics = smuflGlyphMetrics(name);
    assert.ok(metrics.width > 0);
    assert.ok(metrics.height > 0);
    assert.ok(metrics.advance > 0);
  }
});

test("every name produced by the engine glyph mappings exists in the pinned font", () => {
  const names = new Set();
  for (const shape of ["normal", "x", "diamond", "triangle", "square"]) {
    for (const filled of [true, false]) {
      for (const whole of [true, false]) names.add(noteheadGlyphName(shape, filled, whole));
    }
  }
  for (const value of [1, 0.5, 0.25, 0.125, 0.0625, 0.03125, 0.015625, 0.0078125]) names.add(restGlyphName(value));
  for (const alter of [-2, -1, 0, 1, 2]) names.add(accidentalGlyphName(alter));
  for (const sign of ["G", "F", "C", "percussion"]) names.add(clefGlyphName(sign));
  for (const value of ["staccato", "staccatissimo", "accent", "strong-accent", "marcato", "tenuto"]) {
    for (const placement of ["above", "below", undefined]) names.add(articulationGlyphName(value, placement));
  }
  for (let count = 1; count <= 6; count += 1) {
    for (const direction of ["up", "down"]) names.add(flagGlyphName(count, direction));
  }
  for (let digit = 0; digit <= 9; digit += 1) names.add(timeSignatureDigitGlyphName(digit));
  for (const name of names) assert.ok(hasSmuflGlyph(name), `mapping produced a missing glyph: ${name}`);
});

test("renders the owned geometry fixture as deterministic, source-linked SVG", async () => {
  const document = await fixture();
  assert.deepEqual(validateScore(document), []);
  const geometryResult = engraveScore(document);
  assert.deepEqual(geometryResult.diagnostics, []);
  const semanticHeaders = { ...document, parts: document.parts.map((part) => ({ ...part, staves: part.staves.map((staff) => ({ ...staff, measures: staff.measures.map((measure) => ({ ...measure, clef: { sign: "F", line: 4, octaveChange: -1 }, keySignature: { fifths: -2, mode: "major" }, meter: { beats: 6, beatUnit: 8 } })) })) })) };
  const first = renderScoreSvg(geometryResult.geometry, { title: document.title, description: "Phase 5 owned SVG fixture", document: semanticHeaders });
  const second = renderScoreSvg(geometryResult.geometry, { title: document.title, description: "Phase 5 owned SVG fixture", document: semanticHeaders });
  assert.deepEqual(first, second);
  assert.deepEqual(first.diagnostics, []);
  assert.match(first.svg, /^<svg /);
  assert.match(first.svg, /data-renderer="m-sharing-notation-svg"/);
  assert.match(first.svg, /data-glyph-font="Bravura"/);
  assert.match(first.svg, /id="msharing-noteheadBlack-note-1-pitch-0"/);
  assert.match(first.svg, /data-source-id="note-1"/);
  assert.match(first.svg, /data-event-id="note-1"/);
  assert.match(first.svg, /data-kind="direction"/);
  assert.match(first.svg, /data-kind="lyric"/);
  assert.match(first.svg, /data-kind="articulation"[^>]+aria-label="staccato"/);
  assert.match(first.svg, /data-primitive="tie"/);
  assert.match(first.svg, /data-glyph-id="fClef"/);
  assert.match(first.svg, /data-octave-change="-1"/);
  assert.match(first.svg, /data-glyph-id="accidentalFlat"/);
  assert.match(first.svg, /data-kind="time-signature"/);
  assert.match(first.svg, /aria-label="Measure measure-1"/);
  assert.doesNotMatch(first.svg, /undefined|null/);
  assertSvgBoundsEncloseAllMetadata(first.svg);
});

test("anchors the treble-clef spiral to its declared G line and renders its full height", async () => {
  const document = await fixture();
  const geometry = engraveScore(document).geometry;
  const { svg, diagnostics } = renderScoreSvg(geometry, { document });
  assert.deepEqual(diagnostics, []);

  const clef = svg.match(/<g[^>]*data-glyph-id="gClef"[^>]*>/)?.[0];
  assert.ok(clef);
  const referenceY = Number(clef.match(/data-reference-y="([^"]+)"/)?.[1]);
  const referenceLine = Number(clef.match(/data-clef-line="([^"]+)"/)?.[1]);
  const bounds = clef.match(/data-bounds="([^"]+)"/)?.[1].split(",").map(Number);
  assert.ok(bounds);
  const [, clefY, , clefHeight] = bounds;
  const staff = geometry.staves[0].measures[0].staff;
  const staffSpace = Math.abs(staff.lineY[1] - staff.lineY[0]);

  assert.equal(referenceLine, 2);
  assert.equal(referenceY, staff.lineY[1]);
  assert.ok(clefY < staff.lineY[0]);
  assert.ok(clefY + clefHeight > staff.lineY[4]);
  assert.equal(clefHeight, staffSpace * smuflGlyphMetrics("gClef").height);
  assertSvgBoundsEncloseAllMetadata(svg);
  const clefMarkup = svg.match(/<g[^>]*data-glyph-id="gClef"[^>]*>.*?<\/g>/)?.[0];
  assert.ok(clefMarkup);
  const path = clefMarkup.match(/<path d="([^"]+)"/)?.[1] ?? "";
  assert.ok((path.match(/\bC\b/g) ?? []).length >= 14, "the G clef includes a turned upper loop, G-line spiral, and lower curl");
  assert.match(clefMarkup, /fill="currentColor"/);
});

test("exposes an accessible name and stable staff/measure/voice reading order", async () => {
  const source = await fixture();
  const originalStaff = source.parts[0].staves[0];
  const secondMeasure = JSON.parse(JSON.stringify(originalStaff.measures[0]));
  secondMeasure.id = "measure-reading-order-2";
  for (const direction of secondMeasure.directions ?? []) direction.id = `second-${direction.id}`;
  for (const voice of secondMeasure.voices) {
    voice.id = `second-${voice.id}`;
    for (const event of voice.events) event.id = `second-${event.id}`;
  }
  const document = {
    ...source,
    parts: source.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({ ...staff, measures: [...staff.measures, secondMeasure] })),
    })),
  };
  const geometry = engraveScore(document).geometry;
  const options = { title: "Accessible score & study", description: "Two ordered measures for identification.", document };
  const { svg } = renderScoreSvg(geometry, options);
  assert.match(svg, /aria-labelledby="score-title score-description"/);
  assert.match(svg, /<title id="score-title">Accessible score &amp; study<\/title>/);
  assert.match(svg, /<desc id="score-description">Two ordered measures/);
  assert.match(svg, /data-kind="staff"[^>]+data-reading-order="1"/);
  assert.match(svg, /data-kind="measure"[^>]+data-reading-order="1\.1"/);
  assert.match(svg, /data-kind="voice"[^>]+data-reading-order="1\.1\.1"[^>]+aria-label="Voice/);
  assert.ok(svg.indexOf('data-reading-order="1.1"') < svg.indexOf('data-reading-order="1.2"'));
  assert.equal(renderScoreSvg(geometry, options).svg, svg);
});

test("keeps SVG output self-contained and vector-safe for printing", async () => {
  const document = await fixture();
  const geometry = engraveScore(document).geometry;
  const { svg } = renderScoreSvg(geometry, { width: 600, height: 800, document });
  assert.match(svg, /width="600" height="800"/);
  assert.match(svg, /preserveAspectRatio="xMidYMid meet"/);
  assert.match(svg, /viewBox="[^"]+"/);
  assert.match(svg, /stroke="currentColor"/);
  assert.doesNotMatch(svg, /<image\b|<foreignObject\b|\bhref\s*=|url\s*\(|<style\b/i);
});

test("renders owned ledger lines for out-of-staff notes", async () => {
  const document = await fixture();
  const ledgerDocument = {
    ...document,
    parts: document.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: voice.events.map((event) => event.kind === "note" && event.id === "note-1" ? { ...event, pitch: { step: "C", alter: 0, octave: 6 } } : event),
          })),
        })),
      })),
    })),
  };
  const geometry = engraveScore(ledgerDocument).geometry;
  const result = renderScoreSvg(geometry, { document: ledgerDocument });
  assert.deepEqual(result.diagnostics, []);
  assert.match(result.svg, /data-primitive="ledger-line"/);
  assertSvgBoundsEncloseAllMetadata(result.svg);
});

test("renders two semantic staves with independent deterministic headers", async () => {
  const document = await fixture();
  const secondStaff = JSON.parse(JSON.stringify(document.parts[0].staves[0]));
  secondStaff.id = "staff-2";
  secondStaff.name = "Bass";
  for (const measure of secondStaff.measures) {
    measure.id = "measure-2";
    measure.clef = { sign: "F", line: 4 };
    for (const direction of measure.directions ?? []) direction.id = `staff-2-${direction.id}`;
    for (const voice of measure.voices) {
      voice.id = `staff-2-${voice.id}`;
      for (const event of voice.events) event.id = `staff-2-${event.id}`;
    }
  }
  const multiStaff = { ...document, parts: [{ ...document.parts[0], staves: [document.parts[0].staves[0], secondStaff] }] };
  const geometry = engraveScore(multiStaff).geometry;
  const result = renderScoreSvg(geometry, { document: multiStaff });
  assert.deepEqual(result.diagnostics, []);
  assert.match(result.svg, /data-source-id="staff-1"/);
  assert.match(result.svg, /data-source-id="staff-2"/);
  assert.equal((result.svg.match(/data-kind="measure-header"/g) ?? []).length, 2);
  assertSvgBoundsEncloseAllMetadata(result.svg);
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

test("diagnoses unsupported clefs and key signatures instead of dropping headers", async () => {
  const document = await fixture();
  const unsupported = {
    ...document,
    parts: document.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({ ...measure, clef: { sign: "TAB" }, keySignature: { fifths: 9, mode: "major" } })),
      })),
    })),
  };
  const result = renderScoreSvg(engraveScore(document).geometry, { document: unsupported });
  assert.deepEqual(result.diagnostics.map(({ code }) => code), ["SVG_MISSING_GLYPH", "SVG_KEY_SIGNATURE_LIMIT"]);
  assert.match(result.svg, /data-glyph-id="text-fallback"/);
});

function assertSvgBoundsEncloseAllMetadata(svg) {
  const viewBoxMatch = svg.match(/viewBox="([^\"]+)"/);
  assert.ok(viewBoxMatch);
  const [viewX, viewY, viewWidth, viewHeight] = viewBoxMatch[1].split(" ").map(Number);
  for (const match of svg.matchAll(/data-bounds="([^\"]+)"/g)) {
    const [x, y, width, height] = match[1].split(",").map(Number);
    assert.ok(x >= viewX - 1e-9);
    assert.ok(y >= viewY - 1e-9);
    assert.ok(x + width <= viewX + viewWidth + 1e-9);
    assert.ok(y + height <= viewY + viewHeight + 1e-9);
  }
}
