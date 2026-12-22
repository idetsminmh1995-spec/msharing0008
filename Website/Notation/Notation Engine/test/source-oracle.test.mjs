import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { readMusicFile } from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";
import { engineFacts, sourceFacts } from "./source-oracle.mjs";

const root = fileURLToPath(new URL("./corpus", import.meta.url));

function sortedPitches(pitches) {
  return [...pitches].sort((left, right) => left - right);
}

function roundedDurations(durations) {
  return Object.fromEntries(Object.entries(durations).map(([index, value]) => [index, Math.round(value * 1e9) / 1e9]));
}

function firstDifference(actual, expected) {
  const length = Math.max(actual.length, expected.length);
  for (let index = 0; index < length; index += 1) {
    if (actual[index] !== expected[index]) return { index, actual: actual[index], expected: expected[index] };
  }
  return undefined;
}

for (const entry of corpusFiles(root)) {
  if (entry.directory === "guitarpro") continue;
  test(`source oracle: ${entry.key}`, () => {
    const bytes = new Uint8Array(readFileSync(entry.path));
    const source = sourceFacts(bytes, entry.name);
    const read = readMusicFile(bytes, { filename: entry.name });
    assert.ok(read.score, `${entry.key} produced no score: ${JSON.stringify(read.diagnostics.slice(0, 3))}`);
    const engine = engineFacts(read.score, { includeKeyMode: entry.directory !== "musescore" });

    assert.equal(source.measureCount, engine.measureCount, `${entry.key} measure count`);

    const sourcePitches = sortedPitches(source.pitches);
    const enginePitches = sortedPitches(engine.pitches);
    assert.equal(sourcePitches.length, enginePitches.length, `${entry.key} pitched-note count`);
    const pitchDifference = firstDifference(sourcePitches, enginePitches);
    assert.equal(pitchDifference, undefined, `${entry.key} pitch multiset differs at ${pitchDifference?.index}: source ${pitchDifference?.expected}, engine ${pitchDifference?.actual}`);

    assert.deepEqual([...engine.spellings].sort(), [...source.spellings].sort(), `${entry.key} written pitch spelling`);
    assert.deepEqual([...(engine.percussionPitches ?? [])].sort((a, b) => a - b), [...(source.percussionPitches ?? [])].sort((a, b) => a - b), `${entry.key} percussion sounding key`);

    assert.deepEqual(roundedDurations(engine.durationByMeasure), roundedDurations(source.durationByMeasure), `${entry.key} written note duration by measure`);

    assert.deepEqual([...engine.keyTimes].sort(), [...source.keyTimes].sort(), `${entry.key} key/time signature sequence`);
  });
}
