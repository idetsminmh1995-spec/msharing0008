import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicFile, renderPageSvg } from "../dist/index.js";
import { engineCoverageFacts, sourceCoverageFacts } from "./coverage-facts.mjs";

const root = fileURLToPath(new URL("./corpus/musicxml", import.meta.url));
const expected = JSON.parse(readFileSync(new URL("./corpus/expected.json", import.meta.url), "utf8"));
const glyphs = createGlyphLibrary(readFileSync(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const files = ["coverage-orchestra.musicxml", "coverage-choir-organ-drums.musicxml"];

function finite(value, label) {
  assert.ok(Number.isFinite(value), `${label} is not finite: ${value}`);
}

for (const name of files) {
  test(`coverage source and model agree: ${name}`, () => {
    const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
    const read = readMusicFile(bytes, { filename: name });
    assert.deepEqual(read.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
    const stored = expected.files[`musicxml/${name}`].coverage;
    assert.ok(stored !== undefined, `${name} has no coverage facts in expected.json`);
    assert.deepEqual(sourceCoverageFacts(bytes), stored, `${name} source facts`);
    assert.deepEqual(engineCoverageFacts(read.score), stored, `${name} model facts`);

    const layout = layoutScore(read.score);
    assert.deepEqual(layout.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
    assert.ok(layout.pages.length > 0);
    for (const event of layout.events) {
      finite(event.x, `${name} event x`);
      finite(event.y, `${name} event y`);
      for (const head of event.noteheads) {
        finite(head.x, `${name} notehead x`);
        finite(head.y, `${name} notehead y`);
      }
      for (const dot of event.dots) {
        finite(dot.x, `${name} dot x`);
        finite(dot.y, `${name} dot y`);
      }
      for (const accidental of event.accidentals ?? []) {
        finite(accidental.x, `${name} accidental x`);
        finite(accidental.y, `${name} accidental y`);
      }
    }
    for (const symbol of layout.symbols) {
      finite(symbol.x, `${name} symbol x`);
      finite(symbol.y, `${name} symbol y`);
    }
    for (const span of layout.spans) {
      finite(span.x1, `${name} span x1`);
      finite(span.x2, `${name} span x2`);
      finite(span.y1, `${name} span y1`);
      finite(span.y2, `${name} span y2`);
    }
    for (const [index] of layout.pages.entries()) {
      const svg = renderPageSvg(layout, index, { glyphs });
      assert.match(svg, /^<svg\b/);
      assert.match(svg, /<\/svg>$/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
      assert.ok(svg.includes("<path") || svg.includes("<text"), `${name} page ${index} has no ink`);
    }
  });

  test(`coverage sheet exists for human review: ${name}`, () => {
    const sheet = fileURLToPath(new URL(`./fixtures/coverage-sheets/${name.replace(/\.musicxml$/, ".svg")}`, import.meta.url));
    assert.ok(existsSync(sheet), `${name} has no rendered review sheet`);
    const svg = readFileSync(sheet, "utf8");
    assert.match(svg, /^<svg\b/);
    assert.match(svg, /data-page="0"/);
    assert.ok(svg.includes("<path") || svg.includes("<text"), `${name} review sheet has no ink`);
  });
}
