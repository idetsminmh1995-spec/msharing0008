import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import * as engine from "../dist/index.js";

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const fixture = readFileSync(new URL("./fixtures/phase2.musicxml", import.meta.url), "utf8");

function filesIn(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesIn(path) : path.endsWith(".mjs") ? [path] : [];
  });
}

test("the package exposes one root entry point and one API version", () => {
  assert.deepEqual(Object.keys(packageJson.exports), ["."]);
  assert.equal(packageJson.version, "1.0.0");
  assert.equal(engine.PUBLIC_API_VERSION, packageJson.version);
  assert.equal(engine.SCORE_SCHEMA_VERSION, 1);
  assert.equal(engine.SCHEMA_VERSION, 1);
  assert.equal(engine.READER_VERSION, "0.2.0");
  assert.equal(engine.TIMELINE_VERSION, "0.1.0");
  assert.equal(engine.MIDI_READER_VERSION, "0.1.0");
  assert.equal(engine.BRAVURA_VERSION, "1.482");
});

test("the documented public functions are callable from the root", () => {
  for (const name of [
    "readMusicFile",
    "readMusicXml",
    "readMxl",
    "readMuseScoreText",
    "readMuseScoreArchive",
    "readAbc",
    "readMei",
    "detectMusicFormat",
    "validateScore",
    "serializeScore",
    "deserializeScore",
    "makeScore",
    "makeNote",
    "fraction",
    "writtenDurationToFraction",
    "transposePitch",
    "buildPlaybackTimeline",
    "readMidiFile",
    "isMidiFileBytes",
    "buildNotationGeometry",
    "staffPositionForPitch",
    "noteheadGeometry",
    "stemGeometry",
    "flagGeometry",
    "dotGeometry",
    "accidentalGeometry",
    "restGeometry",
    "beamGeometry",
    "tieGeometry",
    "slurGeometry",
    "articulationGeometry",
    "dynamicGeometry",
    "lyricPlacement",
    "layoutScore",
    "renderSvg",
    "checkDisplaySoundConsistency",
  ]) {
    assert.equal(typeof engine[name], "function", `${name} must be a function`);
  }
  assert.equal(typeof engine.DEFAULT_LIMITS, "object");
  assert.equal(typeof engine.PUBLIC_API_VERSION, "string");
});

test("tests and helpers import only the public entry point", () => {
  const root = fileURLToPath(new URL(".", import.meta.url));
  const pattern = /from\s+["'](?:\.\.\/)+dist\/([^"']+)["']/g;
  for (const file of filesIn(root)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(pattern)) {
      assert.equal(match[1], "index.js", `${file} imports an internal path dist/${match[1]}`);
    }
  }
});

test("public results are plain data and need no permission or caller check", () => {
  const result = engine.readMusicFile(fixture);
  assert.equal(Object.getPrototypeOf(result), Object.prototype);
  assert.equal(Object.getPrototypeOf(result.score), Object.prototype);
  assert.equal(Array.isArray(result.diagnostics), true);
  assert.equal(Array.isArray(result.losses), true);
  assert.equal(Array.isArray(result.score.parts), true);
  assert.equal(Object.getPrototypeOf(result.score.parts[0]), Object.prototype);
  assert.equal(typeof engine.serializeScore(result.score), "string");
  const diagnostics = engine.validateScore({});
  assert.ok(diagnostics.length > 0);
  assert.equal(Object.getPrototypeOf(diagnostics[0]), Object.prototype);
});
