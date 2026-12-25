import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGlyphLibrary } from "../dist/index.js";
import { corpusFiles, inspectCorpusFile } from "./corpus-metrics.mjs";

const root = fileURLToPath(new URL("./corpus/", import.meta.url));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const previous = JSON.parse(readFileSync(new URL("./corpus/expected.json", import.meta.url), "utf8"));
const files = {};
for (const entry of corpusFiles(root)) {
  const inspected = inspectCorpusFile(new Uint8Array(readFileSync(entry.path)), entry.name, glyphs);
  files[entry.key] = inspected.metrics;
  const oracle = previous.files?.[entry.key]?.oracle;
  if (oracle !== undefined) files[entry.key].oracle = oracle;
  const coverage = previous.files?.[entry.key]?.coverage;
  if (coverage !== undefined) files[entry.key].coverage = coverage;
}
writeFileSync(new URL("./corpus/expected.json", import.meta.url), `${JSON.stringify({ schemaVersion: 1, files }, null, 2)}\n`);
console.log(`Wrote ${Object.keys(files).length} corpus expectations to test/corpus/expected.json`);
