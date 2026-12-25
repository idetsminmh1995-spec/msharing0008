import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createGlyphLibrary, renderScore } from "../dist/index.js";
import { percussionFixtureScore } from "../test/percussion-fixture.mjs";

const out = fileURLToPath(new URL("../test/fixtures/percussion-gm-35-81-and-groove.svg", import.meta.url));

export function buildPercussionSnapshot() {
  const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
  const score = percussionFixtureScore();
  return renderScore(score, { glyphs, title: score.title }).svg;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(out, buildPercussionSnapshot());
  console.log(`wrote ${out}`);
}
