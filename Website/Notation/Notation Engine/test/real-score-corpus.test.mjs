import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  buildPlaybackTimeline,
  createGlyphLibrary,
  layoutScore,
  readMusicFile,
  renderSvg,
} from "../dist/index.js";

const corpusRoot = fileURLToPath(new URL("./corpus", import.meta.url));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));

function expectedFormat(directory, name) {
  if (directory === "musescore") return "mscx";
  if (directory === "musicxml") return name.endsWith(".mxl") ? "mxl" : "musicxml";
  if (name.endsWith(".gp3")) return "gp3";
  if (name.endsWith(".gp4")) return "gp4";
  if (name.endsWith(".gp5")) return "gp5";
  if (name.endsWith(".gpx")) return "gpx";
  if (name.endsWith(".gp")) return "gp";
  throw new Error(`Unclassified corpus file ${directory}/${name}`);
}

function filesIn(directory) {
  return readdirSync(join(corpusRoot, directory))
    .filter((name) => statSync(join(corpusRoot, directory, name)).isFile())
    .sort();
}

const families = ["musescore", "musicxml", "guitarpro"];
let corpusSize = 0;

for (const directory of families) {
  for (const name of filesIn(directory)) {
    corpusSize += 1;
    test(`real corpus: ${directory}/${name} reads, lays out, renders and plays`, () => {
      const bytes = new Uint8Array(readFileSync(join(corpusRoot, directory, name)));
      const read = readMusicFile(bytes, { filename: name });
      assert.equal(read.format, expectedFormat(directory, name));
      assert.ok(read.score, `reader returned no score: ${JSON.stringify(read.diagnostics.slice(0, 3))}`);
      assert.deepEqual(read.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);

      const layout = layoutScore(read.score);
      assert.ok(layout.events.length > 0);
      assert.deepEqual(layout.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);

      const svg = renderSvg(read.score, { glyphs });
      assert.match(svg, /^<svg\b/);
      assert.match(svg, /<\/svg>$/);
      assert.ok(svg.includes("<path") || svg.includes("<text"), "render produced no ink");

      const timeline = buildPlaybackTimeline(read.score);
      assert.deepEqual(timeline.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
      assert.ok(timeline.durationTicks > 0);
      assert.ok(timeline.tracks.length > 0);
      assert.ok(timeline.notes.length > 0);
      for (const note of timeline.notes) {
        assert.ok(Number.isFinite(note.startTick) && note.startTick >= 0);
        assert.ok(Number.isFinite(note.durationTicks) && note.durationTicks >= 0);
        assert.ok(note.endTick >= note.startTick);
      }
    });
  }
}

test("real corpus has at least 24 files across MuseScore, MusicXML and Guitar Pro", () => {
  assert.ok(corpusSize >= 24, `corpus only has ${corpusSize} files`);
  assert.ok(filesIn("musescore").length >= 8);
  assert.ok(filesIn("musicxml").length >= 8);
  assert.ok(filesIn("guitarpro").length >= 8);
});
