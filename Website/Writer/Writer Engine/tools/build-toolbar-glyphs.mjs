import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createGlyphLibrary } from "../../../Notation/Notation Engine/dist/index.js";

const names = [
  "note64thUp", "note32ndUp", "note16thUp", "note8thUp", "noteQuarterUp", "noteHalfUp", "noteWhole",
  "restQuarter", "accidentalDoubleFlat", "accidentalFlat", "accidentalNatural", "accidentalSharp", "accidentalDoubleSharp",
  "textTie", "articMarcatoAbove", "articAccentAbove", "articTenutoAbove", "articStaccatoAbove", "tuplet3",
];
const font = await readFile(fileURLToPath(new URL("../../../Notation/Notation Engine/third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = createGlyphLibrary(font);
const output = Object.fromEntries(names.map((name) => [name, glyphs.glyphSvg(name)]));
const target = fileURLToPath(new URL("../../../Web/Web/writer-notation-glyphs.js", import.meta.url));
await writeFile(target, `window.WriterNotationGlyphs = ${JSON.stringify(output)};\n`);
console.log(`Wrote ${names.length} Bravura toolbar glyphs to ${target}`);
