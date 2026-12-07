import assert from "node:assert/strict";
import test from "node:test";
import { readMidiFile, readMusicFile } from "../dist/index.js";
import { makeZip } from "./helpers/zip.mjs";

function randomBytes(seed, length) {
  let state = seed >>> 0;
  const bytes = new Uint8Array(length);
  for (let index = 0; index < length; index += 1) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    bytes[index] = state >>> 24;
  }
  return bytes;
}

test("random and malformed inputs never throw and stay within a time budget", () => {
  const started = performance.now();
  for (let index = 0; index < 80; index += 1) {
    const bytes = randomBytes(7000 + index, index * 7);
    assert.doesNotThrow(() => readMusicFile(bytes));
    assert.doesNotThrow(() => readMidiFile(bytes));
  }
  const inputs = [
    "<".repeat(5000),
    "<a>".repeat(2000) + "</a>".repeat(2000),
    "X:1\nK:C\n" + "C".repeat(5000),
    "<?xml version=\"1.0\"?><!DOCTYPE mei><mei/>",
    "<museScore><Score><Part><Staff><Measure>",
  ];
  for (const input of inputs) assert.doesNotThrow(() => readMusicFile(input));
  assert.ok(performance.now() - started < 5000, "fuzz input took longer than the 5 second budget");
});

test("archive and reader limits bound malformed input", () => {
  const archive = makeZip([
    { name: "score.mscx", data: "<museScore><Score/></museScore>", method: 8 },
    { name: "big.bin", data: new Uint8Array(1024 * 1024), method: 8 },
  ]);
  assert.doesNotThrow(() => readMusicFile(archive, { maxZipEntries: 1 }));
  assert.doesNotThrow(() => readMusicFile(archive, { maxZipUncompressedBytes: 100 }));
  assert.doesNotThrow(() => readMusicFile("<score-partwise/>", { maxXmlNodes: 1 }));
  assert.doesNotThrow(() => readMusicFile("X:1\nK:C\nC D E F", { maxAbcLines: 1 }));
  assert.doesNotThrow(() => readMusicFile("<mei/>", { maxMeasures: 1 }));
});
