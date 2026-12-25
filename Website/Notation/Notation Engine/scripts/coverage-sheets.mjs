import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGlyphLibrary, layoutScore, readMusicFile, renderPageSvg } from "../dist/index.js";

const root = fileURLToPath(new URL("../test/corpus/musicxml/", import.meta.url));
const out = fileURLToPath(new URL("../test/fixtures/coverage-sheets/", import.meta.url));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
mkdirSync(out, { recursive: true });
for (const name of ["coverage-orchestra.musicxml", "coverage-choir-organ-drums.musicxml"]) {
  const read = readMusicFile(new Uint8Array(readFileSync(`${root}${name}`)), { filename: name });
  const layout = layoutScore(read.score);
  const pages = layout.pages.map((_, index) => renderPageSvg(layout, index, { glyphs, title: name }));
  writeFileSync(`${out}${name.replace(/\.musicxml$/, ".svg")}`, pages.join("\n"));
  console.log(`${name}: ${pages.length} page(s)`);
}
