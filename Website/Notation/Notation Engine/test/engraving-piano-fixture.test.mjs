import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";

test("piano fixture keeps a grand staff and a pedal span", () => {
  const name = "piano-pedal.musicxml";
  const result = readMusicFile(new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/engraving/${name}`, import.meta.url)))), { filename: name });
  assert.ok(result.score);
  const part = result.score.parts[0];
  assert.equal(part.staves.length, 2);
  assert.deepEqual(part.staves[0].measures[0].attributes?.clef, { sign: "G", line: 2 });
  assert.deepEqual(part.staves[1].measures[0].attributes?.clef, { sign: "F", line: 4 });
  const layout = layoutScore(result.score);
  assert.ok(layout.spans.some((span) => span.kind === "pedal"), "pedal start/stop must make a pedal span");
  assert.equal(new Set(layout.staves.map((staff) => staff.systemIndex)).size, 1, "both staves share one system");
});
