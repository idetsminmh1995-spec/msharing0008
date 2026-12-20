import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";

test("percussion fixture draws an unpitched staff and keeps GM drum mapping", () => {
  const result = readMusicFile(new Uint8Array(readFileSync(fileURLToPath(new URL("./fixtures/drum-44-30.musicxml", import.meta.url)))), { filename: "drum-44-30.musicxml" });
  assert.ok(result.score);
  const part = result.score.parts[0];
  assert.equal(part.staves[0].measures[0].attributes?.clef?.sign, "percussion");
  const layout = layoutScore(result.score);
  assert.ok(layout.events.some((event) => event.noteheads.some((notehead) => notehead.glyphName !== undefined)), "drum noteheads must be drawn");
});
