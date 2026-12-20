import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGlyphLibrary, layoutScore, renderSvg } from "../dist/index.js";

import { guitarTechniqueScore } from "../test/fixtures/guitar-technique-score.mjs";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const score = guitarTechniqueScore();
const svg = renderSvg(score, { glyphs });
const out = fileURLToPath(new URL("../test/fixtures/glyph-sheets/guitar-techniques.svg", import.meta.url));
mkdirSync(fileURLToPath(new URL("../test/fixtures/glyph-sheets/", import.meta.url)), { recursive: true });
writeFileSync(out, `${svg}\n`);
console.log(`wrote ${out}`);
console.log(`layout marks: ${layoutScore(score).marks.length}`);
