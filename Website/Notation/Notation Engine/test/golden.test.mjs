import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildNotationGeometry,
  buildPlaybackTimeline,
  layoutScore,
  readMusicFile,
  renderSvg,
  serializeScore,
} from "../dist/index.js";

const xml = readFileSync(new URL("./fixtures/phase2.musicxml", import.meta.url), "utf8");
const expected = JSON.parse(readFileSync(new URL("./fixtures/golden/phase2.json", import.meta.url), "utf8"));
const hash = (value) => createHash("sha256").update(value).digest("hex");

test("the canonical fixture keeps its golden score, timeline, geometry, layout, and SVG", () => {
  const result = readMusicFile(xml);
  assert.ok(result.score);
  assert.equal(hash(serializeScore(result.score)), expected.score);
  assert.equal(hash(JSON.stringify(buildPlaybackTimeline(result.score))), expected.timeline);
  assert.equal(hash(JSON.stringify(buildNotationGeometry(result.score))), expected.geometry);
  assert.equal(hash(JSON.stringify(layoutScore(result.score))), expected.layout);
  assert.equal(hash(renderSvg(result.score).svg), expected.svg);
});
