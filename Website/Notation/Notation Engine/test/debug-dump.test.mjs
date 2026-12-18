import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, readMusicFile, renderScore } from "../dist/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = fileURLToPath(new URL("./fixtures/drum-44-30.musicxml", import.meta.url));

test("renderScore sourceMap carries lane, notehead, stem and timeline MIDI", () => {
  const glyphs = createGlyphLibrary(readFileSync(join(root, "third_party/bravura/Bravura.otf")));
  const read = readMusicFile(new Uint8Array(readFileSync(fixture)), { filename: "drum-44-30.musicxml" });
  const rendered = renderScore(read.score, { glyphs });
  assert.ok(rendered.sourceMap.length > 0);
  for (const entry of rendered.sourceMap) {
    assert.ok(entry.lane !== undefined && entry.lane.length > 0, `${entry.sourceId} lane`);
    assert.ok(entry.notehead !== undefined && entry.notehead.length > 0, `${entry.sourceId} notehead`);
    assert.ok(entry.stem === "up" || entry.stem === "down", `${entry.sourceId} stem`);
    assert.ok(Number.isInteger(entry.midiNote), `${entry.sourceId} midiNote`);
  }
});

test("debug:dump writes sourceMap and timeline JSON for a score file", () => {
  const output = execFileSync(process.execPath, ["scripts/debug-dump.mjs", fixture], { cwd: root, encoding: "utf8", timeout: 120_000 });
  const payload = JSON.parse(output);
  assert.equal(payload.format, "musicxml");
  assert.ok(payload.sourceMap.length > 0);
  assert.ok(payload.timeline.notes.length > 0);
  const first = payload.sourceMap[0];
  assert.deepEqual(Object.keys(first).filter((key) => ["lane", "notehead", "stem", "midiNote"].includes(key)).sort(), ["lane", "midiNote", "notehead", "stem"]);
  const timeline = payload.timeline.notes.find((note) => note.sourceId === first.sourceId);
  assert.equal(timeline?.midiNote, first.midiNote);
});

test("corpus:gallery renders every corpus file into one JSON and SVG set", () => {
  const directory = mkdtempSync(join(tmpdir(), "notation-gallery-"));
  try {
    execFileSync(process.execPath, ["scripts/corpus-gallery.mjs", "--out", directory], { cwd: root, encoding: "utf8", timeout: 300_000 });
    const gallery = JSON.parse(readFileSync(join(directory, "gallery.json"), "utf8"));
    assert.equal(gallery.schemaVersion, 1);
    assert.equal(gallery.files.length, 32);
    for (const entry of gallery.files) {
      assert.ok(entry.error === undefined, `${entry.key} failed: ${JSON.stringify(entry.diagnostics)}`);
      assert.ok(entry.svg !== undefined && entry.svg.endsWith(".svg"));
      assert.ok(readdirSync(directory).includes(entry.svg.split("/").pop()), `${entry.key} SVG`);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
