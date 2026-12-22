import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildPlaybackTimeline, readMusicFile } from "../dist/index.js";

const expected = JSON.parse(readFileSync(new URL("./corpus/expected.json", import.meta.url), "utf8"));
const root = fileURLToPath(new URL("./corpus/", import.meta.url));

function attacks(bytes, name) {
  const read = readMusicFile(bytes, { filename: name });
  assert.ok(read.score, `${name} produced no score`);
  return buildPlaybackTimeline(read.score).tracks.map((track) => ({ partId: track.partId, staffNumber: track.staffNumber, attacks: track.notes.length }));
}

test("every corpus file keeps its stored per-track attack counts without a live alphaTab oracle", () => {
  for (const [key, entry] of Object.entries(expected.files)) {
    if (entry.attacksByTrack === undefined) continue;
    const name = key.split("/").pop();
    const actual = attacks(new Uint8Array(readFileSync(`${root}${key}`)), name);
    assert.deepEqual(actual, entry.attacksByTrack, key);
  }
});

test("wolf-das-staendchen keeps 740 piano attacks; alphaTab's 742 counts tied continuations", () => {
  const actual = attacks(new Uint8Array(readFileSync(`${root}musicxml/wolf-das-staendchen.mxl`)), "wolf-das-staendchen.mxl");
  const piano = actual.filter((track) => track.partId === "P2");
  assert.deepEqual(piano, [
    { partId: "P2", staffNumber: 1, attacks: 279 },
    { partId: "P2", staffNumber: 2, attacks: 461 },
  ]);
  assert.equal(piano.reduce((total, track) => total + track.attacks, 0), 740);
});
