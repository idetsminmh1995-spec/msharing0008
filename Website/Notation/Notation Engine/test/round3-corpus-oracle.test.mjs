import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readMusicFile } from "../dist/index.js";
import { engineFacts, formatFacts, sourceFacts } from "./source-oracle.mjs";

test("the original band/orchestra fixture agrees with the source oracle", () => {
  const path = new URL("./corpus/musicxml/round3-band-orchestra.musicxml", import.meta.url);
  const bytes = new Uint8Array(readFileSync(path));
  const source = sourceFacts(bytes, "round3-band-orchestra.musicxml");
  const read = readMusicFile(bytes, { filename: "round3-band-orchestra.musicxml" });
  const engine = engineFacts(read.score);
  assert.deepEqual(formatFacts(engine), formatFacts(source));
  assert.deepEqual(engine.clefs, source.clefs);
  assert.equal(engine.ties, source.ties);
  assert.equal(engine.slurs, source.slurs);
  assert.equal(engine.tuplets, source.tuplets);
  assert.equal(source.ties, 1);
  assert.equal(source.slurs, 1);
  assert.equal(source.tuplets, 3);
  assert.deepEqual(source.clefs, ["G2", "G2", "G2", "G2", "G2", "G2", "F4", "F4"]);
});
