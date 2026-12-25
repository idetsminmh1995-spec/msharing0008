import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGlyphLibrary, layoutScore, renderSvg } from "../dist/index.js";
import { appendCaptionTable, internalName, referenceFor } from "./glyph-sheet-utils.mjs";

import { guitarTechniqueScore } from "../test/fixtures/guitar-technique-score.mjs";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const score = guitarTechniqueScore();
const layout = layoutScore(score);
const svg = renderSvg(score, { glyphs });
const entries = layout.marks
  .filter((mark) => mark.glyphName !== undefined)
  .map((mark) => ({
    glyph: mark.glyphName,
    x: mark.x,
    y: mark.y,
    scale: mark.glyphScale ?? 1,
    rowLabel: "TAB technique",
    internal: internalName(glyphs, mark.glyphName),
    position: "score position (see TAB)",
    reference: referenceFor(glyphs, mark.glyphName),
  }));
const table = appendCaptionTable(glyphs, svg, entries, { id: "guitar-techniques", title: "Guitar techniques — glyph index" });
const out = fileURLToPath(new URL("../test/fixtures/glyph-sheets/guitar-techniques.svg", import.meta.url));
mkdirSync(fileURLToPath(new URL("../test/fixtures/glyph-sheets/", import.meta.url)), { recursive: true });
writeFileSync(out, `${table.svg}\n`);
console.log(`wrote ${out}`);
console.log(`layout marks: ${layout.marks.length}, glyph captions: ${table.captions.length}`);
