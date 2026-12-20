import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";

const MAX_SLUR_HEIGHT = 12;
const path = fileURLToPath(new URL("./corpus/musicxml/beach-o-mistress-mine.musicxml", import.meta.url));

test("a slur split across systems keeps a finite height on each half", () => {
  const read = readMusicFile(new Uint8Array(readFileSync(path)), { filename: "beach-o-mistress-mine.musicxml" });
  const layout = layoutScore(read.score);
  const nominal = layout.pages[0].height;
  for (const page of layout.pages) {
    assert.ok(Number.isFinite(page.height), `page ${page.index} height is not finite`);
    assert.ok(page.height >= nominal * 0.5 && page.height <= nominal * 3, `page ${page.index} height ${page.height} leaves [0.5, 3] x ${nominal}`);
  }
  const split = layout.spans.filter((span) => span.kind === "slur"
    && span.fromSourceId === "P1-s1-m97-v1-e2" && span.toSourceId === "P1-s1-m100-v1-e1");
  assert.equal(split.length, 2, "the slur is cut at the system break");
  for (const span of split) {
    assert.ok(Number.isFinite(span.height), "slur height is not finite");
    assert.ok(Math.abs(span.height) <= MAX_SLUR_HEIGHT, `slur half height ${span.height} exceeds ${MAX_SLUR_HEIGHT}`);
    assert.ok(span.x2 > span.x1, "a split slur half must run left to right");
  }
  if (layout.spans.some((span) => Math.abs(span.height) >= MAX_SLUR_HEIGHT - 1e-9)) {
    assert.ok(layout.diagnostics.some((diagnostic) => diagnostic.code === "SLUR_HEIGHT_CLAMPED"), "a clamped slur must emit SLUR_HEIGHT_CLAMPED");
  }
});
