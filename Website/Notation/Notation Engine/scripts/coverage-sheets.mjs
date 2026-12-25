import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createGlyphLibrary, layoutScore, readMusicFile, renderPageSvg } from "../dist/index.js";

const root = fileURLToPath(new URL("../test/corpus/musicxml/", import.meta.url));
const out = fileURLToPath(new URL("../test/fixtures/coverage-sheets/", import.meta.url));
const FILES = ["coverage-orchestra.musicxml", "coverage-choir-organ-drums.musicxml"];

export function buildCoverageSheets() {
  const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
  const sheets = new Map();
  for (const name of FILES) {
    const read = readMusicFile(new Uint8Array(readFileSync(`${root}${name}`)), { filename: name });
    const layout = layoutScore(read.score);
    const pages = layout.pages.map((_, index) => renderPageSvg(layout, index, { glyphs, title: name }));
    sheets.set(name.replace(/\.musicxml$/, ".svg"), pages.join("\n"));
  }
  return sheets;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(out, { recursive: true });
  for (const [file, svg] of buildCoverageSheets()) {
    writeFileSync(`${out}${file}`, svg);
    console.log(`wrote ${file}`);
  }
}
