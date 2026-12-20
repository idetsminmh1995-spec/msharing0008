import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";

const MAX_SLUR_HEIGHT = 12;
const files = [
  "bantock-under-the-moon.mscx",
  "bantock-old-fisherman.musicxml",
  "wolf-verschwiegene-liebe.mscx",
  "beethoven-bitten.mscx",
  "beach-fairy-lullaby.mxl",
  "wolf-das-staendchen.mxl",
  "wolf-der-schreckenberger.mxl",
];
const dirs = ["musescore", "musicxml"];

function corpusPath(name) {
  for (const dir of dirs) {
    try {
      const path = fileURLToPath(new URL(`./corpus/${dir}/${name}`, import.meta.url));
      readFileSync(path);
      return path;
    } catch {}
  }
  throw new Error(`missing corpus file ${name}`);
}

test("every corpus slur stays within the documented height", () => {
  for (const name of files) {
    const read = readMusicFile(new Uint8Array(readFileSync(corpusPath(name))), { filename: name });
    const layout = layoutScore(read.score);
    const slurs = layout.spans.filter((span) => span.kind === "slur");
    for (const span of slurs) {
      assert.ok(Number.isFinite(span.height), `${name} slur ${span.fromSourceId} has a non-finite height`);
      assert.ok(Math.abs(span.height) <= MAX_SLUR_HEIGHT, `${name} slur ${span.fromSourceId} -> ${span.toSourceId} height ${span.height} exceeds ${MAX_SLUR_HEIGHT}`);
    }
    if (slurs.some((span) => Math.abs(span.height) >= MAX_SLUR_HEIGHT - 1e-9)) {
      assert.ok(layout.diagnostics.some((diagnostic) => diagnostic.code === "SLUR_HEIGHT_CLAMPED"), `${name} clamped a slur without a diagnostic`);
    }
  }
});
