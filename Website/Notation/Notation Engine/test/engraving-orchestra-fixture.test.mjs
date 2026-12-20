import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { readMusicFile } from "../dist/index.js";

test("orchestra fixture keeps written pitch, transposes sounding pitch and reads a multi-rest", () => {
  const name = "orchestra.musicxml";
  const result = readMusicFile(new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/engraving/${name}`, import.meta.url)))), { filename: name });
  assert.ok(result.score);
  const part = result.score.parts[0];
  const event = part.staves[0].measures[0].voices[0].events[0];
  assert.equal(event.kind, "note");
  assert.deepEqual(event.pitch, { step: "C", alter: 0, octave: 5 });
  assert.deepEqual(event.soundingPitch, { step: "B", alter: -1, octave: 4 });
  assert.equal(part.staves[0].measures[1].multiMeasureRest, 2);
});
