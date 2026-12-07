import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const source = JSON.parse(readFileSync(resolve(root, "third_party/bravura/Bravura.json"), "utf8"));
const names = JSON.parse(readFileSync(resolve(root, "third_party/bravura/glyphnames.json"), "utf8"));
const metadata = {
  fontName: source.fontName,
  fontVersion: source.fontVersion,
  engravingDefaults: source.engravingDefaults,
  glyphnames: names,
  glyphBBoxes: source.glyphBBoxes,
  glyphsWithAnchors: source.glyphsWithAnchors,
  glyphAdvanceWidths: source.glyphAdvanceWidths,
};
const target = resolve(root, "src/smufl/bravura-metadata.ts");
writeFileSync(target, `import type { BravuraMetadata } from "./types.js";\n\nexport const BRAVURA_METADATA: BravuraMetadata = ${JSON.stringify(metadata)};\n`);
console.log(`wrote ${target} (${metadata.glyphnames ? Object.keys(metadata.glyphnames).length : 0} glyph names)`);
