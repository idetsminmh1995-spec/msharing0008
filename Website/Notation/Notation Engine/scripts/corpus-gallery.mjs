import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { createGlyphLibrary, readMusicFile, renderScore } from "../dist/index.js";

const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const outDir = resolve(outIndex === -1 ? "test/corpus/gallery" : args[outIndex + 1]);
const corpusRoot = resolve("test/corpus");
const glyphs = createGlyphLibrary(readFileSync(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
mkdirSync(outDir, { recursive: true });
const files = [];
for (const directory of ["musescore", "musicxml", "guitarpro"]) {
  for (const name of readdirSync(join(corpusRoot, directory)).sort()) {
    if (statSync(join(corpusRoot, directory, name)).isFile()) files.push({ directory, name, path: join(corpusRoot, directory, name) });
  }
}
const entries = [];
for (const entry of files) {
  const bytes = new Uint8Array(readFileSync(entry.path));
  const read = readMusicFile(bytes, { filename: entry.name });
  if (read.score === undefined) {
    entries.push({ key: `${entry.directory}/${entry.name}`, format: read.format, diagnostics: read.diagnostics, error: "no score" });
    continue;
  }
  const rendered = renderScore(read.score, { glyphs, title: read.score.title });
  const svgName = `${entry.directory}-${entry.name.replace(/[^A-Za-z0-9._-]/g, "_")}.svg`;
  writeFileSync(join(outDir, svgName), rendered.svg);
  entries.push({
    key: `${entry.directory}/${entry.name}`,
    format: read.format,
    title: read.score.title,
    svg: relative(outDir, join(outDir, svgName)),
    parts: read.score.parts.length,
    sourceMap: rendered.sourceMap.length,
    diagnostics: { read: read.diagnostics, layout: rendered.diagnostics },
  });
}
writeFileSync(join(outDir, "gallery.json"), `${JSON.stringify({ schemaVersion: 1, files: entries }, null, 2)}\n`);
console.log(`wrote ${entries.length} gallery entries to ${outDir}`);
