import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicFile } from "../dist/index.js";
import { corpusFiles, inspectCorpusFile } from "./corpus-metrics.mjs";

const corpusRoot = fileURLToPath(new URL("./corpus", import.meta.url));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const expected = JSON.parse(readFileSync(new URL("./corpus/expected.json", import.meta.url), "utf8"));
const entries = corpusFiles(corpusRoot);

function expectedFormat(directory, name) {
  if (directory === "musescore") return name.endsWith(".mscz") ? "mscz" : "mscx";
  if (directory === "musicxml") return name.endsWith(".mxl") ? "mxl" : "musicxml";
  if (name.endsWith(".gp3")) return "gp3";
  if (name.endsWith(".gp4")) return "gp4";
  if (name.endsWith(".gp5")) return "gp5";
  if (name.endsWith(".gpx")) return "gpx";
  if (name.endsWith(".gp")) return "gp";
  throw new Error(`Unclassified corpus file ${directory}/${name}`);
}

test("corpus expectations cover exactly the 34 real-score files", () => {
  assert.equal(expected.schemaVersion, 1);
  assert.equal(entries.length, 34);
  assert.deepEqual(Object.keys(expected.files).sort(), entries.map((entry) => entry.key).sort());
  assert.equal(entries.filter((entry) => entry.directory === "musescore").length, 10);
  assert.equal(entries.filter((entry) => entry.directory === "musicxml").length, 14);
  assert.equal(entries.filter((entry) => entry.directory === "guitarpro").length, 10);
});

test("MuseScore corpus right-hand staves use treble, not the old staff-number bass default", () => {
  for (const entry of entries.filter((candidate) => candidate.directory === "musescore")) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    const staffTwo = read.score.parts.flatMap((part) => part.staves).find((staff) => staff.number === 2);
    assert.ok(staffTwo !== undefined, `${entry.key} has no staff 2`);
    assert.deepEqual(staffTwo.measures[0].attributes.clef, { sign: "G", line: 2 }, `${entry.key} staff 2 must default to treble`);
    const staffTwoClef = layoutScore(read.score).symbols.find((symbol) => symbol.kind === "clef" && symbol.staffNumber === 2 && symbol.systemIndex === 0);
    assert.equal(staffTwoClef?.glyphName, "gClef", `${entry.key} staff 2 must draw a treble clef`);
  }
});

test("the corpus keeps every mid-measure clef change", () => {
  const counts = { musicxml: 0, musescore: 0 };
  for (const entry of entries.filter((candidate) => candidate.directory === "musicxml" || candidate.directory === "musescore")) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    for (const part of read.score.parts) {
      for (const staff of part.staves) {
        for (const measure of staff.measures) counts[entry.directory] += measure.attributes?.clefChanges?.length ?? 0;
      }
    }
  }
  assert.deepEqual(counts, { musicxml: 32, musescore: 28 });
});

for (const entry of entries) {
  test(`real corpus: ${entry.key} matches its expected read, render and playback`, () => {
    const bytes = new Uint8Array(readFileSync(entry.path));
    const inspected = inspectCorpusFile(bytes, entry.name, glyphs);
    const { read, layout, rendered, timeline, pages, metrics } = inspected;

    assert.equal(read.format, expectedFormat(entry.directory, entry.name));
    assert.deepEqual(read.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
    assert.ok(layout.events.length > 0);
    assert.deepEqual(layout.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
    assert.deepEqual(timeline.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
    assert.ok(timeline.durationTicks > 0);
    assert.ok(timeline.tracks.length > 0);
    assert.ok(timeline.notes.length > 0);
    for (const note of timeline.notes) {
      assert.ok(Number.isFinite(note.startTick) && note.startTick >= 0);
      assert.ok(Number.isFinite(note.durationTicks) && note.durationTicks >= 0);
      assert.ok(note.endTick >= note.startTick);
    }

    assert.match(rendered.svg, /^<svg\b/);
    assert.match(rendered.svg, /<\/svg>$/);
    assert.doesNotMatch(rendered.svg, /NaN|undefined|Infinity/);
    assert.equal(pages.length, layout.pages.length);
    for (const [index, page] of layout.pages.entries()) {
      const svg = pages[index];
      assert.ok(page.width > 0 && page.height > 0, `page ${page.index} has no size`);
      assert.ok(page.systemIndexes.length > 0, `page ${page.index} has no system`);
      assert.match(svg, /^<svg\b/);
      assert.match(svg, /<\/svg>$/);
      assert.match(svg, new RegExp(`data-page="${page.index}"`));
      assert.ok(svg.includes("<path") || svg.includes("<text"), `page ${page.index} has no ink`);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    }
    for (const source of rendered.sourceMap) {
      assert.ok(Number.isFinite(source.x) && Number.isFinite(source.y), `source ${source.sourceId} has no finite position`);
      assert.ok(Number.isInteger(source.pageIndex) && source.pageIndex >= 0 && source.pageIndex < layout.pages.length);
    }

    const { oracle: _oracle, coverage: _coverage, ...stored } = expected.files[entry.key];
    assert.deepEqual(metrics, stored, `${entry.key} changed; run npm run corpus:update after verifying the new render`);
    assert.equal(metrics.pageSha256.length, metrics.pages);
    assert.equal(metrics.pages, pages.length);
  });
}
