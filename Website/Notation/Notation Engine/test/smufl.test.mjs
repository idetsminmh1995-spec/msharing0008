import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  BRAVURA_METADATA,
  MissingGlyphError,
  createBravuraFont,
  glyph,
  glyphNames,
  glyphSvg,
  hasGlyph,
  hasGlyphOutline,
} from "../dist/index.js";

const fontBytes = readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const font = createBravuraFont(fontBytes);

test("Bravura metadata is pinned and complete", () => {
  assert.equal(BRAVURA_METADATA.fontName, "Bravura");
  assert.equal(BRAVURA_METADATA.fontVersion, 1.482);
  assert.equal(glyphNames().length, 2940);
  assert.equal(hasGlyph("noteheadBlack"), true);
  assert.equal(hasGlyph("notARealGlyph"), false);
  const outlineCount = glyphNames().filter((name) => hasGlyphOutline(font, name)).length;
  assert.ok(outlineCount > 0 && outlineCount < glyphNames().length);
  assert.equal(hasGlyphOutline(font, "noteheadBlack"), true);
  assert.equal(hasGlyphOutline(font, "notARealGlyph"), false);
});

test("glyph() reads SMuFL bbox, anchors, advance, and a real Bravura outline", () => {
  const value = glyph(font, "noteheadBlack");
  assert.equal(value.codepoint, "U+E0A4");
  assert.deepEqual(value.bBox, { bBoxNE: [1.18, 0.5], bBoxSW: [0, -0.5] });
  assert.deepEqual(value.anchors.stemUpSE, [1.18, 0.168]);
  assert.equal(value.advanceWidth, 1.18);
  assert.equal(value.unitsPerEm, 1000);
  assert.match(value.path, /^M/);
});

test("glyphSvg() flips the y-up Bravura outline into SVG space", () => {
  const svg = glyphSvg(font, "gClef", { size: 24, ariaLabel: "Treble clef" });
  assert.match(svg, /viewBox="0 0 671 1756"/);
  assert.match(svg, /width="24"/);
  assert.match(svg, /height="24"/);
  assert.match(svg, /aria-label="Treble clef"/);
  assert.match(svg, /scale\(1 -1\)/);
});

test("a missing glyph is a named error, never a silent fallback", () => {
  assert.throws(() => glyph(font, "notARealGlyph"), (error) => {
    assert.ok(error instanceof MissingGlyphError);
    assert.equal(error.code, "MISSING_GLYPH");
    assert.equal(error.glyphName, "notARealGlyph");
    return true;
  });
});

test("createGlyphLibrary() gives Writer one font-backed glyph surface", async () => {
  const { createGlyphLibrary } = await import("../dist/index.js");
  const library = createGlyphLibrary(fontBytes);
  assert.equal(library.hasGlyph("noteheadBlack"), true);
  assert.equal(library.hasGlyphOutline("noteheadBlack"), true);
  assert.equal(library.names().length, 2940);
  assert.equal(library.glyph("noteheadBlack").advanceWidth, 1.18);
  assert.match(library.glyphSvg("accidentalSharp", { size: 16 }), /^<svg/);
});
