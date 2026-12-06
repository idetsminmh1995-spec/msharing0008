import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import {
  SMUFL_GLYPH_DATA,
  engraveScore,
  importMusic,
  parseMusicXml,
  renderScoreSvg,
  smuflGlyphMetrics,
} from "../dist/index.js";
import { assertSvgBoundsEncloseAllMetadata } from "./svg-bounds.mjs";

const fixtureDirectory = new URL("./fixtures/", import.meta.url);

function assertFixtureGlyphs(document, label) {
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.deepEqual(
    rendered.diagnostics.filter(({ code }) => code === "SVG_MISSING_GLYPH"),
    [],
    `${label} resolves every glyph`,
  );
  for (const match of rendered.svg.matchAll(/data-glyph-id="([^"]+)"/g)) {
    const glyph = match[1];
    if (glyph === "text-fallback") continue;
    assert.ok(SMUFL_GLYPH_DATA[glyph] !== undefined, `${label} draws a pinned SMuFL glyph (${glyph})`);
    const metrics = smuflGlyphMetrics(glyph);
    assert.ok(metrics.width > 0 && metrics.height > 0, `${label} ${glyph} has positive metrics`);
  }
  assertSvgBoundsEncloseAllMetadata(rendered.svg);
}

test("every accepted fixture draws only pinned SMuFL glyphs and stays inside its viewBox", async () => {
  const files = (await readdir(fixtureDirectory)).filter((name) => name.endsWith(".musicxml")).sort();
  assert.ok(files.length >= 20, `expected the accepted fixture set, found ${files.length}`);
  for (const file of files) {
    const parsed = parseMusicXml(await readFile(new URL(file, fixtureDirectory), "utf8"));
    assert.ok(parsed.document, `${file} parses to a document`);
    assertFixtureGlyphs(parsed.document, file);
  }
  const compressed = new Uint8Array(await readFile(new URL("format-phase-d-mxl.mxl", fixtureDirectory)));
  const imported = importMusic(compressed, { fileName: "score.mxl" });
  assert.ok(imported.document);
  assertFixtureGlyphs(imported.document, "format-phase-d-mxl.mxl");
});
